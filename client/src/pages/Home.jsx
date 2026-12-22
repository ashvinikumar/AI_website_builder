import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowRight, Code2, Download, Globe, History, MessageSquare, MousePointerClick, Sparkles, Wand2 } from 'lucide-react';
import api, { getErrorMessage } from '../api/axios.js';
import { useAuth, credits } from '../context/AuthContext.jsx';
import Spinner from '../components/Spinner.jsx';

const PENDING_PROMPT_KEY = 'pendingPrompt';

const examples = [
  'A modern landing page for a SaaS project management tool',
  'Portfolio website for a freelance photographer with a gallery',
  'Restaurant website with menu, reservations and testimonials',
  'Fitness gym website with class schedule and pricing plans',
];

const features = [
  { icon: Wand2, title: 'Prompt to website', desc: 'Describe your idea in plain English and get a complete, responsive website in seconds.' },
  { icon: Sparkles, title: 'AI prompt enhancement', desc: 'Your short idea is automatically expanded into a detailed design brief for better results.' },
  { icon: MessageSquare, title: 'Chat to revise', desc: 'Ask for changes like "make the hero darker" and watch the AI update your site.' },
  { icon: MousePointerClick, title: 'Click-to-edit', desc: 'Select any element in the live preview and tweak its text, classes and styles manually.' },
  { icon: History, title: 'Version history', desc: 'Every change is saved as a version so you can roll back anytime.' },
  { icon: Download, title: 'Export & publish', desc: 'Download clean HTML or publish your site to the community with one click.' },
];

const steps = [
  { n: '01', title: 'Describe', desc: 'Tell the AI what kind of website you need.' },
  { n: '02', title: 'Generate', desc: 'Watch the AI enhance your prompt and write the code.' },
  { n: '03', title: 'Refine & ship', desc: 'Chat, edit, then download or publish your site.' },
];

export default function Home() {
  const { user, setCredits, config } = useAuth();
  const navigate = useNavigate();
  const [prompt, setPrompt] = useState(() => localStorage.getItem(PENDING_PROMPT_KEY) || '');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!prompt.trim()) return toast.error('Please describe the website you want to build');

    if (!user) {
      localStorage.setItem(PENDING_PROMPT_KEY, prompt);
      toast('Please log in to start building', { icon: '🔒' });
      return navigate('/login', { state: { from: '/' } });
    }

    setLoading(true);
    try {
      const { data } = await api.post('/api/projects', { prompt });
      localStorage.removeItem(PENDING_PROMPT_KEY);
      setCredits(data.credits);
      navigate(`/projects/${data.projectId}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
      if (err?.response?.status === 403) navigate('/pricing');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative overflow-hidden">
      {/* Background */}
      <div className="bg-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_70%)]" />
      <div className="animate-blob pointer-events-none absolute -top-40 left-1/2 size-[36rem] -translate-x-1/2 rounded-full bg-indigo-600/30 blur-[120px]" />
      <div className="animate-blob pointer-events-none absolute top-20 right-0 size-80 rounded-full bg-fuchsia-600/20 blur-[100px]" />

      {/* Hero */}
      <section className="relative mx-auto flex max-w-4xl flex-col items-center px-4 pt-20 pb-24 text-center sm:pt-28">
        <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs text-zinc-300">
          <Sparkles className="size-3.5 text-indigo-400" /> AI-powered website builder
        </span>
        <h1 className="text-4xl font-semibold leading-tight tracking-tight sm:text-6xl">
          Turn your ideas into{' '}
          <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-fuchsia-400 bg-clip-text text-transparent">
            stunning websites
          </span>{' '}
          in seconds
        </h1>
        <p className="mt-6 max-w-2xl text-base text-zinc-400 sm:text-lg">
          Describe what you want, and our AI designs, codes and delivers a fully responsive website. Then refine it with
          chat or by clicking directly on the page.
        </p>

        <form
          onSubmit={handleSubmit}
          className="mt-10 w-full max-w-2xl rounded-2xl border border-white/10 bg-zinc-950/80 p-3 text-left shadow-2xl shadow-indigo-500/10 backdrop-blur focus-within:border-indigo-500/50"
        >
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleSubmit(e);
            }}
            rows={4}
            maxLength={2000}
            placeholder="Describe your website… e.g. A landing page for an AI note-taking app with pricing and FAQ"
            className="w-full resize-none bg-transparent p-2 text-sm text-white placeholder:text-zinc-500 focus:outline-none sm:text-base"
          />
          <div className="flex items-center justify-between gap-2 px-2">
            <span className="text-xs text-zinc-500">{prompt.length}/2000 · {credits(config.costs.creation)} per website</span>
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-fuchsia-500 px-5 py-2.5 text-sm font-medium transition hover:opacity-90 disabled:opacity-60"
            >
              {loading ? <Spinner className="size-4 text-white" /> : <Sparkles className="size-4" />}
              {loading ? 'Creating…' : 'Create with AI'}
            </button>
          </div>
        </form>

        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {examples.map((ex) => (
            <button
              key={ex}
              onClick={() => setPrompt(ex)}
              className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-zinc-400 transition hover:border-indigo-500/50 hover:text-white"
            >
              {ex}
            </button>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="relative mx-auto max-w-6xl px-4 pb-24">
        <h2 className="text-center text-3xl font-semibold">How it works</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {steps.map((s) => (
            <div key={s.n} className="rounded-2xl border border-white/10 bg-zinc-950 p-6">
              <span className="text-sm font-semibold text-indigo-400">{s.n}</span>
              <h3 className="mt-2 text-xl font-medium">{s.title}</h3>
              <p className="mt-2 text-sm text-zinc-400">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="relative mx-auto max-w-6xl px-4 pb-24">
        <div className="text-center">
          <h2 className="text-3xl font-semibold">Everything you need to ship fast</h2>
          <p className="mt-3 text-zinc-400">From first prompt to published website, without writing a line of code.</p>
        </div>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="group rounded-2xl border border-white/10 bg-gradient-to-b from-zinc-900/80 to-zinc-950 p-6 transition hover:border-indigo-500/40"
            >
              <span className="flex size-11 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400 transition group-hover:bg-indigo-500/20">
                <Icon className="size-5" />
              </span>
              <h3 className="mt-4 font-medium">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="relative mx-auto max-w-5xl px-4 pb-24">
        <div className="overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-indigo-600/30 via-purple-600/20 to-fuchsia-600/30 p-10 text-center sm:p-14">
          <Code2 className="mx-auto size-10 text-indigo-300" />
          <h2 className="mt-4 text-3xl font-semibold">Ready to build your next website?</h2>
          <p className="mx-auto mt-3 max-w-xl text-zinc-300">
            Get {credits(config.initialCredits)} free when you sign up. No credit card required.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <button
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-medium text-black hover:bg-zinc-200"
            >
              Start building <ArrowRight className="size-4" />
            </button>
            <button
              onClick={() => navigate('/community')}
              className="flex items-center gap-2 rounded-full border border-white/20 px-6 py-3 text-sm font-medium hover:bg-white/10"
            >
              <Globe className="size-4" /> Explore community
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
