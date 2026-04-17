# CEO Finder

AI-powered tool that finds the CEO behind any business email address. Paste up to 400 emails and get a CEO report instantly.

**Stack**: Next.js · OpenRouter (Perplexity Sonar) · Vercel

---

## Deploy in 5 steps

### 1. Upload to Google Cloud Shell

Open [shell.cloud.google.com](https://shell.cloud.google.com), then run:

```bash
# Upload the zip or clone — see step 2 first
```

### 2. Push to GitHub

```bash
cd ceo-finder

git init
git add .
git commit -m "init: CEO Finder"

# Create a new repo on github.com, then:
git remote add origin https://github.com/YOUR_USERNAME/ceo-finder.git
git branch -M main
git push -u origin main
```

### 3. Deploy to Vercel

1. Go to [vercel.com](https://vercel.com) → **New Project**
2. Import your `ceo-finder` GitHub repo
3. Framework: **Next.js** (auto-detected)
4. Click **Deploy**

### 4. Add your OpenRouter API key in Vercel

In your Vercel project → **Settings → Environment Variables**, add:

| Key | Value |
|-----|-------|
| `OPENROUTER_API_KEY` | `sk-or-v1-xxxxxxxxxxxx` |
| `NEXT_PUBLIC_SITE_URL` | `https://your-app.vercel.app` |

Then **Redeploy** from the Vercel dashboard.

### 5. Share the link

Give your brother the Vercel URL — done!

---

## Local development

```bash
npm install
# Edit .env.local with your real API key
npm run dev
# Open http://localhost:3000
```

## Get an OpenRouter API key

1. Go to [openrouter.ai](https://openrouter.ai)
2. Sign up → **Keys** → **Create key**
3. The model used is `perplexity/sonar` — it has live web search built in

---

## How it works

1. User pastes email addresses (one per line)
2. The app extracts the domain from each email (e.g. `playvs.com`)
3. For every domain, it calls OpenRouter with Perplexity Sonar (which searches the web live)
4. Results come back with company name, CEO name, title, and confidence
5. User can export everything as CSV
