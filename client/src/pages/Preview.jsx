import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Download } from 'lucide-react';
import api, { getErrorMessage } from '../api/axios.js';
import Spinner from '../components/Spinner.jsx';
import { downloadHtml } from '../utils/editor.js';

// Full-screen preview of the owner's project (optionally a specific version).
export default function Preview() {
  const { projectId, versionId } = useParams();
  const [state, setState] = useState({ loading: true, code: '', name: '', error: '' });

  useEffect(() => {
    api
      .get(`/api/projects/${projectId}`)
      .then(({ data }) => {
        const p = data.project;
        const code = versionId ? p.versions.find((v) => v._id === versionId)?.code : p.currentCode;
        setState({ loading: false, code: code || '', name: p.name, error: code ? '' : 'Nothing to preview yet' });
      })
      .catch((err) => setState({ loading: false, code: '', name: '', error: getErrorMessage(err) }));
  }, [projectId, versionId]);

  useEffect(() => {
    if (state.name) document.title = `${state.name} – Preview`;
  }, [state.name]);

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
        <Link to="/projects" className="text-indigo-400 hover:underline">
          Back to projects
        </Link>
      </div>
    );
  }

  return (
    <div className="relative h-screen w-full bg-white">
      <iframe title={state.name} srcDoc={state.code} sandbox="allow-scripts allow-forms allow-popups allow-modals" className="h-full w-full border-0" />
      <div className="fixed bottom-4 left-4 flex gap-2">
        <Link
          to={`/projects/${projectId}`}
          className="flex items-center gap-1.5 rounded-full bg-black/80 px-3 py-2 text-xs text-white shadow-lg backdrop-blur hover:bg-black"
        >
          <ArrowLeft className="size-3.5" /> Editor
        </Link>
        <button
          onClick={() => downloadHtml(state.code, state.name)}
          className="flex items-center gap-1.5 rounded-full bg-black/80 px-3 py-2 text-xs text-white shadow-lg backdrop-blur hover:bg-black"
        >
          <Download className="size-3.5" /> Download
        </button>
      </div>
    </div>
  );
}
