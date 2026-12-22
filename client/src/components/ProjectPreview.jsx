import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { prepareDocument, serializeDocument, injectEditor, cleanDocument, isTextEditable, setElementText } from '../utils/editor.js';
import EditorPanel from './EditorPanel.jsx';
import GeneratingLoader from './GeneratingLoader.jsx';
import Spinner from './Spinner.jsx';

const deviceWidths = { desktop: '100%', tablet: '768px', mobile: '390px' };

const ProjectPreview = forwardRef(function ProjectPreview({ code, device = 'desktop', isGenerating, editMode, onEdit }, ref) {
  const iframeRef = useRef(null);
  const docRef = useRef(null);
  const [selected, setSelected] = useState(null);

  // Prepare an id-annotated copy of the code + the iframe html with the editor script injected.
  const srcDoc = useMemo(() => {
    if (!code) return '';
    const doc = prepareDocument(code);
    docRef.current = doc;
    return injectEditor(serializeDocument(doc));
  }, [code]);

  const post = useCallback((msg) => {
    iframeRef.current?.contentWindow?.postMessage({ source: 'ai-builder', ...msg }, '*');
  }, []);

  useEffect(() => setSelected(null), [code]);

  useEffect(() => {
    post({ type: 'SET_ENABLED', enabled: editMode });
    if (!editMode) setSelected(null);
  }, [editMode, post]);

  useEffect(() => {
    const onMessage = (e) => {
      if (e.source !== iframeRef.current?.contentWindow) return;
      const { source, type, payload } = e.data || {};
      if (source !== 'ai-editor') return;
      if (type === 'READY') post({ type: 'SET_ENABLED', enabled: editMode });
      if (type === 'ELEMENT_SELECTED' || type === 'ELEMENT_UPDATED') setSelected(payload);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [editMode, post]);

  const applyUpdate = (update) => {
    post({ type: 'UPDATE_ELEMENT', payload: update });
    const el = docRef.current?.querySelector(`[data-ai-id="${update.id}"]`);
    if (el) {
      if (update.text != null && isTextEditable(el)) setElementText(el, update.text);
      if (update.className != null) {
        if (update.className.trim()) el.setAttribute('class', update.className.trim());
        else el.removeAttribute('class');
      }
      if (update.styles) Object.entries(update.styles).forEach(([k, v]) => (el.style[k] = v));
    }
    onEdit?.();
  };

  const closePanel = () => {
    post({ type: 'CLEAR_SELECTION' });
    setSelected(null);
  };

  useImperativeHandle(ref, () => ({
    getCode: () => (docRef.current ? cleanDocument(docRef.current) : code),
  }));

  if (!code) {
    return isGenerating ? (
      <GeneratingLoader />
    ) : (
      <div className="flex h-full items-center justify-center text-sm text-zinc-500">No preview available</div>
    );
  }

  return (
    <div className="relative flex h-full w-full justify-center overflow-hidden">
      <div className="h-full transition-all duration-300" style={{ width: deviceWidths[device], maxWidth: '100%' }}>
        <iframe
          ref={iframeRef}
          title="Website preview"
          srcDoc={srcDoc}
          sandbox="allow-scripts allow-forms allow-popups allow-modals"
          className="h-full w-full rounded-lg border-0 bg-white"
        />
      </div>

      {isGenerating && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/60 backdrop-blur-sm">
          <Spinner className="size-8" />
          <p className="text-sm text-zinc-200">Applying your changes…</p>
        </div>
      )}

      {editMode && selected && !isGenerating && (
        <EditorPanel key={selected.id} element={selected} onApply={applyUpdate} onClose={closePanel} />
      )}
    </div>
  );
});

export default ProjectPreview;
