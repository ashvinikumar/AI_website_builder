import Stripe from 'stripe';
import Transaction from '../models/Transaction.js';
import User from '../models/User.js';

const costs = () => ({
  creation: Number(process.env.CREATION_COST || 1),
  revision: Number(process.env.REVISION_COST || 1),
});

// NOTE: prices/credits will be finalised when Stripe is set up.
export const PLANS = {
  basic: { id: 'basic', name: 'Basic', price: 5, credits: 100, features: ['Unlimited manual edits', 'Download HTML', 'Email support'] },
  pro: { id: 'pro', name: 'Pro', price: 19, credits: 400, popular: true, features: ['Version history & rollback', 'Publish to community', 'Priority generation'] },
  enterprise: { id: 'enterprise', name: 'Enterprise', price: 49, credits: 1000, features: ['Everything in Pro', 'Team-ready usage', 'Dedicated support'] },
};

const withGenerations = (plan) => ({
  ...plan,
  features: [`${Math.floor(plan.credits / costs().creation)} website generations`, ...plan.features],
});

const getStripe = () => (process.env.STRIPE_SECRET_KEY?.trim() ? new Stripe(process.env.STRIPE_SECRET_KEY.trim()) : null);

// Idempotently marks a transaction paid and adds credits to the user strictly once
// (safe even if Stripe webhook and client redirect verify run simultaneously).
async function fulfillTransaction(session) {
  const txId = session.metadata?.transactionId;
  const filter = txId ? { _id: txId, isPaid: false } : { sessionId: session.id, isPaid: false };

  const transaction = await Transaction.findOneAndUpdate(
    filter,
    { isPaid: true, paidAt: new Date(), sessionId: session.id },
    { returnDocument: 'after' }
  );

  if (!transaction) {
    const existing = txId ? await Transaction.findById(txId) : await Transaction.findOne({ sessionId: session.id });
    const user = existing ? await User.findById(existing.user) : null;
    return { alreadyProcessed: true, transaction: existing, user };
  }

  const user = await User.findByIdAndUpdate(
    transaction.user,
    { $inc: { credits: transaction.credits } },
    { returnDocument: 'after' }
  );
  return { alreadyProcessed: false, transaction, user };
}

export const getPlans = (req, res) =>
  res.json({
    plans: Object.values(PLANS).map(withGenerations),
    currency: (process.env.STRIPE_CURRENCY || 'usd').toUpperCase(),
    paymentsEnabled: Boolean(process.env.STRIPE_SECRET_KEY?.trim()),
    costs: costs(),
    initialCredits: Number(process.env.INITIAL_CREDITS ?? 2),
  });

export const purchaseCredits = async (req, res) => {
  const plan = PLANS[req.body?.planId];
  if (!plan) return res.status(400).json({ message: 'Invalid plan' });

  const stripe = getStripe();
  if (!stripe) return res.status(503).json({ message: 'Payments are not configured yet (STRIPE_SECRET_KEY missing).' });

  const currency = (process.env.STRIPE_CURRENCY || 'usd').toLowerCase();
  const transaction = await Transaction.create({
    user: req.user._id,
    planId: plan.id,
    amount: plan.price,
    currency,
    credits: plan.credits,
  });

  const origin = req.headers.origin || process.env.CLIENT_URL?.split(',')[0] || 'http://localhost:5173';
  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    line_items: [
      {
        price_data: {
          currency,
          product_data: {
            name: `SiteBuilder AI – ${plan.name} Plan`,
            description: `${plan.credits} AI website builder credits`,
          },
          unit_amount: Math.round(plan.price * 100),
        },
        quantity: 1,
      },
    ],
    customer_email: req.user.email,
    client_reference_id: req.user._id.toString(),
    success_url: `${origin}/pricing?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/pricing?canceled=true`,
    metadata: {
      transactionId: transaction._id.toString(),
      userId: req.user._id.toString(),
      planId: plan.id,
      credits: String(plan.credits),
    },
  });

  transaction.sessionId = session.id;
  await transaction.save();
  res.json({ url: session.url });
};

// Called by the client after Stripe redirects back – verifies payment and credits the user exactly once.
export const verifyPurchase = async (req, res) => {
  const sessionId = req.body?.sessionId;
  if (!sessionId) return res.status(400).json({ message: 'sessionId is required' });

  const stripe = getStripe();
  if (!stripe) return res.status(503).json({ message: 'Payments are not configured' });

  const session = await stripe.checkout.sessions.retrieve(sessionId);
  if (session.metadata?.userId && session.metadata.userId !== req.user._id.toString()) {
    return res.status(403).json({ message: 'This payment belongs to a different account' });
  }
  if (session.payment_status !== 'paid') return res.status(400).json({ message: 'Payment not completed yet' });

  const { alreadyProcessed, transaction, user } = await fulfillTransaction(session);
  if (alreadyProcessed) {
    return res.json({ message: 'Payment verified!', credits: user?.credits ?? req.user.credits });
  }

  res.json({
    message: `${transaction.credits} credits added to your account! 🎉`,
    credits: user?.credits ?? req.user.credits + transaction.credits,
  });
};

// Optional Stripe webhook handler for production deployments (mounted with express.raw before express.json).
export const stripeWebhook = async (req, res) => {
  const stripe = getStripe();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!stripe || !webhookSecret) {
    return res.status(503).json({ message: 'Stripe webhook is not configured' });
  }

  const sig = req.headers['stripe-signature'];
  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
  } catch (err) {
    return res.status(400).json({ message: `Webhook signature verification failed: ${err.message}` });
  }

  if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
    const session = event.data.object;
    if (session.payment_status === 'paid') {
      await fulfillTransaction(session);
    }
  }

  res.json({ received: true });
};

export const getTransactions = async (req, res) => {
  const rows = await Transaction.find({ user: req.user._id, isPaid: true })
    .sort({ paidAt: -1, updatedAt: -1 })
    .limit(20)
    .lean();

  const transactions = rows.map((t) => ({
    _id: t._id,
    planId: t.planId,
    planName: PLANS[t.planId]?.name || t.planId,
    amount: t.amount,
    currency: (t.currency || process.env.STRIPE_CURRENCY || 'usd').toUpperCase(),
    credits: t.credits,
    paidAt: t.paidAt || t.updatedAt,
  }));

  res.json({ transactions });
};
