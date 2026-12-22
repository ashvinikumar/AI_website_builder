import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bot, Eye, GitBranch, RotateCcw, Send, User } from 'lucide-react';
import Spinner from './Spinner.jsx';
import { credits } from '../context/AuthContext.jsx';

const formatTime = (d) => new Date(d).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

export default function ChatSidebar({ project, onSend, onRollback, revisionCost = 1 }) {
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);

  const items = useMemo(() => {
    const msgs = (project.conversation || []).map((m) => ({ ...m, kind: 'message' }));
    const versions = (project.versions || []).map((v) => ({ ...v, kind: 'version' }));
    return [...msgs, ...versions].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
  }, [project.conversation, project.versions]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [items.length, project.isGenerating]);

  const submit = async (e) => {
    e?.preventDefault();
    const text = message.trim();
    if (!text || project.isGenerating || sending) return;
    setSending(true);
    const ok = await onSend(text);
    if (ok) setMessage('');
    setSending(false);
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {items.map((item) =>
          item.kind === 'message' ? (
            <div key={item._id} className={`flex gap-2.5 ${item.role === 'user' ? 'flex-row-reverse' : ''}`}>
              <span
                className={`flex size-7 shrink-0 items-center justify-center rounded-full ${
                  item.role === 'user' ? 'bg-zinc-700' : 'bg-gradient-to-br from-indigo-500 to-fuchsia-500'
                }`}
              >
                {item.role === 'user' ? <User className="size-3.5" /> : <Bot className="size-3.5" />}
              </span>
              <div
                className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                  item.role === 'user'
                    ? 'rounded-tr-sm bg-indigo-600 text-white'
                    : 'rounded-tl-sm border border-white/5 bg-zinc-900 text-zinc-200'
                }`}
              >
                {item.content}
              </div>
            </div>
          ) : (
            <div key={item._id} className="mx-auto w-full max-w-[92%] rounded-xl border border-white/10 bg-zinc-900/60 p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <GitBranch className="size-4 shrink-0 text-indigo-400" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-zinc-200">{item.description || 'Code updated'}</p>
                    <p className="text-[11px] text-zinc-500">{formatTime(item.timestamp)}</p>
                  </div>
                </div>
                <Link
                  to={`/preview/${project._id}/${item._id}`}
                  target="_blank"
                  title="Preview this version"
                  className="rounded-md p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
                >
                  <Eye className="size-3.5" />
                </Link>
              </div>
              <div className="mt-2.5">
                {project.currentVersionIndex === item._id ? (
                  <span className="inline-block rounded-md bg-emerald-500/15 px-2 py-1 text-[11px] font-medium text-emerald-400">
                    Current version
                  </span>
                ) : (
                  <button
                    onClick={() => onRollback(item._id)}
                    disabled={project.isGenerating}
                    className="flex items-center gap-1.5 rounded-md bg-white/5 px-2 py-1 text-[11px] text-zinc-300 hover:bg-white/10 disabled:opacity-50"
                  >
                    <RotateCcw className="size-3" /> Roll back to this version
                  </button>
                )}
              </div>
            </div>
          )
        )}

        {project.isGenerating && (
          <div className="flex gap-2.5">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-fuchsia-500">
              <Bot className="size-3.5" />
            </span>
            <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-sm border border-white/5 bg-zinc-900 px-4 py-3">
              {[0, 150, 300].map((d) => (
                <span key={d} className="size-1.5 animate-bounce rounded-full bg-indigo-400" style={{ animationDelay: `${d}ms` }} />
              ))}
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={submit} className="border-t border-white/10 p-3">
        <div className="rounded-xl border border-white/10 bg-zinc-900 p-2 focus-within:border-indigo-500/60">
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) submit(e);
            }}
            rows={2}
            disabled={project.isGenerating}
            placeholder={project.isGenerating ? 'Please wait, AI is working…' : 'Describe a change… e.g. "Make the hero section dark blue"'}
            className="w-full resize-none bg-transparent px-1 text-sm text-white placeholder:text-zinc-500 focus:outline-none disabled:cursor-not-allowed"
          />
          <div className="flex items-center justify-between">
            <span className="px-1 text-[11px] text-zinc-500">{credits(revisionCost)} per revision</span>
            <button
              type="submit"
              disabled={!message.trim() || project.isGenerating || sending}
              className="flex size-8 items-center justify-center rounded-lg bg-gradient-to-r from-indigo-500 to-fuchsia-500 disabled:opacity-40"
            >
              {sending ? <Spinner className="size-4 text-white" /> : <Send className="size-4" />}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
