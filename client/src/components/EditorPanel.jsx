import { useState } from 'react';
import { X } from 'lucide-react';
import { rgbToHex } from '../utils/editor.js';

export default function EditorPanel({ element, onApply, onClose }) {
  const [values, setValues] = useState({
    text: element.text ?? '',
    className: element.className || '',
    padding: element.styles.padding,
    margin: element.styles.margin,
    fontSize: element.styles.fontSize,
    color: rgbToHex(element.styles.color),
    backgroundColor: element.styles.backgroundColor,
  });

  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));

  const handleApply = () => {
    const s = element.styles;
    const styles = {};
    ['padding', 'margin', 'fontSize', 'backgroundColor'].forEach((k) => {
      if (values[k] !== s[k]) styles[k] = values[k];
    });
    if (values.color !== rgbToHex(s.color)) styles.color = values.color;

    onApply({
      id: element.id,
      text: element.text != null ? values.text : null,
      className: values.className !== element.className ? values.className : null,
      styles,
    });
  };

  const label = 'mb-1 block text-xs font-medium text-zinc-400';
  const input =
    'w-full rounded-lg border border-white/10 bg-zinc-900 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none';
  const isTransparent = /rgba\(0, 0, 0, 0\)|transparent/.test(values.backgroundColor);

  return (
    <div className="absolute top-3 right-3 z-10 max-h-[calc(100%-1.5rem)] w-80 overflow-y-auto rounded-xl border border-white/10 bg-zinc-950/95 p-4 shadow-2xl backdrop-blur">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold">Edit element</h3>
          <span className="rounded bg-indigo-500/15 px-1.5 py-0.5 font-mono text-xs text-indigo-300">
            &lt;{element.tagName}&gt;
          </span>
        </div>
        <button onClick={onClose} className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white">
          <X className="size-4" />
        </button>
      </div>

      <div className="space-y-3">
        {element.text != null && (
          <div>
            <label className={label}>Text content <span className="font-normal text-zinc-600">(new line = line break)</span></label>
            <textarea rows={3} value={values.text} onChange={set('text')} className={`${input} resize-y`} />
          </div>
        )}
        <div>
          <label className={label}>Tailwind classes</label>
          <textarea rows={3} value={values.className} onChange={set('className')} className={`${input} resize-y font-mono text-xs`} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={label}>Padding</label>
            <input value={values.padding} onChange={set('padding')} className={input} />
          </div>
          <div>
            <label className={label}>Margin</label>
            <input value={values.margin} onChange={set('margin')} className={input} />
          </div>
        </div>
        <div>
          <label className={label}>Font size</label>
          <input value={values.fontSize} onChange={set('fontSize')} className={input} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={label}>Text color</label>
            <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-zinc-900 px-2 py-1.5">
              <input type="color" value={values.color} onChange={set('color')} className="size-6 cursor-pointer bg-transparent" />
              <span className="font-mono text-xs text-zinc-300">{values.color}</span>
            </div>
          </div>
          <div>
            <label className={label}>Background</label>
            <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-zinc-900 px-2 py-1.5">
              <input
                type="color"
                value={isTransparent ? '#ffffff' : rgbToHex(values.backgroundColor)}
                onChange={set('backgroundColor')}
                className="size-6 cursor-pointer bg-transparent"
              />
              <span className="truncate font-mono text-xs text-zinc-300">
                {isTransparent ? 'none' : rgbToHex(values.backgroundColor)}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-5 flex gap-2">
        <button
          onClick={handleApply}
          className="flex-1 rounded-lg bg-gradient-to-r from-indigo-500 to-fuchsia-500 py-2 text-sm font-medium hover:opacity-90"
        >
          Apply changes
        </button>
        <button onClick={onClose} className="rounded-lg border border-white/10 px-4 py-2 text-sm hover:bg-white/5">
          Close
        </button>
      </div>
      <p className="mt-3 text-[11px] leading-relaxed text-zinc-500">
        Changes apply instantly in the preview. Click <b>Save</b> in the toolbar to keep them.
      </p>
    </div>
  );
}
