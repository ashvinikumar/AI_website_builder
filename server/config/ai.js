// Thin wrapper around the OpenRouter chat-completions API (OpenAI compatible).
const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const DEFAULT_MODEL = 'z-ai/glm-5.3:free,deepseek/deepseek-v4-flash';

const getModels = () =>
  (process.env.OPENROUTER_MODEL || DEFAULT_MODEL)
    .split(',')
    .map((m) => m.trim())
    .filter(Boolean);

export async function chat(messages, { temperature = 0.7, maxTokens } = {}) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new Error('OPENROUTER_API_KEY is not configured on the server');

  const models = getModels();
  const body = {
    messages,
    temperature,
    // Keep "thinking" short – faster responses and lower token cost. Reasoning text is not returned.
    reasoning: { effort: process.env.AI_REASONING_EFFORT || 'low', exclude: true },
  };
  // OpenRouter supports a `models` array for automatic fallback between models.
  if (models.length > 1) body.models = models;
  else body.model = models[0];
  if (maxTokens) body.max_tokens = maxTokens;

  const res = await fetch(OPENROUTER_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': process.env.CLIENT_URL?.split(',')[0] || 'http://localhost:5173',
      'X-Title': 'AI Website Builder',
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(Number(process.env.AI_TIMEOUT_MS || 5 * 60 * 1000)),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) {
    const msg = data?.error?.message || `OpenRouter request failed (${res.status})`;
    throw new Error(msg);
  }

  let content = data.choices?.[0]?.message?.content || '';
  if (process.env.NODE_ENV !== 'production') {
    console.log(`[ai] model=${data.model} tokens=${data.usage?.total_tokens ?? '?'} cost=$${data.usage?.cost ?? '?'}`);
  }
  // Strip reasoning blocks some models emit.
  content = content.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  if (!content) throw new Error('The AI model returned an empty response. Please try again.');
  return content;
}
