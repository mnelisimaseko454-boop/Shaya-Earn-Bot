// ShayaEarn Bot - Server - COMPLETE - Do not truncate - v6.2 - Approve/Decline Buttons
const express = require('express');
const fs = require('fs');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;
app.use(express.json());
app.use(express.static(__dirname));
const DB_FILE = path.join(__dirname, 'db.json');
let db = { users: {}, tasks: [], withdrawals: [], topups: [] };
try { if (fs.existsSync(DB_FILE)) db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); } catch (e) {}
function save() { try { fs.writeFileSync(DB_FILE, JSON.stringify(db)); } catch (e) {} }
if (!db.users) db.users = {};
if (!db.withdrawals) db.withdrawals = [];
if (!db.topups) db.topups = [];
if (!db.tasks.length) {
  db.tasks = [
    { id: 1, title: 'Follow Facebook Page', reward_coins: 5, link: 'https://www.facebook.com/profile.php?id=61596793705571' },
    { id: 2, title: 'Join Facebook Group', reward_coins: 5, link: 'https://facebook.com/groups/1656936929144786/' },
    { id: 3, title: 'Join Telegram - ShayaEarn Network', reward_coins: 5, link: 'https://t.me/ShayaEarnNetwork' },
    { id: 4, title: 'Join ShayaEarn Bot Channel', reward_coins: 5, link: 'https://t.me/ShayaEarnBot' },
    { id: 5, title: 'Subscribe YouTube', reward_coins: 5, link: 'https://youtube.com' },
    { id: 6, title: 'Follow Instagram', reward_coins: 5, link: 'https://instagram.com' }
  ]; save();
}
const TOPUP_COINS = { p29: 500, p79: 1500, p179: 4000, p349: 9000, p699: 20000, c500: 500, c1500: 1500, c5000: 5000, c15000: 15000 };
async function tgApi(method, body) {
  const token = process.env.BOT_TOKEN;
  if (!token) return null;
  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/${method}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    return await r.json();
  } catch (e) { return null; }
}
async function notifyNetwork(text) {
  const chat = process.env.NETWORK_CHAT_ID || '@ShayaEarnNetwork';
  if (!process.env.BOT_TOKEN) return;
  await tgApi('sendMessage', { chat_id: chat, text, parse_mode: 'Markdown', disable_web_page_preview: true });
}
// ===== ADMIN DM WITH BUTTONS =====
async function notifyAdmin(text, buttons) {
  const adminId = process.env.ADMIN_ID;
  if (!process.env.BOT_TOKEN || !adminId) { console.log('notifyAdmin skipped - ADMIN_ID or BOT_TOKEN missing'); return; }
  const payload = { chat_id: adminId, text, parse_mode: 'Markdown', disable_web_page_preview: true };
  if (buttons) payload.reply_markup = { inline_keyboard: buttons };
  await tgApi('sendMessage', payload);
}
function getUser(id) {
  let isNew = false;
  if (!db.users[id]) {
    db.users[id] = { user_id: id, name: 'Player', coins: 0, balance: 0, dailyAds: 0, dailyLimit: 10, lastDaily: '', tasksDone: [], level: 1, region: 'SA', created: new Date().toISOString() };
    isNew = true;
  }
  const u = db.users[id];
  if (isNew) { save(); notifyNetwork(`🎉 *New Member Joined ShayaEarn!*\n🆔 \`${id}\`\nWelcome!`); }
  return u;
}
function today() { return new Date().toDateString(); }
function checkDaily(u) { if (u.lastDaily !== today()) { u.dailyAds = 0; u.lastDaily = today(); } }
function getClientIP(req) {
  const f = req.headers['x-forwarded-for'];
  if (f) return String(f).split(',')[0].trim();
  return req.socket.remoteAddress || '';
}
let ipCache = {};
async function getRegionFromIP(ip) {
  if (!ip || ip === '::1' || ip.startsWith('127.') || ip.startsWith('::ffff:127')) return 'SA';
  if (ipCache[ip]) return ipCache[ip];
  try {
    const r = await fetch('https://ipapi.co/' + encodeURIComponent(ip) + '/json/');
    const j = await r.json();
    const region = (j && j.country_code === 'ZA') ? 'SA' : 'USA';
    ipCache[ip] = region; return region;
  } catch (e) { return 'SA'; }
}
function coinRate(region) { return region === 'USA' ? 0.00025 : 0.0025; }
app.get('/health', (req, res) => res.json({ ok: true, app: 'ShayaEarn' }));
app.get('/api/user/:id', async (req, res) => {
  const u = getUser(req.params.id);
  checkDaily(u);
  if (!u.regionSet) { u.region = await getRegionFromIP(getClientIP(req)); u.regionSet = true; }
  save();
  res.json({ user_id: u.user_id, name: u.name, coins: u.coins, points: u.coins, balance: u.balance, dailyAds: u.dailyAds, dailyLimit: u.dailyLimit, level: u.level, region: u.region, coinRate: coinRate(u.region) });
});
app.post('/api/set-name', (req, res) => {
  const { user_id, name } = req.body || {};
  if (!user_id) return res.json({ error: 'no user' });
  const u = getUser(user_id); if (name) u.name = name; save();
  res.json({ success: true });
});
app.post('/api/set-region', (req, res) => {
  const { user_id, region } = req.body || {};
  if (!user_id) return res.json({ success: false });
  const u = getUser(user_id);
  if (region === 'SA' || region === 'USA') { u.region = region; u.regionSet = true; save(); }
  res.json({ success: true, region: u.region });
});
app.post('/api/quiz-earn', (req, res) => {
  const { user_id, coins } = req.body || {};
  if (!user_id) return res.json({ success: false });
  const u = getUser(user_id); u.coins += Math.min(Math.floor(coins || 0), 2); save();
  res.json({ success: true, coins: u.coins });
});
app.post('/api/watch', (req, res) => {
  const { user_id } = req.body || {};
  const u = getUser(user_id); checkDaily(u);
  if (u.dailyAds >= u.dailyLimit) return res.json({ success: false, error: 'Daily limit reached' });
  u.dailyAds += 1; u.coins += 5; save();
  res.json({ success: true, coins: u.coins, dailyAds: u.dailyAds, dailyLimit: u.dailyLimit });
});
app.post('/api/daily', (req, res) => {
  const { user_id } = req.body || {};
  const u = getUser(user_id);
  if (u.dailyClaimed === today()) return res.json({ success: false, error: 'Already claimed today' });
  u.dailyClaimed = today(); u.coins += 5; save();
  res.json({ success: true, coins: u.coins });
});
app.get('/api/leaderboard', (req, res) => {
  const rows = Object.values(db.users).sort((a, b) => b.coins - a.coins).slice(0, 10).map(u => ({ name: u.name, coins: u.coins }));
  res.json(rows);
});
app.post('/api/convert', (req, res) => {
  const { user_id } = req.body || {};
  const u = getUser(user_id);
  const rate = coinRate(u.region || 'SA');
  const cash = u.coins * rate;
  if (cash < 1) return res.json({ success: false, error: 'Need more coins' });
  u.balance += cash; u.coins = 0; save();
  res.json({ success: true, converted: cash.toFixed(2), balance: u.balance, region: u.region, rate });
});
app.get('/api/tasks', (req, res) => {
  const u = getUser(req.query.user_id || 'guest');
  res.json(db.tasks.filter(t => !u.tasksDone.includes(t.id)));
});
app.post('/api/complete-task', (req, res) => {
  const { user_id, taskId } = req.body || {};
  const u = getUser(user_id);
  const t = db.tasks.find(x => x.id === Number(taskId));
  if (!t) return res.json({ success: false, error: 'Task not found' });
  if (u.tasksDone.includes(t.id)) return res.json({ success: false, error: 'Already claimed' });
  u.tasksDone.push(t.id); u.coins += t.reward_coins; save();
  res.json({ success: true, msg: '+' + t.reward_coins + ' Coins!', coins: u.coins });
});
app.post('/api/offerwall-credit', (req, res) => {
  const { user_id, amount, rewardId } = req.body || {};
  const u = getUser(user_id);
  if (!u.owDone) u.owDone = [];
  if (rewardId && u.owDone.includes(rewardId)) return res.json({ success: true, duplicate: true, coinsAdded: 0 });
  const add = Math.floor(amount || 0);
  if (rewardId) u.owDone.push(rewardId);
  u.coins += add; save();
  res.json({ success: true, coinsAdded: add, coins: u.coins });
});
app.post('/api/verify-wallet', (req, res) => {
  const { method, wallet } = req.body || {};
  if (!wallet || wallet.length < 8) return res.json({ valid: false, error: 'Wallet too short' });
  if (method.includes('Capitec') && !/^\d{10}$/.test(wallet)) return res.json({ valid: false, error: 'Capitec must be 10 digits' });
  if (method.includes('Gram') && !wallet.startsWith('UQ')) return res.json({ valid: false, error: 'TON wallet must start with UQ' });
  if ((method.includes('Tron') || method.includes('USDT')) && !wallet.startsWith('T')) return res.json({ valid: false, error: 'Tron/USDT must start with T' });
  res.json({ valid: true });
});
app.post('/api/withdraw', (req, res) => {
  const { user_id, method, wallet } = req.body || {};
  const u = getUser(user_id);
  if (u.coins < 20000 && u.balance < 50) return res.json({ success: false, error: 'Min 20,000 Coins / R50 / $5 needed' });
  db.withdrawals.push({ user_id, method, wallet, coins: u.coins, balance: u.balance, region: u.region, date: new Date().toISOString(), status: 'pending' });
  const coinsUsed = u.coins;
  u.coins = 0; u.balance = 0; save();
  notifyNetwork(`💸 *New Withdrawal Request*\n👤 ${u.name} (\`${u.user_id}\`)\n💰 ${coinsUsed} Coins\n🏦 ${method} - \`${wallet}\`\n📍 ${u.region}`);
  notifyAdmin(`💸 *WITHDRAW REQUEST - ShayaEarn*\n\n👤 ${u.name} (\`${u.user_id}\`)\n💰 ${coinsUsed} Coins / R50 / $5\n🏦 ${method} - \`${wallet}\`\n📍 ${u.region}\n\nTap Paid after you pay them, or Reject to refund.`, [
    [{ text: '✅ Paid', callback_data: 'approve_withdraw|' + u.user_id }, { text: '❌ Reject', callback_data: 'reject_withdraw|' + u.user_id }]
  ]);
  res.json({ success: true, msg: 'Withdrawal sent to Admin' });
});
app.post('/api/verify-topup', (req, res) => {
  const { txHash } = req.body || {};
  if (!txHash || txHash.length < 6) return res.json({ valid: false, error: 'Paste valid EFT ref / Tx Hash' });
  res.json({ valid: true, details: 'Topup ref: ' + txHash + ' - Admin check manually' });
});
app.post('/api/vip', (req, res) => {
  const { user_id, action, targetLevel, packageId, proof, payMethod } = req.body || {};
  const u = getUser(user_id || 'guest');
  if (action === 'info') {
    const levels = {}; for (let i = 1; i <= 20; i++) levels[i] = { adLimit: 10 };
    return res.json({ level: u.level, levels });
  }
  if (action === 'trial') {
    if (u.coins < 20) return res.json({ msg: 'Need 20 Coins for trial' });
    u.coins -= 20; u.level = 2; save();
    notifyNetwork(`👑 *VIP Trial Activated*\n👤 ${u.name} (\`${u.user_id}\`)\n⭐ L2 Trial - 1 Day`);
    notifyAdmin(`👑 *VIP TRIAL - ShayaEarn*\n\n👤 ${u.name} (\`${u.user_id}\`)\n⭐ L2 Trial - 1 Day - 20 Coins paid\nNo action needed - auto-activated`);
    return res.json({ msg: 'VIP Trial activated 1 Day!' });
  }
  if (action === 'levelup') {
    const costs = [0,100,200,350,500,750,1000,1300,1700,2100,2600,3200,3800,4500,5500,6500,8000,10000,13000,18000];
    const cost = costs[targetLevel - 1] || 0;
    if (u.coins < cost) return res.json({ msg: 'Need ' + cost + ' Coins' });
    u.coins -= cost; u.level = targetLevel; save();
    notifyNetwork(`👑 *VIP Upgrade!*\n👤 ${u.name} (\`${u.user_id}\`)\n⭐ Now L${targetLevel} - ${cost} Coins`);
    notifyAdmin(`👑 *VIP UPGRADE (Coins) - ShayaEarn*\n\n👤 ${u.name} (\`${u.user_id}\`)\n⭐ Now L${targetLevel} - ${cost} Coins paid\nNo action needed - auto-activated`);
    return res.json({ msg: 'VIP Level ' + targetLevel + ' unlocked!' });
  }
  if (action === 'topup_request' || action === 'upgrade_request') {
    db.topups.push({ user_id, action, packageId, targetLevel, proof, payMethod, date: new Date().toISOString(), status: 'pending' }); save();
    if (action === 'topup_request') {
      notifyNetwork(`💰 *New Topup Request*\n👤 ${u.name} (\`${u.user_id}\`)\n📦 ${packageId || ''}\n🧾 Ref: ${proof || ''}`);
      notifyAdmin(`💰 *TOPUP REQUEST - ShayaEarn*\n\n👤 ${u.name} (\`${u.user_id}\`)\n📦 Package: ${packageId || ''} = ${TOPUP_COINS[packageId] || 0} Coins\n🧾 Ref: ${proof || ''}\n🏦 Check Capitec 1893275807 / TON / USDT\n\nTap Approve to give Coins, Decline to reject.`, [
        [{ text: '✅ Approve', callback_data: 'approve_topup|' + u.user_id + '|' + (packageId || 'p29') }, { text: '❌ Decline', callback_data: 'reject_topup|' + u.user_id }]
      ]);
    } else {
      notifyNetwork(`👑 *New VIP Upgrade Request*\n👤 ${u.name} (\`${u.user_id}\`)\n⭐ Wants L${targetLevel || ''} - ${payMethod || ''}\n🧾 Ref: ${proof || ''}`);
      notifyAdmin(`👑 *VIP UPGRADE REQUEST - ShayaEarn*\n\n👤 ${u.name} (\`${u.user_id}\`)\n⭐ Wants L${targetLevel || 2} - ${payMethod || 'Capitec / Bank'}\n🧾 Ref: ${proof || ''}\n🏦 Check Capitec 1893275807 / TON / USDT\n\nTap Approve to activate VIP, Decline to reject.`, [
        [{ text: '✅ Approve L' + (targetLevel || 2), callback_data: 'approve_vip|' + u.user_id + '|' + (targetLevel || 2) }, { text: '❌ Decline', callback_data: 'reject_vip|' + u.user_id }]
      ]);
    }
    return res.json({ msg: 'Request sent to Admin. Wallets: Capitec 1893275807 / TON UQDXI0fdp9uzSmWQoLf5CkhCqUfBj_clS25eHM5WOyxAxKHr / Tron TKDFHbQujk9dRiRbAUm6UzmPAWSo5USNSQ' });
  }
  res.json({ msg: 'OK' });
});
app.post('/api/admin-approve', (req, res) => {
  const { key, user_id, type, level, coins } = req.body || {};
  if (key !== (process.env.ADMIN_SECRET || 'shaya123')) return res.json({ success: false, error: 'Wrong admin key' });
  const u = getUser(user_id);
  if (type === 'topup') { u.coins += Math.floor(coins || 0); save(); return res.json({ success: true, coins: u.coins }); }
  if (type === 'vip') { u.level = parseInt(level) || 2; save(); return res.json({ success: true, level: u.level }); }
  if (type === 'withdraw_paid') {
    const w = db.withdrawals.find(x => String(x.user_id) === String(user_id) && x.status === 'pending');
    if (w) w.status = 'paid'; save(); return res.json({ success: true });
  }
  return res.json({ success: false, error: 'Unknown type' });
});
// ===== BOT POLLING - Handles Approve/Decline button taps =====
let pollOffset = 0;
let polling = false;
async function pollTelegram() {
  if (polling || !process.env.BOT_TOKEN) return;
  polling = true;
  try {
    const r = await fetch(`https://api.telegram.org/bot${process.env.BOT_TOKEN}/getUpdates?offset=${pollOffset}&timeout=5`);
    const j = await r.json();
    if (j && j.ok && j.result) {
      for (const upd of j.result) {
        pollOffset = upd.update_id + 1;
        if (upd.callback_query) await handleCallback(upd.callback_query);
        if (upd.message && upd.message.text) await handleMessage(upd.message);
      }
    }
  } catch (e) { console.log('poll error', e.message); }
  polling = false;
}
async function handleMessage(msg) {
  const adminId = String(process.env.ADMIN_ID || '');
  if (String(msg.from.id) !== adminId) return;
  const txt = (msg.text || '').trim();
  // Old manual typing still works as fallback: /approvevip <id> <level>  /approve <id> <pkg>
  if (txt.startsWith('/approvevip')) {
    const p = txt.split(/\s+/); const tid = p[1]; const lvl = parseInt(p[2]) || 2;
    if (!tid) return tgApi('sendMessage', { chat_id: adminId, text: 'Usage: /approvevip <ID> <level>' });
    const u = getUser(tid); u.level = lvl; save();
    return tgApi('sendMessage', { chat_id: adminId, text: '✅ Approved VIP L' + lvl + ' for ' + u.name + ' (' + tid + ')' });
  }
  if (txt.startsWith('/approve')) {
    const p = txt.split(/\s+/); const tid = p[1]; const pkg = p[2];
    if (!tid || !pkg) return tgApi('sendMessage', { chat_id: adminId, text: 'Usage: /approve <ID> <package> e.g. /approve shaya_xxx p29' });
    const u = getUser(tid); const give = TOPUP_COINS[pkg] || 0; u.coins += give; save();
    return tgApi('sendMessage', { chat_id: adminId, text: '✅ Approved +' + give + ' Coins for ' + u.name + ' (' + tid + ')' });
  }
}
async function handleCallback(q) {
  const adminId = String(process.env.ADMIN_ID || '');
  if (String(q.from.id) !== adminId) { await tgApi('answerCallbackQuery', { callback_query_id: q.id, text: 'Admin only', show_alert: true }); return; }
  const data = q.data || '';
  const parts = data.split('|');
  const action = parts[0]; const userId = parts[1]; const extra = parts[2];
  const chatId = q.message.chat.id; const msgId = q.message.message_id;
  const origText = q.message.text || '';
  let doneText = '';
  if (action === 'approve_vip') {
    const lvl = parseInt(extra) || 2; const u = getUser(userId); u.level = lvl; save();
    const t = db.topups.find(x => String(x.user_id) === String(userId) && x.status === 'pending'); if (t) t.status = 'approved'; save();
    doneText = '✅ APPROVED VIP L' + lvl + ' for ' + u.name + ' (' + userId + ')';
  } else if (action === 'reject_vip') {
    const t = db.topups.find(x => String(x.user_id) === String(userId) && x.status === 'pending'); if (t) t.status = 'rejected'; save();
    doneText = '❌ DECLINED VIP for ' + userId;
  } else if (action === 'approve_topup') {
    const give = TOPUP_COINS[extra] || 500; const u = getUser(userId); u.coins += give; save();
    const t = db.topups.find(x => String(x.user_id) === String(userId) && x.status === 'pending'); if (t) t.status = 'approved'; save();
    doneText = '✅ APPROVED TOPUP +' + give + ' Coins for ' + u.name + ' (' + userId + ') - ' + extra;
  } else if (action === 'reject_topup') {
    const t = db.topups.find(x => String(x.user_id) === String(userId) && x.status === 'pending'); if (t) t.status = 'rejected'; save();
    doneText = '❌ DECLINED TOPUP for ' + userId;
  } else if (action === 'approve_withdraw') {
    const w = [...db.withdrawals].reverse().find(x => String(x.user_id) === String(userId) && x.status === 'pending'); if (w) w.status = 'paid'; save();
    doneText = '✅ WITHDRAW MARKED PAID for ' + userId;
  } else if (action === 'reject_withdraw') {
    const w = [...db.withdrawals].reverse().find(x => String(x.user_id) === String(userId) && x.status === 'pending');
    if (w) { w.status = 'rejected'; const u = getUser(userId); u.coins += (w.coins || 0); u.balance += (w.balance || 0); save(); }
    doneText = '❌ WITHDRAW REJECTED + REFUNDED for ' + userId;
  } else { await tgApi('answerCallbackQuery', { callback_query_id: q.id, text: 'Unknown' }); return; }
  await tgApi('answerCallbackQuery', { callback_query_id: q.id, text: doneText.slice(0, 180) });
  await tgApi('editMessageText', { chat_id: chatId, message_id: msgId, text: origText + '\n\n' + doneText, parse_mode: 'Markdown' });
  await tgApi('sendMessage', { chat_id: adminId, text: doneText });
}
setInterval(pollTelegram, 2000);
app.get('/api/ref/:ref', (req, res) => {
  res.json({ ref: req.params.ref, link: 'https://t.me/ShayaEarnBot?start=ref_' + req.params.ref });
});
app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));
app.listen(PORT, () => console.log('ShayaEarn running on ' + PORT));
