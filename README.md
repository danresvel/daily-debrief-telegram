# Daily Debrief — Telegram Bot

Sends a daily Telegram digest of TechCrunch, Hacker News, and soccer news
(Colombia, Argentina, major leagues) powered by Claude AI web search.

No paid services required — just a free Telegram bot + Anthropic API key.

---

## Quick start

```bash
# 1. Install dependencies
npm install

# 2. Add your Anthropic API key to .env
ANTHROPIC_API_KEY=sk-ant-...

# 3. Test immediately
node index.js --now

# 4. Run on schedule (8 AM daily by default)
node index.js
```

---

## Deploy free on Railway (recommended)

1. Push this folder to a GitHub repo (skip node_modules)
2. Go to https://railway.app → New Project → Deploy from GitHub
3. Add environment variables:
   - `TELEGRAM_TOKEN`
   - `CHAT_ID`
   - `ANTHROPIC_API_KEY`
   - `CRON_TIME` (e.g. `0 8 * * *`)
   - `TZ=America/Bogota` (or your timezone)
4. Set start command: `node index.js`

---

## Deploy free on Render

1. Push to GitHub
2. New → Background Worker
3. Build: `npm install` / Start: `node index.js`
4. Add same env vars above

---

## Cron schedule reference

| CRON_TIME        | When                    |
|------------------|-------------------------|
| `0 8 * * *`      | 8:00 AM every day       |
| `0 7 * * 1-5`    | 7:00 AM weekdays only   |
| `30 6 * * *`     | 6:30 AM every day       |
| `0 9 * * *`      | 9:00 AM every day       |

---

## Files

```
daily-debrief-telegram/
├── index.js      ← main bot script
├── .env          ← credentials (never commit this!)
├── package.json
└── README.md
```
