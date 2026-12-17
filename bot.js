// ShayaEarn Bot - /start + VIP + Balance + Network Posts
// Env: BOT_TOKEN, WEBAPP_URL, NETWORK_CHAT_ID, ADMIN_ID
const TelegramBot = require('node-telegram-bot-api');
const TOKEN = process.env.BOT_TOKEN;
const WEBAPP_URL = process.env.WEBAPP_URL || 'https://shayaearn-xxxx.onrender.com';
const API = WEBAPP_URL;
const NETWORK = process.env.NETWORK_CHAT_ID || '@ShayaEarnNetwork';
const ADMIN_ID = process.env.ADMIN_ID || '';

if (!TOKEN) { console.log('No BOT_TOKEN - bot not starting'); process.exit(0); }
const bot = new TelegramBot(TOKEN, { polling: true });
console.log('ShayaEarn Bot polling... Network:', NETWORK);

async function postToNetwork(text) {
  try { await bot.sendMessage(NETWORK, text, { parse_mode: 'Markdown', disable_web_page_preview: true }); }
  catch (e) { console.log('Network post failed:', e.message); }
}
async function getCoins(tgId) {
  try { const r = await fetch(API + '/api/user/' + encodeURIComponent(String(tgId))); return await r.json(); }
  catch (e) { return null; }
}
function isAdmin(msg) { return ADMIN_ID && String(msg.from.id) === String(ADMIN_ID); }

bot.onText(/\/start(.*)/, async (msg, match) => {
  const chatId = msg.chat.id;
  const ref = (match[1] || '').trim().replace('ref_', '');
  const name = msg.from.first_name || 'Player';
  const text = `👋 Hi ${name}, Welcome to *ShayaEarn Bot* 💰\n\nEarn Coins by:\n🧠 Quiz - +2 Coins per correct\n🎬 Watch Ads - +5 Coins\n🎡 Spin - up to 50 Coins\n📅 Daily Check-in\n👥 Invite - +50 Coins + 10% forever\n\n👑 *VIP - 20 Levels - Just Like CashFreeWorld*\n- TRY VIP 1 DAY - 20 Coins\n- L2 Starter 100 Coins / R29\n- L5 Silver 500 Coins / R99\n- L10 Platinum+ 2600 Coins / R399\n- L20 KING 18000 Coins / R1999\n- Higher VIP = More Tasks / Day + Priority Withdraw\n\nMin Withdraw: 20,000 Coins = R50 / $5\nCapitec 1893275807 / TON / USDT\n\nTap below to open the app 👇`;
  await bot.sendMessage(chatId, text, {
    parse_mode: 'Markdown',
    reply_markup: { inline_keyboard: [
      [{ text: '🚀 OPEN SHAYAEARN APP', web_app: { url: WEBAPP_URL } }],
      [{ text: '👑 OPEN VIP', web_app: { url: WEBAPP_URL } }],
      [{ text: '👥 Join Network', url: 'https://t.me/ShayaEarnNetwork' }],
      [{ text: '📘 Facebook Group', url: 'https://facebook.com/groups/1656936929144786/' }],
      [{ text: '📘 Facebook Page', url: 'https://www.facebook.com/profile.php?id=61596793705571' }]
    ]}
  });
  // Auto-post to Network
  await postToNetwork(`🎉 *New ShayaEarn Member!*\n👤 ${name}\n🆔 \`${msg.from.id}\`\n📅 ${new Date().toLocaleDateString()}\n\nWelcome to ShayaEarn! Earn Coins - Quiz, Tasks, Spin, VIP 👑\nJoin us: https://t.me/ShayaEarnBot`);
  if (ref) console.log('REF:', ref, 'for', msg.from.id);
});

bot.onText(/\/vip/, async (msg) => {
  const u = await getCoins(msg.from.id);
  const coins = u ? u.coins : 0;
  const level = u ? (u.level || 1) : 1;
  await bot.sendMessage(msg.chat.id,
`👑 *ShayaEarn VIP*\n\nYour Level: L${level}\nYour Coins: ${coins}\n\n- TRY VIP 1 DAY - 20 Coins\n- L2 Starter - 100 Coins / R29\n- L3 Bronze - 200 Coins / R49\n- L5 Silver - 500 Coins / R99\n- L7 Gold - 1000 Coins / R199\n- L10 Platinum+ - 2600 Coins / R399\n- L15 Emerald - 6500 Coins / R999\n- L20 KING - 18000 Coins / R1999\n\nPay with Coins / Capitec / TON / USDT\nCapitec: 1893275807\nTON: UQDXI0fdp9uzSmWQoLf5CkhCqUfBj_clS25eHM5WOyxAxKHr\nTron: TKDFHbQujk9dRiRbAUm6UzmPAWSo5USNSQ\n\nOpen app > VIP tab to buy 👇`,
  { parse_mode: 'Markdown', reply_markup: { inline_keyboard: [[{ text: '👑 OPEN VIP', web_app: { url: WEBAPP_URL } }]] } });
});

bot.onText(/\/balance/, async (msg) => {
  const u = await getCoins(msg.from.id);
  if (!u) return bot.sendMessage(msg.chat.id, 'Could not load balance. Open app.');
  await bot.sendMessage(msg.chat.id,
`💰 *Your Balance*\nCoins: ${u.coins}\nCash: R${(u.balance || 0).toFixed(2)}\nLevel: L${u.level || 1}\nRegion: ${u.region || 'SA'}\nMin Withdraw: 20,000 Coins = R50 / $5`,
  { parse_mode: 'Markdown' });
});

bot.onText(/\/help/, (msg) => {
  bot.sendMessage(msg.chat.id, `/start - Open ShayaEarn\n/vip - VIP Levels & Prices\n/balance - Check Coins\n/tasks - Open Tasks\n/withdraw - How to withdraw\n/post <text> - Admin only, post to Network`);
});
bot.onText(/\/tasks/, (msg) => {
  bot.sendMessage(msg.chat.id, '📋 Tasks: Watch Ads, Quiz, Spin, Check-in + Social Tasks (Telegram, Facebook Page, Facebook Group). Open app > Tasks tab.', {
    reply_markup: { inline_keyboard: [[{ text: '📋 OPEN TASKS', web_app: { url: WEBAPP_URL } }]] }
  });
});
bot.onText(/\/withdraw/, (msg) => {
  bot.sendMessage(msg.chat.id, '👛 Withdraw: Min 20,000 Coins = R50 / $5. Go to Wallet tab, pick Capitec / TON / USDT, enter wallet, Request Withdrawal. Admin approves.');
});

// Admin only - post to Network
bot.onText(/\/post (.+)/, async (msg, match) => {
  if (!isAdmin(msg)) return bot.sendMessage(msg.chat.id, 'Only admin can post.');
  await postToNetwork(match[1]);
  await bot.sendMessage(msg.chat.id, '✅ Posted to @ShayaEarnNetwork');
});

// Admin only - announce
bot.onText(/\/announce (.+)/, async (msg, match) => {
  if (!isAdmin(msg)) return bot.sendMessage(msg.chat.id, 'Only admin.');
  await postToNetwork(`📢 *ShayaEarn Announcement*\n\n${match[1]}\n\n👉 Open App: https://t.me/ShayaEarnBot`);
  await bot.sendMessage(msg.chat.id, '✅ Announcement posted');
});

bot.on('polling_error', (e) => console.log('Polling error:', e.message));
