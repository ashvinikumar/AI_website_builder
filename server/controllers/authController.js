import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const getCookieOptions = (req) => {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const crossSite = process.env.COOKIE_SAME_SITE === 'none' && isHttps;
  return {
    httpOnly: true,
    secure: isHttps,
    sameSite: crossSite ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
};

const sendToken = (req, res, user, status = 200) => {
  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.cookie('token', token, getCookieOptions(req));
  res.status(status).json({ user: user.toSafeJSON() });
};

export const register = async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name?.trim() || !email?.trim() || !password) {
    return res.status(400).json({ message: 'Name, email and password are required' });
  }
  if (password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });
  if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ message: 'Please enter a valid email' });

  const exists = await User.findOne({ email: email.toLowerCase() });
  if (exists) return res.status(409).json({ message: 'An account with this email already exists' });

  const user = await User.create({ name, email, password: await bcrypt.hash(password, 10) });
  sendToken(req, res, user, 201);
};

export const login = async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ message: 'Email and password are required' });

  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }
  sendToken(req, res, user);
};

export const logout = (req, res) => {
  res.clearCookie('token', { ...getCookieOptions(req), maxAge: undefined });
  res.json({ message: 'Logged out' });
};

// Returns { user: null } (200) for logged-out visitors to avoid noisy 401s on page load.
export const me = (req, res) => res.json({ user: req.user ? req.user.toSafeJSON() : null });
