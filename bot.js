// ShayaEarn Bot - Telegram /start + VIP + Balance
// Env: BOT_TOKEN + WEBAPP_URL
const TelegramBot = require('node-telegram-bot-api');
const TOKEN = process.env.BOT_TOKEN;
const WEBAPP_URL = process.env.WEBAPP_URL || 'https://shayaearn-xxxx.onrender.com';
const API = WEBAPP_URL; // same Render URL for /api/

if (!TOKEN) {
  console.log('No BOT_TOKEN set - bot not starting');
  process.exit(0);
}

const bot = new TelegramBot(TOKEN, { polling: true });
console.log('ShayaEarn Bot polling...');

async function getCoins(tgId) {
  try {
    const r = await fetch(API + '/api/user/' + encodeURIComponent(String(tgId)));
    const j = await r.json();
    return j;
  } catch (e) { return null; }
}

bot.onText(/\/start(.*)/, async (msg, match) => {
  const chatId = msg.chat.id;
  const ref = (match[1] || '').trim().replace('ref_', '');
  const name = msg.from.first_name || 'Player';

  const text =
`👋 Hi ${name}, Welcome to *ShayaEarn Bot* 💰

Earn Coins by:
🧠 Quiz - +2 Coins per correct
🎬 Watch Ads - +5 Coins
🎡 Spin - up to 50 Coins
📅 Daily Check-in
👥 Invite - +50 Coins + 10% forever

👑 *VIP - 20 Levels - Just Like CashFreeWorld*
• TRY VIP 1 DAY - 20 Coins
• L2 Starter 100 Coins / R29
• L5 Silver 500 Coins / R99
• L10 Platinum+ 2600 Coins / R399
• L20 KING 18000 Coins / R1999
• Higher VIP = More Tasks / Day + Priority Withdraw

Min Withdraw: 20,000 Coins = R50 / $5
Capitec 1893275807 / TON / USDT

Tap below to open the app 👇`;

  await bot.sendMessage(chatId, text, {
    parse_mode: 'Markdown',
    reply_markup: {
      inline_keyboard: [
        [{ text: '🚀 OPEN SHAYAEARN APP', web_app: { url: WEBAPP_URL } }],
        [{ text: '👑 OPEN VIP', web_app: { url: WEBAPP_URL } }],
        [{ text: '👥 Join Network', url: 'https://t.me/ShayaEarnNetwork' }],
        [{ text: '📘 Facebook Group', url: 'https://facebook.com/groups/1656936929144786/' }],
        [{ text: '📘 Facebook Page', url: 'https://www.facebook.com/profile.php?id=61596793705571' }]
      ]
    }
  });
  if (ref) console.log('REF:', ref, 'for', msg.from.id);
});

bot.onText(/\/vip/, async (msg) => {
  const chatId = msg.chat.id;
  const u = await getCoins(msg.from.id);
  const coins = u ? u.coins : 0;
  const level = u ? (u.level || 1) : 1;
  await bot.sendMessage(chatId,
`👑 *ShayaEarn VIP*

Your Level: L${level}
Your Coins: ${coins}

• TRY VIP 1 DAY - 20 Coins
• L2 Starter - 100 Coins / R29
• L3 Bronze - 200 Coins / R49
• L5 Silver - 500 Coins / R99
• L7 Gold - 1000 Coins / R199
• L10 Platinum+ - 2600 Coins / R399
• L15 Emerald - 6500 Coins / R999
• L20 KING - 18000 Coins / R1999

Pay with Coins / Capitec / TON / USDT
Capitec: 1893275807
TON: UQDXI0fdp9uzSmWQoLf5CkhCqUfBj_clS25eHM5WOyxAxKHr
Tron: TKDFHbQujk9dRiRbAUm6UzmPAWSo5USNSQ

Open app > VIP tab to buy 👇`,
  {
    parse_mode: 'Markdown',
    reply_markup: { inline_keyboard: [[{ text: '👑 OPEN VIP', web_app: { url: WEBAPP_URL } }]] }
  });
});

bot.onText(/\/balance/, async (msg) => {
  const u = await getCoins(msg.from.id);
  if (!u) return bot.sendMessage(msg.chat.id, 'Could not load balance. Open app.');
  await bot.sendMessage(msg.chat.id,
`💰 *Your Balance*
Coins: ${u.coins}
Cash: R${(u.balance || 0).toFixed(2)}
Level: L${u.level || 1}
Region: ${u.region || 'SA'}
Min Withdraw: 20,000 Coins = R50 / $5`,
  { parse_mode: 'Markdown' });
});

bot.onText(/\/help/, (msg) => {
  bot.sendMessage(msg.chat.id,
`/start - Open ShayaEarn
/vip - VIP Levels & Prices
/balance - Check Coins
/tasks - Open Tasks
/withdraw - How to withdraw`);
});

bot.onText(/\/tasks/, (msg) => {
  bot.sendMessage(msg.chat.id, '📋 Tasks: Watch Ads, Quiz, Spin, Check-in + Social Tasks (Telegram, Facebook Page, Facebook Group). Open app > Tasks tab.', {
    reply_markup: { inline_keyboard: [[{ text: '📋 OPEN TASKS', web_app: { url: WEBAPP_URL } }]] }
  });
});

bot.onText(/\/withdraw/, (msg) => {
  bot.sendMessage(msg.chat.id, '👛 Withdraw: Min 20,000 Coins = R50 / $5. Go to Wallet tab, pick Capitec / TON / USDT, enter wallet, Request Withdrawal. Admin approves.');
});

bot.on('polling_error', (e) => console.log('Polling error:', e.message));
