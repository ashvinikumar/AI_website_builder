import { chat } from './ai.js';

const ENHANCE_SYSTEM = `You are a prompt enhancement specialist for an AI website builder.
Take the user's short website request and turn it into a detailed, specific website brief.
Describe: purpose & target audience, the sections to include (in order), the visual style
(color palette, typography, mood), key content/copy ideas, layout and interactive elements
(animations, hover effects, mobile menu, etc.).
Keep it under 180 words. Return ONLY the enhanced prompt as plain text – no headings, no markdown, no preamble.`;

const REVISION_ENHANCE_SYSTEM = `You are a prompt enhancement specialist for an AI website builder.
The user wants to change an existing website. Rewrite their change request into a precise,
unambiguous instruction for a developer: what to change, where on the page, and how it should look/behave.
Keep it under 100 words. Return ONLY the enhanced instruction as plain text – no markdown, no preamble.`;

const CODE_RULES = `Rules you MUST follow:
- Return ONE complete, valid HTML document starting with <!DOCTYPE html> and ending with </html>.
- Use Tailwind CSS via <script src="https://cdn.tailwindcss.com"></script> for ALL styling (a small <style> block is allowed for custom keyframes).
- Put all JavaScript inline in <script> tags at the end of <body>. No external JS frameworks.
- Fully responsive (mobile-first) with a working mobile navigation menu.
- Modern, polished, professional design: good spacing, visual hierarchy, consistent color palette, Google Fonts, subtle animations and hover states.
- Use realistic, meaningful content (no lorem ipsum).
- For images use https://images.unsplash.com/photo-... URLs that are likely to exist, or https://placehold.co/600x400 as a fallback. Use inline SVG for icons.
- Every anchor link that points to a section must work (use matching ids).
- Output ONLY the raw HTML code. No explanations, no markdown code fences.`;

const GENERATE_SYSTEM = `You are an expert frontend developer and UI/UX designer.
Build a complete, production-ready, single-page website from the user's brief.
${CODE_RULES}`;

const REVISE_SYSTEM = `You are an expert frontend developer and UI/UX designer.
You will receive the full HTML code of an existing website and a change request.
Apply the requested changes while preserving everything else (design, content and functionality) that wasn't asked to change.
Return the FULL updated HTML document, not a diff.
${CODE_RULES}`;

export function extractHtml(text) {
  let code = (text || '').trim();
  const fenced = code.match(/```(?:html)?\s*([\s\S]*?)```/i);
  if (fenced) code = fenced[1].trim();
  else code = code.replace(/^```(?:html)?/i, '').trim(); // unterminated fence

  const start = code.search(/<!DOCTYPE html>|<html/i);
  if (start > 0) code = code.slice(start);
  const end = code.toLowerCase().lastIndexOf('</html>');
  if (end !== -1) code = code.slice(0, end + '</html>'.length);

  if (!/<(html|body|div|section|main)[\s>]/i.test(code)) {
    throw new Error('The AI did not return valid HTML. Please try again.');
  }
  return code.trim();
}

export async function enhancePrompt(prompt) {
  return chat(
    [
      { role: 'system', content: ENHANCE_SYSTEM },
      { role: 'user', content: prompt },
    ],
    { temperature: 0.7, maxTokens: 8000 }
  );
}

export async function enhanceRevision(request) {
  return chat(
    [
      { role: 'system', content: REVISION_ENHANCE_SYSTEM },
      { role: 'user', content: request },
    ],
    { temperature: 0.5, maxTokens: 8000 }
  );
}

export async function generateWebsite(brief) {
  const raw = await chat(
    [
      { role: 'system', content: GENERATE_SYSTEM },
      { role: 'user', content: brief },
    ],
    { temperature: 0.7, maxTokens: 48000 }
  );
  return extractHtml(raw);
}

export async function reviseWebsite(currentCode, instruction) {
  const raw = await chat(
    [
      { role: 'system', content: REVISE_SYSTEM },
      {
        role: 'user',
        content: `Here is the current website code:\n\n${currentCode}\n\nChange request: ${instruction}`,
      },
    ],
    { temperature: 0.5, maxTokens: 48000 }
  );
  return extractHtml(raw);
}
