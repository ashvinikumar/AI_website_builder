import { Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Logo({ className = '' }) {
  return (
    <Link to="/" className={`flex items-center gap-2 font-semibold tracking-tight ${className}`}>
      <span className="flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-fuchsia-500">
        <Sparkles className="size-4 text-white" />
      </span>
      <span className="text-lg">
        SiteBuilder<span className="text-indigo-400">AI</span>
      </span>
    </Link>
  );
}
