import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ExternalLink, Globe, Search } from 'lucide-react';
import api, { getErrorMessage } from '../api/axios.js';
import Thumbnail from '../components/Thumbnail.jsx';
import Spinner from '../components/Spinner.jsx';

export default function Community() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');

  useEffect(() => {
    api
      .get('/api/community')
      .then(({ data }) => setProjects(data.projects))
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const filtered = projects.filter((p) => p.name.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">Community</h1>
          <p className="mt-1 text-sm text-zinc-400">Websites built and published by the SiteBuilder AI community.</p>
        </div>
        <label className="flex w-full items-center gap-2 rounded-xl border border-white/10 bg-zinc-950 px-3 sm:w-72">
          <Search className="size-4 text-zinc-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search websites…"
            className="h-10 w-full bg-transparent text-sm focus:outline-none"
          />
        </label>
      </div>

      {loading ? (
        <div className="flex justify-center py-24">
          <Spinner className="size-8" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-16 flex flex-col items-center rounded-2xl border border-dashed border-white/10 py-20 text-center">
          <Globe className="size-12 text-zinc-600" />
          <h2 className="mt-4 text-lg font-medium">{projects.length ? 'No matches' : 'Nothing published yet'}</h2>
          <p className="mt-1 text-sm text-zinc-500">Be the first to publish a website!</p>
          <Link to="/" className="mt-6 rounded-xl bg-white px-5 py-2.5 text-sm font-medium text-black hover:bg-zinc-200">
            Build a website
          </Link>
        </div>
      ) : (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => (
            <a
              key={p._id}
              href={`/view/${p._id}`}
              target="_blank"
              rel="noreferrer"
              className="group overflow-hidden rounded-2xl border border-white/10 bg-zinc-950 transition hover:-translate-y-0.5 hover:border-indigo-500/40"
            >
              <Thumbnail code={p.currentCode} />
              <div className="flex items-center justify-between gap-3 p-4">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-xs font-medium uppercase">
                    {p.user?.name?.[0] || '?'}
                  </span>
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-medium">{p.name}</h3>
                    <p className="text-xs text-zinc-500">by {p.user?.name || 'Anonymous'}</p>
                  </div>
                </div>
                <ExternalLink className="size-4 shrink-0 text-zinc-500 transition group-hover:text-white" />
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
