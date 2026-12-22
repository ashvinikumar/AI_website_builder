import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import { useAuth, credits } from '../context/AuthContext.jsx';
import { getErrorMessage } from '../api/axios.js';
import Spinner from '../components/Spinner.jsx';

export default function Auth({ mode }) {
  const isSignup = mode === 'signup';
  const { user, login, register, config } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/';

  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) navigate(redirectTo, { replace: true });
  }, [user, navigate, redirectTo]);

  const onChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isSignup) {
        await register(form.name, form.email, form.password);
        toast.success(`Account created! You got ${credits(config.initialCredits)} free 🎉`);
      } else {
        await login(form.email, form.password);
        toast.success('Welcome back!');
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const inputWrap =
    'flex items-center gap-3 rounded-xl border border-white/10 bg-zinc-900/60 px-4 focus-within:border-indigo-500/60';
  const input = 'h-12 w-full bg-transparent text-sm text-white placeholder:text-zinc-500 focus:outline-none';

  return (
    <div className="relative flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-16">
      <div className="pointer-events-none absolute top-10 left-1/2 size-96 -translate-x-1/2 rounded-full bg-indigo-600/20 blur-[120px]" />
      <form
        onSubmit={onSubmit}
        className="relative w-full max-w-md rounded-2xl border border-white/10 bg-zinc-950/80 p-8 shadow-2xl backdrop-blur"
      >
        <h1 className="text-2xl font-semibold">{isSignup ? 'Create your account' : 'Welcome back'}</h1>
        <p className="mt-1 text-sm text-zinc-400">
          {isSignup ? `Sign up and get ${credits(config.initialCredits)} free to start building.` : 'Log in to continue building.'}
        </p>

        <div className="mt-8 space-y-4">
          {isSignup && (
            <label className={inputWrap}>
              <User className="size-4 text-zinc-500" />
              <input name="name" value={form.name} onChange={onChange} placeholder="Full name" required className={input} />
            </label>
          )}
          <label className={inputWrap}>
            <Mail className="size-4 text-zinc-500" />
            <input
              name="email"
              type="email"
              value={form.email}
              onChange={onChange}
              placeholder="Email address"
              required
              autoComplete="email"
              className={input}
            />
          </label>
          <label className={inputWrap}>
            <Lock className="size-4 text-zinc-500" />
            <input
              name="password"
              type={showPassword ? 'text' : 'password'}
              value={form.password}
              onChange={onChange}
              placeholder="Password (min 6 characters)"
              required
              minLength={6}
              autoComplete={isSignup ? 'new-password' : 'current-password'}
              className={input}
            />
            <button type="button" onClick={() => setShowPassword((s) => !s)} className="text-zinc-500 hover:text-white">
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </label>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-fuchsia-500 text-sm font-medium transition hover:opacity-90 disabled:opacity-60"
        >
          {loading && <Spinner className="size-4 text-white" />}
          {isSignup ? 'Create account' : 'Log in'}
        </button>

        <p className="mt-6 text-center text-sm text-zinc-400">
          {isSignup ? 'Already have an account? ' : "Don't have an account? "}
          <Link
            to={isSignup ? '/login' : '/signup'}
            state={location.state}
            className="font-medium text-indigo-400 hover:text-indigo-300"
          >
            {isSignup ? 'Log in' : 'Sign up'}
          </Link>
        </p>
      </form>
    </div>
  );
}
