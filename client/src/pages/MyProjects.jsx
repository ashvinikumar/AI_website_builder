import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Eye, Globe, Loader2, Plus, Trash2 } from 'lucide-react';
import api, { getErrorMessage } from '../api/axios.js';
import Thumbnail from '../components/Thumbnail.jsx';
import Spinner from '../components/Spinner.jsx';

export default function MyProjects() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/api/projects')
      .then(({ data }) => setProjects(data.projects))
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    if (!window.confirm('Delete this project? This cannot be undone.')) return;
    try {
      await api.delete(`/api/projects/${id}`);
      setProjects((p) => p.filter((x) => x._id !== id));
      toast.success('Project deleted');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">My Projects</h1>
          <p className="mt-1 text-sm text-zinc-400">All the websites you&apos;ve built with AI.</p>
        </div>
        <Link
          to="/"
          className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-fuchsia-500 px-4 py-2.5 text-sm font-medium hover:opacity-90"
        >
          <Plus className="size-4" /> New website
        </Link>
      </div>

      {loading ? (
        <div className="flex justify-center py-24">
          <Spinner className="size-8" />
        </div>
      ) : projects.length === 0 ? (
        <div className="mt-16 flex flex-col items-center rounded-2xl border border-dashed border-white/10 py-20 text-center">
          <Globe className="size-12 text-zinc-600" />
          <h2 className="mt-4 text-lg font-medium">No projects yet</h2>
          <p className="mt-1 text-sm text-zinc-500">Describe your first website and let AI build it.</p>
          <Link to="/" className="mt-6 rounded-xl bg-white px-5 py-2.5 text-sm font-medium text-black hover:bg-zinc-200">
            Create your first website
          </Link>
        </div>
      ) : (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <div
              key={p._id}
              onClick={() => navigate(`/projects/${p._id}`)}
              className="group cursor-pointer overflow-hidden rounded-2xl border border-white/10 bg-zinc-950 transition hover:-translate-y-0.5 hover:border-indigo-500/40"
            >
              <div className="relative">
                <Thumbnail code={p.currentCode} label={p.isGenerating ? 'Generating…' : 'No preview yet'} />
                {p.isGenerating && (
                  <span className="absolute top-3 left-3 flex items-center gap-1.5 rounded-full bg-black/80 px-2.5 py-1 text-xs text-indigo-300">
                    <Loader2 className="size-3 animate-spin" /> Generating
                  </span>
                )}
                {p.isPublished && (
                  <span className="absolute top-3 right-3 rounded-full bg-emerald-500/90 px-2.5 py-1 text-xs font-medium text-black">
                    Published
                  </span>
                )}
              </div>
              <div className="flex items-start justify-between gap-3 p-4">
                <div className="min-w-0">
                  <h3 className="truncate font-medium">{p.name}</h3>
                  <p className="mt-1 text-xs text-zinc-500">Updated {new Date(p.updatedAt).toLocaleDateString()}</p>
                </div>
                <div className="flex shrink-0 gap-1 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
                  {p.currentCode && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        window.open(`/preview/${p._id}`, '_blank');
                      }}
                      title="Preview"
                      className="rounded-lg p-2 text-zinc-400 hover:bg-white/10 hover:text-white"
                    >
                      <Eye className="size-4" />
                    </button>
                  )}
                  <button
                    onClick={(e) => handleDelete(e, p._id)}
                    title="Delete"
                    className="rounded-lg p-2 text-zinc-400 hover:bg-red-500/10 hover:text-red-400"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
