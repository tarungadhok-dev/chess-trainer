# Deploying the Chess Trainer to Vercel

The project is already a git repository with an initial commit, and it's set up
for a **secure** deploy: your Gemini API key stays server-side in a Vercel
environment variable and is served through `api/gemini.js`. The browser never
sees the key.

> ⚠️ Your key is **not** in this repo (it lives in the git-ignored `.env` /
> `config.local.js`). You'll paste it into Vercel as an environment variable in
> Step 3 below. Copy it from your `.env` file.

---

## Step 1 — Put the code on GitHub

1. Go to <https://github.com/new> and create a **new empty repository** named
   e.g. `chess-trainer`. Do **not** add a README, .gitignore, or license
   (the repo already has them).
2. Back in this folder, connect the remote and push (replace `YOUR-USERNAME`):

   ```bash
   git remote add origin https://github.com/YOUR-USERNAME/chess-trainer.git
   git push -u origin main
   ```

   If git asks you to sign in, complete the GitHub login in the browser/popup.

## Step 2 — Import the project on Vercel

1. Open your Vercel dashboard: <https://vercel.com/tarungadhok-4287s-projects>
2. Click **Add New… → Project**.
3. Under **Import Git Repository**, find `chess-trainer` and click **Import**.
   (If GitHub isn't connected yet, click **Continue with GitHub** and authorize
   Vercel, then come back to this screen.)
4. On the configure screen:
   - **Framework Preset:** `Other` (it's a plain static site — leave it as
     detected, which should be "Other").
   - **Root Directory:** `./` (default).
   - **Build & Output Settings:** leave everything empty/default — there is no
     build step.

## Step 3 — Add your API key as an environment variable (important)

Still on the configure screen (or later under **Project → Settings →
Environment Variables**):

1. Add a variable:
   - **Name:** `GEMINI_API_KEY`
   - **Value:** *(paste the key from your local `.env` file)*
   - **Environments:** tick **Production**, **Preview**, and **Development**.
2. Save.

This is the key the serverless proxy (`api/gemini.js`) uses. Because it's an
environment variable, it is never sent to visitors' browsers.

## Step 4 — Deploy

1. Click **Deploy**. Wait ~30–60 seconds.
2. Open the resulting `https://chess-trainer-….vercel.app` URL.
3. Test the AI coach: finish a Final Game and check the **AI Coach** report
   section, or click **🧠 Ask Coach** in any drill. (If you added the env var
   *after* the first deploy, trigger a redeploy from **Deployments → ⋯ →
   Redeploy** so the function picks up the key.)

---

## How the security works

| | Local dev (`perl serve.pl`) | Deployed (Vercel) |
|---|---|---|
| Where the key lives | `config.local.js` (git-ignored) | `GEMINI_API_KEY` env var (server only) |
| How the browser calls Gemini | direct call with the local key | POST to `/api/gemini` proxy |
| Is the key in the page source? | only on your machine | **no** |

`gemini.js` automatically tries the `/api/gemini` proxy first and falls back to
the direct call locally, so the same code works in both places.

## Updating the live site later

Just commit and push — Vercel redeploys automatically:

```bash
git add -A
git commit -m "your change"
git push
```
