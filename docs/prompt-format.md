# Prompt Vault — Prompt Format (v1)

Type: knowledge / rule
Used by: `lib/vault-ai.js` (rewriter), `scripts/vault/rebuild.mjs` (batch), `api/vault.js` (live sync)
Source: structural study of the Muzeboard prompt library (1,185 prompts, Dec 2026). The structure was studied; no prompts were copied.

## Findings from the study

| Signal | Value |
|---|---|
| Categories | lifestyle 373, podcast 324, fashion 294, fitness 68, beauty 47, portrait 41, creative 38 |
| Tags | Female, Male, Lifestyle/Influencer Style, Editorial Shoot, Streetstyle, Ad campaign, Headshot, In studio photoshoot, UGC, Surreal |
| Length | median 163 words (p10 79, p90 319) |
| Most common openers | "Ultra-realistic talking-head podcast…", "Ultra-realistic high-fashion editorial…", "Create a photorealistic…", "Ultra-realistic mirror selfie…" |
| Labeled sections (long prompts) | Lighting, Mood, Hair, Outfit, Makeup, Accessories, Camera, Lens, Expression, Setting, Pose, Skin, Environment, Background |
| Motion prompts | 8% of entries; separate field; "9:16 vertical, N seconds." + STRUCTURE + timed SHOTS |

## The format

One flowing paragraph in plain English, present tense, concrete nouns, no keyword lists or weights.
Write in this order and skip a slot only when the image has nothing for it:

1. **Opener (style + shot type):** `Ultra-realistic [genre] [shot type] of …`
   Genres: talking-head podcast · high-fashion editorial · lifestyle · streetstyle · mirror selfie · ad campaign · studio photoshoot · headshot · UGC.
2. **Subject:** age range, ethnicity or complexion, build, face, skin texture ("real skin texture").
3. **Pose and action:** what the body and hands are doing, plus expression and gaze ("looks straight into the lens").
4. **Camera:** angle, height, crop, framing, aspect ratio. Name a lens or device when it matters ("85mm", "iPhone flash").
5. **Outfit:** garment, fabric, cut and color, then shoes and accessories.
6. **Hair and makeup:** length, color, styling; eyes, lips, nails.
7. **Setting:** location, props, background detail, time of day.
8. **Light and mood:** light source, direction and quality; atmosphere; depth of field.

Rules:
- Keep it to 120–220 words. When it runs longer than 220, switch to labeled sections (`Outfit:`, `Hair and makeup:`, `Setting:`, `Lighting:`) on new lines.
- Describe only what is visible. Don't invent brands, text or people.
- Use no names and no real-person likeness claims; refer to "the woman" or "the man", or to "the exact person from the uploaded reference" when a reference image was used.
- Leave out model jargon (`--ar`, `8k`, `masterpiece`, weights).

## Record shape (one vault entry)

```json
{
  "id": "job uuid",
  "title": "Olive Wrap Blouse on the Office Desk",
  "prompt": "Ultra-realistic talking-head podcast portrait of …",
  "originalPrompt": "the prompt Higgsfield received",
  "category": "podcast | lifestyle | fashion | fitness | beauty | portrait | creative",
  "tags": ["Female", "Lifestyle/Influencer Style"],
  "imageUrl": "best of the 4",
  "alternates": ["the other 3 urls"],
  "pick": { "index": 2, "reason": "sharpest face, clean hands" },
  "model": "Higgsfield Soul 2.0", "seed": 123, "aspectRatio": "3:4", "moodboard": "…",
  "createdAtRaw": "ISO date",
  "formatVersion": 1
}
```

## Picking the best of 4

Score, in this order: anatomy (hands, eyes, teeth), face sharpness and identity, match to the prompt, composition and crop, then lighting and color. When images tie, pick the one with the cleanest hands.
