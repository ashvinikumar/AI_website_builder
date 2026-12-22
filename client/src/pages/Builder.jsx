import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  Coins,
  Download,
  ExternalLink,
  Eye,
  Globe,
  GlobeLock,
  Laptop,
  MessageSquare,
  MousePointerClick,
  Save,
  Smartphone,
  Tablet,
  X,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/axios.js';
import { useAuth } from '../context/AuthContext.jsx';
import ChatSidebar from '../components/ChatSidebar.jsx';
import ProjectPreview from '../components/ProjectPreview.jsx';
import Spinner from '../components/Spinner.jsx';
import { downloadHtml } from '../utils/editor.js';

const devices = [
  { id: 'desktop', icon: Laptop, label: 'Desktop' },
  { id: 'tablet', icon: Tablet, label: 'Tablet' },
  { id: 'mobile', icon: Smartphone, label: 'Mobile' },
];

export default function Builder() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { user, setCredits, refreshUser, config } = useAuth();
  const previewRef = useRef(null);
  const wasGenerating = useRef(false);

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [device, setDevice] = useState('desktop');
  const [editMode, setEditMode] = useState(false);
  const [unsaved, setUnsaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [chatOpen, setChatOpen] = useState(false); // mobile only

  const fetchProject = useCallback(async () => {
    try {
      const { data } = await api.get(`/api/projects/${projectId}`);
      setProject(data.project);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not load project'));
      navigate('/projects');
    } finally {
      setLoading(false);
    }
  }, [projectId, navigate]);

  useEffect(() => {
    fetchProject();
  }, [fetchProject]);

  // Poll while the AI is generating to show progress in real time.
  useEffect(() => {
    if (!project?.isGenerating) return;
    const t = setInterval(fetchProject, 2500);
    return () => clearInterval(t);
  }, [project?.isGenerating, fetchProject]);

  // When a generation finishes, refresh credits (in case of refunds) and notify.
  useEffect(() => {
    if (!project) return;
    if (wasGenerating.current && !project.isGenerating) {
      refreshUser();
      setUnsaved(false);
      const last = project.conversation.at(-1);
      if (last?.content?.startsWith('Sorry')) toast.error('Generation failed – credits refunded');
      else toast.success('Website updated!');
    }
    wasGenerating.current = project.isGenerating;
  }, [project, refreshUser]);

  // Warn before leaving with unsaved manual edits.
  useEffect(() => {
    if (!unsaved) return;
    const handler = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [unsaved]);

  const handleSend = async (message) => {
    if (unsaved && !window.confirm('You have unsaved manual edits that will be lost. Continue?')) return false;
    try {
      const { data } = await api.post(`/api/projects/${projectId}/revision`, { message });
      setProject(data.project);
      setCredits(data.credits);
      setUnsaved(false);
      return true;
    } catch (err) {
      toast.error(getErrorMessage(err));
      if (err?.response?.status === 403) navigate('/pricing');
      return false;
    }
  };

  const handleRollback = async (versionId) => {
    if (unsaved && !window.confirm('You have unsaved manual edits that will be lost. Continue?')) return;
    try {
      const { data } = await api.post(`/api/projects/${projectId}/rollback/${versionId}`);
      setProject(data.project);
      setUnsaved(false);
      toast.success('Rolled back to selected version');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleSave = async () => {
    const code = previewRef.current?.getCode();
    if (!code) return;
    setSaving(true);
    try {
      const { data } = await api.put(`/api/projects/${projectId}/code`, { code });
      setProject(data.project);
      setUnsaved(false);
      toast.success('Changes saved');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDownload = () => {
    const code = previewRef.current?.getCode() || project.currentCode;
    downloadHtml(code, project.name);
  };

  const togglePublish = async () => {
    setPublishing(true);
    try {
      const { data } = await api.patch(`/api/projects/${projectId}`, { isPublished: !project.isPublished });
      setProject((p) => ({ ...p, isPublished: data.project.isPublished }));
      toast.success(data.project.isPublished ? 'Published to the community! 🎉' : 'Website unpublished');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setPublishing(false);
    }
  };

  if (loading || !project) {
    return (
      <div className="flex h-screen items-center justify-center bg-black">
        <Spinner className="size-8" />
      </div>
    );
  }

  const hasCode = Boolean(project.currentCode);
  const iconBtn =
    'flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-zinc-300 transition hover:bg-white/10 hover:text-white disabled:pointer-events-none disabled:opacity-40';

  return (
    <div className="flex h-screen flex-col bg-black text-white">
      {/* Toolbar */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-white/10 px-3">
        <div className="flex min-w-0 items-center gap-2">
          <Link to="/projects" className="rounded-lg p-2 text-zinc-400 hover:bg-white/10 hover:text-white" title="Back to projects">
            <ArrowLeft className="size-4" />
          </Link>
          <div className="min-w-0">
            <h1 className="max-w-[12rem] truncate text-sm font-medium sm:max-w-xs">{project.name}</h1>
            <p className="text-[11px] text-zinc-500">
              {project.isGenerating ? 'AI is working…' : unsaved ? 'Unsaved changes' : 'All changes saved'}
            </p>
          </div>
        </div>

        <div className="hidden items-center gap-1 rounded-lg border border-white/10 bg-zinc-950 p-1 lg:flex">
          {devices.map(({ id, icon: Icon, label }) => (
            <button
              key={id}
              onClick={() => setDevice(id)}
              title={label}
              className={`rounded-md p-1.5 transition ${device === id ? 'bg-white/10 text-white' : 'text-zinc-500 hover:text-white'}`}
            >
              <Icon className="size-4" />
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1">
          <span className="mr-1 hidden items-center gap-1 text-xs text-zinc-400 lg:flex">
            <Coins className="size-3.5 text-amber-400" /> {user?.credits}
          </span>
          <button
            onClick={() => setEditMode((m) => !m)}
            disabled={!hasCode || project.isGenerating}
            title="Click elements in the preview to edit them"
            className={`${iconBtn} ${editMode ? 'bg-indigo-500/20 text-indigo-300' : ''}`}
          >
            <MousePointerClick className="size-4" />
            <span className="hidden lg:inline">{editMode ? 'Editing' : 'Edit'}</span>
          </button>
          <button onClick={handleSave} disabled={!unsaved || saving || project.isGenerating} className={iconBtn} title="Save manual edits">
            {saving ? <Spinner className="size-4" /> : <Save className="size-4" />}
            <span className="hidden lg:inline">Save</span>
          </button>
          <button onClick={() => window.open(`/preview/${project._id}`, '_blank')} disabled={!hasCode} className={iconBtn} title="Open full preview">
            <Eye className="size-4" />
            <span className="hidden lg:inline">Preview</span>
          </button>
          <button onClick={handleDownload} disabled={!hasCode} className={iconBtn} title="Download HTML">
            <Download className="size-4" />
            <span className="hidden lg:inline">Download</span>
          </button>
          {project.isPublished && (
            <a href={`/view/${project._id}`} target="_blank" rel="noreferrer" className={iconBtn} title="Open published site">
              <ExternalLink className="size-4" />
            </a>
          )}
          <button
            onClick={togglePublish}
            disabled={!hasCode || publishing || project.isGenerating}
            className={`ml-1 flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition disabled:opacity-40 ${
              project.isPublished
                ? 'border border-white/15 text-zinc-200 hover:bg-white/10'
                : 'bg-gradient-to-r from-indigo-500 to-fuchsia-500 hover:opacity-90'
            }`}
          >
            {publishing ? (
              <Spinner className="size-4 text-white" />
            ) : project.isPublished ? (
              <GlobeLock className="size-4" />
            ) : (
              <Globe className="size-4" />
            )}
            <span className="hidden sm:inline">{project.isPublished ? 'Unpublish' : 'Publish'}</span>
          </button>
        </div>
      </header>

      <div className="relative flex min-h-0 flex-1">
        {/* Chat sidebar */}
        <aside
          className={`absolute inset-y-0 left-0 z-20 w-full max-w-sm border-r border-white/10 bg-zinc-950 transition-transform md:static md:w-96 md:translate-x-0 ${
            chatOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <button
            onClick={() => setChatOpen(false)}
            className="absolute top-2 right-2 z-10 rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 md:hidden"
          >
            <X className="size-4" />
          </button>
          <ChatSidebar project={project} onSend={handleSend} onRollback={handleRollback} revisionCost={config.costs.revision} />
        </aside>

        {/* Preview */}
        <section className="min-w-0 flex-1 bg-zinc-900/40 p-3">
          {editMode && hasCode && !project.isGenerating && (
            <div className="mb-2 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-3 py-1.5 text-xs text-indigo-200">
              Edit mode is on – click any element in the preview to edit its text, classes and styles.
            </div>
          )}
          <div className={editMode && hasCode && !project.isGenerating ? 'h-[calc(100%-2.25rem)]' : 'h-full'}>
            <ProjectPreview
              ref={previewRef}
              code={project.currentCode}
              device={device}
              isGenerating={project.isGenerating}
              editMode={editMode}
              onEdit={() => setUnsaved(true)}
            />
          </div>
        </section>

        <button
          onClick={() => setChatOpen(true)}
          className="absolute bottom-4 left-4 z-10 flex items-center gap-2 rounded-full bg-gradient-to-r from-indigo-500 to-fuchsia-500 px-4 py-2.5 text-sm font-medium shadow-lg md:hidden"
        >
          <MessageSquare className="size-4" /> Chat
        </button>
      </div>
    </div>
  );
}
