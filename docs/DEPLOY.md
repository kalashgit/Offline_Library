# Deploying the app (€0)

The app is a static folder: no build step. Anything that serves this repository's
files over **HTTPS** works (service workers and the file picker need HTTPS).

## Current blocker

`kalashgit/Offline_Library` is a **private** repository. GitHub Pages for private
repositories needs a paid plan (Pro/Team). Pick one:

| Option | Cost | Notes |
|---|---|---|
| A. Make the repo public, enable Pages | €0 | Repo contains only code, docs, catalog metadata, an original sample book and permissively licensed engine files. No copyrighted book files, no personal data. Remember: a Pages site is public anyway. |
| B. GitHub Pro + Pages from private repo | ~€4/month | Breaks the €0 target. |
| C. Cloudflare Pages / Netlify (free tier) connected to the private repo | €0 | Framework preset "None", build command empty, output directory `/`. |

### Option A steps
1. Merge the working branch into `main` (via the pull request).
2. Settings → General → Danger zone → Change visibility → Public.
3. Settings → Pages → Source: *Deploy from a branch* → `main` / `/ (root)` → Save.
4. Open `https://kalashgit.github.io/Offline_Library/` (all paths are relative, so the sub-path works).

## After deploying
- Bump `SHELL_VERSION` in `sw.js` whenever shell files change, so phones pick up the update.
- Run `python3 tools/validate_library.py` before adding a book package (CI does this on every push).
