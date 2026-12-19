# Prompt for Claude in Chrome: capture the Higgsfield + extension integration details

Type: workflow (one-off)
Run it in Claude for Chrome, logged in to higgsfield.ai, with the Halal Fans extension installed.

---

You are helping me wire my Higgsfield account and my Chrome extension into my Prompt Vault app. Collect facts only. Change nothing, generate nothing, and do not spend credits.

1. Open https://higgsfield.ai, go to my generations or history, and open DevTools → Network.
2. Refresh the page. Find the request that lists my generations (path contains `jobs` or `generations`). Report:
   - the full request URL and query parameters (page size, cursor name)
   - the request headers by name only, such as `Authorization` and `hf-workspace-id`. Don't copy any token values; just say whether each header is present.
   - the JSON of ONE job object with every field. Replace any token or signature in it with `REDACTED`.
3. Report how one generation of 4 images is represented. Is it 4 jobs that share a seed and prompt, or 1 job with 4 results? Name the fields that link them.
4. Open the extension's side panel. When I save an Instagram post to the vault, which URL does it call, and with what payload shape (field names)?
5. Check whether a Higgsfield developer API key page exists (Settings → API or the developer portal). Give its URL and the key format (prefix and length only).

Return all of this as a single Markdown report with one heading per item. Never include secret values.
