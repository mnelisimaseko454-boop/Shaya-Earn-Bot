// ShayaEarn Bot - Telegram /start responder
// Needs env: BOT_TOKEN + WEBAPP_URL
const TelegramBot = require('node-telegram-bot-api');
const TOKEN = process.env.BOT_TOKEN;
const WEBAPP_URL = process.env.WEBAPP_URL || 'https://shayaearn-xxxx.onrender.com';

if (!TOKEN) {
  console.log('No BOT_TOKEN set - bot not starting');
  process.exit(0);
}

const bot = new TelegramBot(TOKEN, { polling: true });
console.log('ShayaEarn Bot polling...');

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

Min Withdraw: 20,000 Coins = R50 / $5
Capitec / TON / USDT

Tap below to open the app 👇`;

  await bot.sendMessage(chatId, text, {
    parse_mode: 'Markdown',
    reply_markup: {
      inline_keyboard: [
        [{ text: '🚀 OPEN SHAYAEARN APP', web_app: { url: WEBAPP_URL } }],
        [{ text: '👥 Join Network', url: 'https://t.me/ShayaEarnNetwork' }],
        [{ text: '📘 Facebook Group', url: 'https://facebook.com/groups/1656936929144786/' }]
      ]
    }
  });

  // Save referral if present - optional, log it
  if (ref) console.log('REF:', ref, 'for', msg.from.id);
});

bot.onText(/\/help/, (msg) => {
  bot.sendMessage(msg.chat.id, 'Tap /start to open ShayaEarn App. Earn Coins, withdraw at 20,000 Coins = R50 / $5.');
});

bot.on('polling_error', (e) => console.log('Polling error:', e.message));
