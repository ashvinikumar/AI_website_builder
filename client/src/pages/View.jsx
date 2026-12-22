import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import api, { getErrorMessage } from '../api/axios.js';
import Spinner from '../components/Spinner.jsx';

// Public page that renders a published website full-screen.
export default function View() {
  const { projectId } = useParams();
  const [state, setState] = useState({ loading: true, project: null, error: '' });

  useEffect(() => {
    api
      .get(`/api/community/${projectId}`)
      .then(({ data }) => {
        setState({ loading: false, project: data.project, error: '' });
        document.title = data.project.name;
      })
      .catch((err) => setState({ loading: false, project: null, error: getErrorMessage(err) }));
  }, [projectId]);

  if (state.loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-black">
        <Spinner className="size-8" />
      </div>
    );
  }

  if (state.error) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-4 bg-black text-zinc-400">
        <p>{state.error}</p>
        <Link to="/community" className="text-indigo-400 hover:underline">
          Explore the community
        </Link>
      </div>
    );
  }

  return (
    <div className="relative h-screen w-full bg-white">
      <iframe
        title={state.project.name}
        srcDoc={state.project.currentCode}
        sandbox="allow-scripts allow-forms allow-popups allow-modals"
        className="h-full w-full border-0"
      />
      <Link
        to="/"
        className="fixed right-4 bottom-4 flex items-center gap-1.5 rounded-full bg-black/85 px-3 py-2 text-xs text-white shadow-lg backdrop-blur hover:bg-black"
      >
        <Sparkles className="size-3.5 text-indigo-400" /> Built with SiteBuilder AI
      </Link>
    </div>
  );
}
