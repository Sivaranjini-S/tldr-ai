# tldr.ai

A calm, minimal, Apple-style personal learning vault that turns articles, YouTube videos, Shorts, Reels, and X posts into plain-English bullets, everyday analogies, and auto-generated flip-cards.

Built as a **100% free-tier V1**:
- **AI Breakdown:** Gemini API free tier (`gemini-3.8-flash`)
- **Storage:** Browser `localStorage` (zero database, zero login) + Export/Import JSON backup
- **Hosting:** GitHub + Vercel free tier (keep your `GEMINI_API_KEY` private!)

## Run locally (Port 3001)

1. Get a free Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey).
2. Copy `.env.example` to `.env.local` and paste your key:
   ```bash
   cp .env.example .env.local
   ```
3. Start the dev server:
   ```bash
   npm run dev
   ```
4. Open **http://localhost:3001**

> Runs on port `3001` so it never clashes with other local apps on port `3000`.

## Publish on GitHub + Vercel (\$0)

1. Create a new empty repository on your personal GitHub (e.g., `tldr-ai`).
2. Push this folder:
   ```bash
   git add .
   git commit -m "Initial tldr.ai V1"
   git remote add origin https://github.com/<your-username>/tldr-ai.git
   git branch -M main
   git push -u origin main
   ```
3. Import that repo into [Vercel](https://vercel.com) (free tier), add `GEMINI_API_KEY` under **Project Settings → Environment Variables**, and deploy.
