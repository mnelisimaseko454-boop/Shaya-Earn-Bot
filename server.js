// ShayaEarn Bot - Server
// Wallets same as CashFreeWorld:
// Capitec: 1893275807
// TON (Gram): UQDXI0fdp9uzSmWQoLf5CkhCqUfBj_clS25eHM5WOyxAxKHr
// Tron / USDT: TKDFHbQujk9dRiRbAUm6UzmPAWSo5USNSQ
const express = require('express');
const fs = require('fs');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(__dirname));

// --- Simple DB ---
const DB_FILE = path.join(__dirname, 'db.json');
let db = { users: {}, tasks: [], withdrawals: [], topups: [], vipRequests: [] };
try { if (fs.existsSync(DB_FILE)) db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); } catch (e) {}
function save() { try { fs.writeFileSync(DB_FILE, JSON.stringify(db)); } catch (e) {} }
if (!db.users) db.users = {};
if (!db.tasks.length) {
  db.tasks = [
    { id: 1, title: 'Follow Facebook Page', reward_coins: 10, link: 'https://www.facebook.com/profile.php?id=61596793705571' },
    { id: 2, title: 'Join Facebook Group', reward_coins: 10, link: 'https://facebook.com/groups/1656936929144786/' },
    { id: 3, title: 'Join Telegram - ShayaEarn Network', reward_coins: 10, link: 'https://t.me/ShayaEarnNetwork' },
    { id: 4, title: 'Join ShayaEarn Bot Channel', reward_coins: 10, link: 'https://t.me/ShayaEarnBot' },
    { id: 5, title: 'Subscribe YouTube', reward_coins: 10, link: 'https://youtube.com' },
    { id: 6, title: 'Follow Instagram', reward_coins: 10, link: 'https://instagram.com' },
  ];
  save();
}
function getUser(id) {
  if (!db.users[id]) db.users[id] = { user_id: id, name: 'Player', coins: 0, balance: 0, dailyAds: 0, dailyLimit: 10, lastDaily: '', tasksDone: [], level: 1, referrals: 0, refBy: null, created: new Date().toISOString() };
  return db.users[id];
}
function today() { return new Date().toDateString(); }
// Reset dailyAds each day
function checkDaily(u) { if (u.lastDaily !== today()) { u.dailyAds = 0; u.lastDaily = today(); } }

// --- Health ---
app.get('/health', (req, res) => res.json({ ok: true, app: 'ShayaEarn' }));

// --- User ---
app.get('/api/user/:id', (req, res) => {
  const u = getUser(req.params.id);
  checkDaily(u); save();
  res.json({ user_id: u.user_id, name: u.name, coins: u.coins, points: u.coins, balance: u.balance, dailyAds: u.dailyAds, dailyLimit: u.dailyLimit, level: u.level, region: 'SA' });
});
app.post('/api/set-name', (req, res) => {
  const { user_id, name } = req.body || {};
  if (!user_id) return res.json({ error: 'no user' });
  const u = getUser(user_id); if (name) u.name = name; save();
  res.json({ success: true });
});

// --- Quiz ---
app.post('/api/quiz-earn', (req, res) => {
  const { user_id, coins } = req.body || {};
  if (!user_id) return res.json({ success: false });
  const u = getUser(user_id); u.coins += Math.floor(coins || 0); save();
  res.json({ success: true, coins: u.coins });
});

// --- Watch Ad / Task ---
app.post('/api/watch', (req, res) => {
  const { user_id } = req.body || {};
  const u = getUser(user_id); checkDaily(u);
  if (u.dailyAds >= u.dailyLimit) return res.json({ success: false, error: 'Daily limit reached' });
  u.dailyAds += 1; u.coins += 20; save();
  res.json({ success: true, coins: u.coins, dailyAds: u.dailyAds, dailyLimit: u.dailyLimit });
});
app.post('/api/daily', (req, res) => {
  const { user_id } = req.body || {};
  const u = getUser(user_id);
  if (u.dailyClaimed === today()) return res.json({ success: false, error: 'Already claimed today' });
  u.dailyClaimed = today(); u.coins += 10; save();
  res.json({ success: true, coins: u.coins });
});

// --- Leaderboard ---
app.get('/api/leaderboard', (req, res) => {
  const rows = Object.values(db.users).sort((a, b) => b.coins - a.coins).slice(0, 10).map(u => ({ name: u.name, coins: u.coins }));
  res.json(rows);
});

// --- Convert: 1000 Coins = R5 / $0.30 ---
app.post('/api/convert', (req, res) => {
  const { user_id } = req.body || {};
  const u = getUser(user_id);
  const cash = u.coins * 0.005; // R
  if (cash < 1) return res.json({ success: false, error: 'Need more coins' });
  u.balance += cash; u.coins = 0; save();
  res.json({ success: true, converted: cash.toFixed(2), balance: u.balance });
});

// --- Tasks ---
app.get('/api/tasks', (req, res) => {
  const u = getUser(req.query.user_id || 'guest');
  const list = db.tasks.filter(t => !u.tasksDone.includes(t.id));
  res.json(list);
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

// --- Offerwall ---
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

// --- Verify Wallet (basic format check) ---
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
  if (u.coins < 10000 && u.balance < 50) return res.json({ success: false, error: 'Min 10,000 Coins / R50 needed' });
  db.withdrawals.push({ user_id, method, wallet, coins: u.coins, balance: u.balance, date: new Date().toISOString(), status: 'pending' });
  u.coins = 0; u.balance = 0; save();
  res.json({ success: true, msg: 'Withdrawal sent to Admin for approval' });
});

// --- Verify Topup (manual admin check - always accept format, admin verifies Tx) ---
app.post('/api/verify-topup', (req, res) => {
  const { txHash } = req.body || {};
  if (!txHash || txHash.length < 6) return res.json({ valid: false, error: 'Paste valid EFT ref / Tx Hash' });
  res.json({ valid: true, details: 'Topup ref: ' + txHash + ' - Admin check manually' });
});

// --- VIP / Topup request ---
app.post('/api/vip', (req, res) => {
  const { user_id, action, targetLevel, packageId, proof } = req.body || {};
  const u = getUser(user_id || 'guest');
  if (action === 'info') {
    const levels = {}; for (let i = 1; i <= 20; i++) levels[i] = { adLimit: 10 };
    return res.json({ level: u.level, levels });
  }
  if (action === 'trial') {
    if (u.coins < 20) return res.json({ msg: 'Need 20 Coins for trial' });
    u.coins -= 20; u.level = 2; save(); return res.json({ msg: 'VIP Trial activated 1 Day!' });
  }
  if (action === 'levelup') {
    const costs = [0,100,200,350,500,750,1000,1300,1700,2100,2600,3200,3800,4500,5500,6500,8000,10000,13000,18000];
    const cost = costs[targetLevel - 1] || 0;
    if (u.coins < cost) return res.json({ msg: 'Need ' + cost + ' Coins' });
    u.coins -= cost; u.level = targetLevel; save(); return res.json({ msg: 'VIP Level ' + targetLevel + ' unlocked!' });
  }
  if (action === 'topup_request' || action === 'upgrade_request') {
    db.topups.push({ user_id, action, packageId, targetLevel, proof, date: new Date().toISOString() }); save();
    return res.json({ msg: 'Request sent to Admin. Wallets: Capitec 1893275807 / TON UQDXI0fdp9uzSmWQoLf5CkhCqUfBj_clS25eHM5WOyxAxKHr / Tron TKDFHbQujk9dRiRbAUm6UzmPAWSo5USNSQ' });
  }
  res.json({ msg: 'OK' });
});

// --- Referral: /api/ref?ref=xxx & new user ---
app.get('/api/ref/:ref', (req, res) => {
  res.json({ ref: req.params.ref, link: 'https://t.me/ShayaEarnBot?start=ref_' + req.params.ref });
});

// --- Fallback: serve index.html ---
app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));
app.listen(PORT, () => console.log('ShayaEarn running on ' + PORT));
