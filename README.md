# Learno

A trivia bank for quiz nights. Download rounds once, host them anywhere, even offline.
Oxblood × Warm Sand. No build step, no dependencies, API keys only on the server.

## Deploy (about 5 minutes)

1. Push this folder to a Git repo and import it in Vercel. Framework preset: **Other**. Vercel reads `vercel.json`.
2. In **Project → Settings → Environment Variables** add:

   | Name | Required | Notes |
   |---|---|---|
   | `QUIZBASE_API_KEY` | yes | Your QuizBase key |
   | `GROQ_API_KEY` | yes | Your Groq key |
   | `STUDIO_PASSCODE` | recommended | Gates AI Studio. Enter it once in Settings on each device |
   | `GROQ_MODEL` | no | Defaults to `llama-3.3-70b-versatile` |

3. Redeploy. Then in the **Groq console set a monthly spend limit**. That is your hard cap; the in-code limiter is best effort.
4. **If a real key ever sat in `js/dev-keys.js` on a live deploy, rotate it now.** Anything in a served file is public.

Local: `npm i -g vercel`, `vercel env pull .env.local`, `vercel dev`.

## Layout

```
public/   everything the browser can see (no secrets can live here)
api/      Vercel functions: categories, questions, generate  (_lib = shared guard + upstream)
tests/    node:test, zero dependencies   →  npm test
scripts/  stamp.mjs (cache version, runs on deploy), contrast.mjs (WCAG check)  →  npm run contrast
```

## Smoke test after deploy

- Home lists categories (proves `QUIZBASE_API_KEY`).
- Download an Easy sheet, open Host, lift a lid, mark an answer, reload: score persists.
- Stage mode: Space, arrows, R/W work.
- AI Studio: generate with the passcode (proves `GROQ_API_KEY`); without it you see the unlock prompt.
- View source and Network tab: no key anywhere.
- Install it (Add to Home Screen), go offline, open a saved round.

## Notes

- Existing libraries carry over: same IndexedDB name and stores, same export format.
- Every question keeps its source and licence in the host view.
- Fonts (Fraunces, Instrument Sans) load from Google Fonts and are cached by the service worker. To self-host, drop `.woff2` files in `public/fonts`, add `@font-face`, and remove the Google links and the two hosts from the CSP in `vercel.json`.
