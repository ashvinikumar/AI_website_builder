import { Globe } from 'lucide-react';

// Scaled-down, non-interactive live preview of a generated website.
export default function Thumbnail({ code, label = 'No preview yet' }) {
  return (
    <div className="relative aspect-video w-full overflow-hidden bg-zinc-900">
      {code ? (
        <iframe
          title="Website preview"
          srcDoc={code}
          sandbox="allow-scripts"
          loading="lazy"
          className="pointer-events-none absolute left-0 top-0 h-[400%] w-[400%] origin-top-left scale-25 border-0 bg-white"
        />
      ) : (
        <div className="flex h-full flex-col items-center justify-center gap-2 text-zinc-600">
          <Globe className="size-8" />
          <span className="text-xs">{label}</span>
        </div>
      )}
    </div>
  );
}
