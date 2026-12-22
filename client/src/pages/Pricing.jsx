import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Check, Coins, CreditCard, Receipt, ShieldCheck, Sparkles } from 'lucide-react';
import api, { getErrorMessage } from '../api/axios.js';
import { useAuth, credits } from '../context/AuthContext.jsx';
import Spinner from '../components/Spinner.jsx';

const formatPrice = (amount, currency = 'USD') =>
  currency === 'USD' ? `$${amount}` : `${currency} ${amount}`;

export default function Pricing() {
  const { user, loading: authLoading, setCredits } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [info, setInfo] = useState(null);
  const [buying, setBuying] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [transactions, setTransactions] = useState([]);
  const verified = useRef(false);

  useEffect(() => {
    api
      .get('/api/user/plans')
      .then(({ data }) => setInfo(data))
      .catch((err) => toast.error(getErrorMessage(err)));
  }, []);

  const loadTransactions = useCallback(() => {
    if (!user) {
      setTransactions([]);
      return;
    }
    api
      .get('/api/user/transactions')
      .then(({ data }) => setTransactions(data.transactions || []))
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    loadTransactions();
  }, [loadTransactions]);

  // Handle return from Stripe Checkout.
  useEffect(() => {
    if (params.get('canceled')) {
      toast('Payment canceled — you have not been charged.', { icon: '⚠️' });
      setParams({}, { replace: true });
      return;
    }

    const sessionId = params.get('session_id');
    if (!sessionId || authLoading) return;

    if (!user) {
      navigate('/login', { replace: true, state: { from: `/pricing?session_id=${encodeURIComponent(sessionId)}` } });
      return;
    }

    if (verified.current) return;
    verified.current = true;
    setVerifying(true);

    api
      .post('/api/user/purchase/verify', { sessionId })
      .then(({ data }) => {
        setCredits(data.credits);
        toast.success(data.message);
        loadTransactions();
      })
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => {
        setVerifying(false);
        setParams({}, { replace: true });
      });
  }, [params, user, authLoading, setCredits, setParams, navigate, loadTransactions]);

  const buy = async (planId) => {
    if (!user) return navigate('/login', { state: { from: '/pricing' } });
    setBuying(planId);
    try {
      const { data } = await api.post('/api/user/purchase', { planId });
      window.location.href = data.url;
    } catch (err) {
      toast.error(getErrorMessage(err));
      setBuying('');
    }
  };

  return (
    <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="pointer-events-none absolute top-0 left-1/2 size-96 -translate-x-1/2 rounded-full bg-indigo-600/20 blur-[120px]" />

      {verifying && (
        <div className="relative mx-auto mb-8 flex max-w-md items-center justify-center gap-3 rounded-2xl border border-indigo-500/40 bg-indigo-500/10 px-5 py-3.5 text-sm text-indigo-200">
          <Spinner className="size-4" /> Verifying your payment with Stripe…
        </div>
      )}

      <div className="relative text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs text-zinc-300">
          <Coins className="size-3.5 text-amber-400" /> Simple, credit-based pricing
        </span>
        <h1 className="mt-6 text-4xl font-semibold">Choose your plan</h1>
        <p className="mx-auto mt-3 max-w-xl text-zinc-400">
          Pay only for what you use. Creating a website costs {credits(info?.costs.creation ?? 1)} and each AI revision
          costs {credits(info?.costs.revision ?? 1)}. Manual edits are always free.
        </p>
        {user && (
          <p className="mt-4 text-sm text-zinc-300">
            You currently have <span className="font-semibold text-amber-400">{credits(user.credits)}</span>.
          </p>
        )}
      </div>

      {!info ? (
        <div className="flex justify-center py-24">
          <Spinner className="size-8" />
        </div>
      ) : (
        <>
          <div className="relative mt-14 grid gap-6 md:grid-cols-3">
            {info.plans.map((plan) => (
              <div
                key={plan.id}
                className={`relative flex flex-col rounded-2xl border p-7 ${
                  plan.popular
                    ? 'border-indigo-500/60 bg-gradient-to-b from-indigo-500/15 to-zinc-950 shadow-2xl shadow-indigo-500/10'
                    : 'border-white/10 bg-zinc-950'
                }`}
              >
                {plan.popular && (
                  <span className="absolute -top-3 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full bg-gradient-to-r from-indigo-500 to-fuchsia-500 px-3 py-1 text-xs font-medium">
                    <Sparkles className="size-3" /> Most popular
                  </span>
                )}
                <h3 className="text-lg font-medium">{plan.name}</h3>
                <p className="mt-4">
                  <span className="text-4xl font-semibold">{formatPrice(plan.price, info.currency)}</span>
                  <span className="text-sm text-zinc-500"> one-time</span>
                </p>
                <p className="mt-1 text-sm text-amber-400">{plan.credits} credits</p>
                <ul className="mt-6 flex-1 space-y-3">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-center gap-2 text-sm text-zinc-300">
                      <Check className="size-4 text-emerald-400" /> {f}
                    </li>
                  ))}
                </ul>
                <button
                  onClick={() => buy(plan.id)}
                  disabled={Boolean(buying) || verifying || !info.paymentsEnabled}
                  className={`mt-8 flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-medium transition disabled:opacity-50 ${
                    plan.popular
                      ? 'bg-gradient-to-r from-indigo-500 to-fuchsia-500 hover:opacity-90'
                      : 'bg-white text-black hover:bg-zinc-200'
                  }`}
                >
                  {buying === plan.id ? <Spinner className="size-4" /> : <CreditCard className="size-4" />}
                  {buying === plan.id ? 'Redirecting to Stripe…' : info.paymentsEnabled ? 'Buy credits' : 'Coming soon'}
                </button>
              </div>
            ))}
          </div>

          {info.paymentsEnabled ? (
            <p className="mt-8 flex items-center justify-center gap-1.5 text-center text-xs text-zinc-500">
              <ShieldCheck className="size-4 text-emerald-400" /> Secure one-time checkout powered by Stripe. Credits never expire.
            </p>
          ) : (
            <p className="mt-8 text-center text-xs text-zinc-500">
              Payments are not configured on this server yet. Add a Stripe secret key to enable credit purchases.
            </p>
          )}

          {user && transactions.length > 0 && (
            <div className="relative mt-16 rounded-2xl border border-white/10 bg-zinc-950/90 p-6">
              <div className="flex items-center gap-2">
                <Receipt className="size-4 text-indigo-400" />
                <h2 className="text-base font-medium">Purchase history</h2>
              </div>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/10 text-xs text-zinc-500">
                      <th className="pb-2.5 font-medium">Date</th>
                      <th className="pb-2.5 font-medium">Plan</th>
                      <th className="pb-2.5 font-medium">Credits</th>
                      <th className="pb-2.5 font-medium">Amount</th>
                      <th className="pb-2.5 text-right font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {transactions.map((tx) => (
                      <tr key={tx._id} className="text-zinc-300">
                        <td className="py-3 text-xs text-zinc-400">{new Date(tx.paidAt).toLocaleString()}</td>
                        <td className="py-3 font-medium text-white">{tx.planName}</td>
                        <td className="py-3 text-amber-400">+{tx.credits}</td>
                        <td className="py-3">{formatPrice(tx.amount, tx.currency)}</td>
                        <td className="py-3 text-right">
                          <span className="inline-block rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-400">
                            Paid
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
