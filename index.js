require("dotenv").config();
const cron = require("node-cron");
const Anthropic = require("@anthropic-ai/sdk");

// ─── Config ───────────────────────────────────────────────────────────────────
const TELEGRAM_TOKEN = process.env.TELEGRAM_TOKEN;
const CHAT_ID        = process.env.CHAT_ID;
const CRON_TIME      = process.env.CRON_TIME || "0 8 * * *"; // 8:00 AM daily
const TELEGRAM_API   = `https://api.telegram.org/bot${TELEGRAM_TOKEN}`;

// ─── Send Telegram message ────────────────────────────────────────────────────
async function sendTelegram(text) {
  const fetch = (await import("node-fetch")).default;

  // Telegram has a 4096 char limit — split if needed
  const chunks = [];
  for (let i = 0; i < text.length; i += 4000) {
    chunks.push(text.slice(i, i + 4000));
  }

  for (const chunk of chunks) {
    const res = await fetch(`${TELEGRAM_API}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: CHAT_ID,
        text: chunk,
        parse_mode: "MarkdownV2",
      }),
    });
    const data = await res.json();
    if (!data.ok) throw new Error(`Telegram error: ${data.description}`);
    console.log(`[${new Date().toISOString()}] ✓ Message sent — ID: ${data.result.message_id}`);
  }
}

// ─── Build debrief via Claude + web search ────────────────────────────────────
async function buildDebrief() {
  const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long", year: "numeric", month: "long", day: "numeric",
  });

  console.log(`[${new Date().toISOString()}] Fetching news for ${today}...`);

  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-5",
    max_tokens: 2048,
    tools: [{ type: "web_search_20250305", name: "web_search" }],
    system: `You are a daily news digest assistant. You MUST search the web multiple times to find the LATEST news from TODAY only — never use old or cached knowledge.

Search specifically for:
- techcrunch.com for tech news published TODAY
- news.ycombinator.com for top Hacker News stories TODAY
- Recent soccer/football news from the last 24 hours

Return ONLY the formatted Telegram message below — no preamble, no explanation.
Use Telegram Markdown (*bold*, _italic_).
Each bullet point should be 2-3 sentences with real detail — not just a headline.
ALWAYS include a clickable link at the end of each bullet using Telegram's format: [Read more](https://url.com)
Only use real URLs from your search results.

🗞 *Daily Debrief — [date]*

💻 *Tech News* (from TechCrunch, published today)
• *[Story title]* — [2-3 sentences] [Read more](url)
• *[Story title]* — [2-3 sentences] [Read more](url)
• *[Story title]* — [2-3 sentences] [Read more](url)

🔥 *Hacker News* (top stories today)
• *[Story title]* — [2-3 sentences] [Read more](url)
• *[Story title]* — [2-3 sentences] [Read more](url)
• *[Story title]* — [2-3 sentences] [Read more](url)

⚽ *Soccer — Last 24 hours*
• 🇨🇴 *Colombia:* [2-3 sentences] [Read more](url)
• 🇦🇷 *Argentina:* [2-3 sentences] [Read more](url)
• 🌟 *Colombians abroad:* [2-3 sentences on Luis Díaz, Daniel Muñoz, Jhon Durán, Richard Ríos] [Read more](url)
• 🏆 *Leagues:* [2-3 sentences on EPL, La Liga, Champions League, Copa Libertadores] [Read more](url)

Total message can be up to 3800 characters — use the space for real detail and always include real URLs.`,
    messages: [{
      role: "user",
      content: `Today is ${today}. 

Search the web multiple times to find news published TODAY (${today}) only. Do not use old knowledge.

Search for:
1. "TechCrunch today ${today}" — find 3 stories published today
2. "Hacker News top stories today" — find 3 trending stories
3. "Colombia football news today" — national team, results, lineup
4. "Argentina football news today" — national team or major clubs
5. "Luis Diaz Daniel Munoz Jhon Duran Colombia players news today" — specific player updates
6. "Premier League La Liga Champions League results today" — scores and highlights

Compile everything into the daily debrief format with 2-3 sentences of detail per bullet.`,
    }],
  });

  const textBlocks = response.content.filter((b) => b.type === "text");
  if (!textBlocks.length) throw new Error("No text in Claude response");
  return textBlocks.map((b) => b.text).join("\n").trim();
}

// ─── Main job ─────────────────────────────────────────────────────────────────
async function runDebrief() {
  try {
    const message = await buildDebrief();
    console.log("\n─── Preview ───────────────────────────────────\n");
    console.log(message);
    console.log("\n───────────────────────────────────────────────\n");
    await sendTelegram(message);
    console.log(`[${new Date().toISOString()}] ✅ Debrief delivered to Telegram!`);
  } catch (err) {
    console.error(`[${new Date().toISOString()}] ✗ Error:`, err.message);
    // Send error alert to yourself
    try {
      await sendTelegram(`⚠️ *Daily Debrief failed*\n\`${err.message}\``);
    } catch (_) {}
  }
}

// ─── CLI: --now flag runs immediately ─────────────────────────────────────────
if (process.argv.includes("--now")) {
  console.log("Running debrief now (--now flag)...");
  runDebrief();
} else {
  console.log(`[${new Date().toISOString()}] 🤖 Daily Debrief bot started`);
  console.log(`📅 Schedule: "${CRON_TIME}" (default = 8:00 AM daily)`);
  console.log(`📬 Sending to Chat ID: ${CHAT_ID}`);
  console.log(`💡 Tip: run with --now to send immediately\n`);

  cron.schedule(CRON_TIME, () => {
    console.log(`[${new Date().toISOString()}] ⏰ Cron triggered — running debrief...`);
    runDebrief();
  });
}