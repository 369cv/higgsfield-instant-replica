---
name: vault-curate
description: Curate new Higgsfield Soul generations into the Prompt Vault. Groups each generation's 4 images, picks the best one, rewrites the prompt in the house format (docs/prompt-format.md), and writes it to public/data/vault-curated.json. Use it for "curate the vault", "process new generations", or on a schedule.
---

# vault-curate

Type: skill (also runs as a scheduled task)
Inputs: new Soul jobs on the connected Higgsfield account
Output: entries appended to `public/data/vault-curated.json`, then a commit and push (Vercel redeploys)
Rules: `docs/prompt-format.md` (format and pick criteria)

Claude does the vision work itself: no Gemini key and no external model.

## Steps

1. **Load the state.** Read `public/data/vault-curated.json`. Collect every id in `groupIds` into a `done` set.
2. **Fetch new generations.** Call the Higgsfield MCP `show_generations` tool (or `GET /api/vault?raw=1` when the MCP isn't available). Keep completed `text2image_soul*` jobs whose id isn't in `done`.
3. **Group them.** A generation is the set of jobs that share the same `seed` and the same exact prompt, usually 4 jobs. Process at most 25 generations per run.
4. **For each generation:**
   a. Download the 4 `min_result_url` images to the scratchpad with `curl`, then open each one with the Read tool.
   b. Pick the best one using the order in `docs/prompt-format.md`: anatomy, face sharpness, prompt match, composition, then light.
   c. Write the new prompt in the house format: 120–220 words, opening with "Ultra-realistic [genre] [shot type] of…", in the slot order the spec gives, describing only what is visible in the picked image.
   d. Write a 4–8 word title in Title Case: the key garment plus the action or place.
   e. Choose a category from: podcast, lifestyle, fashion, fitness, beauty, portrait, creative. Choose tags from the list in the spec.
   f. Append a record that matches "Record shape" in the spec, with `formatVersion: 1`.
5. **Validate.** The JSON must parse, every prompt must be at least 100 words, and no id may be duplicated.
6. **Ship.** Commit with `vault: curate N generations`, push the working branch, and report the count and titles.

## Rules
- Don't edit an entry that's already curated unless asked.
- Skip a generation that's still rendering. It gets picked up on the next run.
- Never delete anything on Higgsfield. The 3 images that aren't picked only go into `alternates`.
