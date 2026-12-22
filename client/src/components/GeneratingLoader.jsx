import { useEffect, useState } from 'react';
import { Check, Loader2 } from 'lucide-react';

const STEPS = [
  'Analyzing your request',
  'Enhancing your prompt',
  'Planning layout & sections',
  'Writing HTML & Tailwind CSS',
  'Adding interactivity & animations',
  'Polishing final touches',
];

export default function GeneratingLoader() {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 6000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="flex h-full flex-col items-center justify-center px-6">
      <div className="relative mb-8 flex size-24 items-center justify-center">
        <div className="absolute inset-0 animate-ping rounded-full bg-indigo-500/20" />
        <div className="absolute inset-2 animate-pulse rounded-full bg-gradient-to-br from-indigo-500/40 to-fuchsia-500/40 blur-md" />
        <Loader2 className="relative size-10 animate-spin text-indigo-300" />
      </div>
      <h2 className="text-lg font-medium">Building your website…</h2>
      <p className="mt-1 text-sm text-zinc-500">This usually takes 30–90 seconds.</p>
      <ul className="mt-8 w-full max-w-xs space-y-3">
        {STEPS.map((s, i) => (
          <li
            key={s}
            className={`flex items-center gap-3 text-sm transition ${
              i < step ? 'text-zinc-400' : i === step ? 'text-white' : 'text-zinc-700'
            }`}
          >
            <span
              className={`flex size-5 items-center justify-center rounded-full border ${
                i < step ? 'border-emerald-500 bg-emerald-500/20' : i === step ? 'border-indigo-400' : 'border-zinc-700'
              }`}
            >
              {i < step ? (
                <Check className="size-3 text-emerald-400" />
              ) : i === step ? (
                <Loader2 className="size-3 animate-spin text-indigo-300" />
              ) : null}
            </span>
            {s}
          </li>
        ))}
      </ul>
    </div>
  );
}
