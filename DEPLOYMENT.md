# Deployment — Tech Stack Detector

## Deploy to Railway (Recommended)

1. Push code to GitHub
2. https://railway.app → New Project → Deploy from GitHub repo
3. Environment variables:
   - `PORT=3000` (no AI keys needed — this is rule-based)
4. Auto-deploys. Get `.railway.app` URL.

## Local Development
```bash
npm install
npm start
```

## Why Railway?
Express server needed to fetch external URLs server-side (avoids CORS) and parse HTML with Cheerio. No AI/API keys required — detection is purely rule-based.
