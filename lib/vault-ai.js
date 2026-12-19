// Prompt Vault AI: groups a generation's 4 images, picks the best one, rewrites the prompt
// in the house format (docs/prompt-format.md). Shared by api/vault.js and scripts/vault/rebuild.mjs.
//
// Model-agnostic: talks to any OpenAI-compatible chat endpoint with vision.
// Env: VAULT_AI_BASE_URL (default Gemini's OpenAI endpoint), VAULT_AI_KEY (or GEMINI_API_KEY), VAULT_AI_MODEL.

export const FORMAT_VERSION = 1;
const BASE = (process.env.VAULT_AI_BASE_URL || 'https://generativelanguage.googleapis.com/v1beta/openai').replace(/\/+$/, '');
const MODEL = process.env.VAULT_AI_MODEL || 'gemini-flash-latest';
const KEY = () => process.env.VAULT_AI_KEY || process.env.GEMINI_API_KEY || '';

export const CATEGORIES = ['podcast', 'lifestyle', 'fashion', 'fitness', 'beauty', 'portrait', 'creative'];
export const TAGS = ['Female', 'Male', 'Lifestyle/Influencer Style', 'Editorial Shoot', 'Streetstyle', 'Ad campaign', 'Headshot', 'In studio photoshoot', 'UGC', 'Surreal'];

const SYSTEM = `You curate an AI image prompt vault. You get up to 4 images from one generation and the prompt that made them.

Task 1 - pick the best image. Score in order: anatomy (hands, eyes, teeth), face sharpness, match to prompt, composition/crop, lighting/color. Tie-break: cleanest hands.

Task 2 - write a new prompt that reproduces the PICKED image, in this exact house format:
One flowing paragraph, plain English, present tense, 120-220 words, concrete nouns, no keyword lists, no weights, no "8k/masterpiece/--ar".
Order (skip a slot only if not visible):
1. Opener: "Ultra-realistic [genre] [shot type] of ..." where genre is one of: talking-head podcast, high-fashion editorial, lifestyle, streetstyle, mirror selfie, ad campaign, studio photoshoot, headshot, UGC.
2. Subject: age range, ethnicity/complexion, build, face, real skin texture.
3. Pose and action, expression, gaze.
4. Camera: angle, height, crop, framing, aspect ratio; lens or device if it matters.
5. Outfit: garment, fabric, cut, color; shoes; accessories.
6. Hair and makeup.
7. Setting: location, props, background, time of day.
8. Light and mood: source, direction, quality; atmosphere; depth of field.
Describe only what is visible. No names, no brands unless legible, no real-person claims. If the original prompt references an uploaded identity, say "the exact woman/man from the uploaded reference".

Return ONLY JSON:
{"pick": <0-based index>, "reason": "<8-15 words>", "title": "<4-8 word Title Case: key garment + action/place>", "prompt": "<the new prompt>", "category": one of ${JSON.stringify(CATEGORIES)}, "tags": subset of ${JSON.stringify(TAGS)}}`;

/** Group flat Soul items (one per image) into generations: same prompt + seed. */
export function groupGenerations(items) {
  const map = new Map();
  for (const it of items) {
    const k = `${it.seed}::${(it.originalPrompt || it.prompt || '').trim()}`;
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(it);
  }
  return [...map.values()].map((g) => g.sort((a, b) => String(a.id).localeCompare(String(b.id))));
}

async function toDataUrl(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`image ${r.status}`);
  const type = r.headers.get('content-type') || 'image/webp';
  const buf = Buffer.from(await r.arrayBuffer());
  return `data:${type};base64,${buf.toString('base64')}`;
}

function parseJson(text) {
  const m = String(text || '').match(/\{[\s\S]*\}/);
  if (!m) throw new Error('no json');
  return JSON.parse(m[0]);
}

/** One model call per generation → curated vault entry. Throws on failure (caller decides fallback). */
export async function curateGeneration(group, { apiKey } = {}) {
  const key = apiKey || KEY();
  if (!key) throw new Error('VAULT_AI_KEY not set');
  const imgs = group.slice(0, 4);
  const original = (imgs[0].originalPrompt || imgs[0].prompt || '').trim();
  const content = [{ type: 'text', text: `Original prompt:\n${original || '(none)'}\n\nImages in order (index 0..${imgs.length - 1}):` }];
  for (const it of imgs) content.push({ type: 'image_url', image_url: { url: await toDataUrl(it.imageUrl || it.fullImageUrl) } });

  let lastErr;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const r = await fetch(`${BASE}/chat/completions`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
        body: JSON.stringify({
          model: MODEL,
          temperature: 0.4,
          response_format: { type: 'json_object' },
          messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content }],
        }),
        signal: AbortSignal.timeout(Number(process.env.VAULT_AI_TIMEOUT_MS) || 180000),
      });
      if (r.status === 429 || r.status >= 500) throw Object.assign(new Error(`ai ${r.status}`), { retry: true });
      if (!r.ok) throw new Error(`ai ${r.status}: ${(await r.text()).slice(0, 200)}`);
      const out = parseJson((await r.json()).choices?.[0]?.message?.content);
      const pick = Number.isInteger(out.pick) && out.pick >= 0 && out.pick < imgs.length ? out.pick : 0;
      if (!out.prompt || out.prompt.split(/\s+/).length < 40) throw Object.assign(new Error('short prompt'), { retry: true });
      return buildEntry(imgs, pick, out, original);
    } catch (e) {
      lastErr = e;
      if (!e.retry) break;
      await new Promise((s) => setTimeout(s, 2000 * 2 ** attempt));
    }
  }
  throw lastErr;
}

export function buildEntry(imgs, pick, out, original) {
  const best = imgs[pick];
  return {
    ...best,
    title: out.title || '',
    prompt: out.prompt,
    originalPrompt: original,
    category: CATEGORIES.includes(out.category) ? out.category : 'lifestyle',
    tags: Array.isArray(out.tags) ? out.tags.filter((t) => TAGS.includes(t)) : [],
    alternates: imgs.filter((_, i) => i !== pick).map((i) => i.fullImageUrl || i.imageUrl),
    groupIds: imgs.map((i) => i.id),
    pick: { index: pick, reason: out.reason || '' },
    formatVersion: FORMAT_VERSION,
  };
}

/** Fallback when AI is unavailable: first image, original prompt, flagged as not yet curated. */
export function uncuratedEntry(group) {
  const imgs = group.slice(0, 4);
  return { ...buildEntry(imgs, 0, { prompt: imgs[0].prompt }, imgs[0].prompt), formatVersion: 0 };
}
