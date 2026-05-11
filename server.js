require('dotenv').config();
const express = require('express');
const path = require('path');
const cron = require('node-cron');
const nodemailer = require('nodemailer');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use((req, res, next) => {
  console.log(`[GLOBAL] ${req.method} ${req.url}`);
  next();
});
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ─── Email Transporter ──────────────────────────────────────────────
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD,
  },
  pool: true,
  maxConnections: 3,
  rateDelta: 2000,
  rateLimit: 5,
});

// Verify transporter on startup
transporter.verify((error) => {
  if (error) {
    console.log('⚠️  Email transporter not configured:', error.message);
    console.log('   Update your .env file with valid Gmail credentials.');
  } else {
    console.log('✅ Email transporter is ready to send messages');
  }
});

// ─── Theme Palettes (rotated per-user for variety) ──────────────────
const EMAIL_THEMES = [
  { name: 'aurora',   bg: '#0a0a1a', card: '#111128', accent1: '#f093fb', accent2: '#f5576c', accent3: '#ffd93d', glow: 'rgba(240,147,251,0.12)' },
  { name: 'ocean',    bg: '#091b2a', card: '#0d2137', accent1: '#60a5fa', accent2: '#34d399', accent3: '#a78bfa', glow: 'rgba(96,165,250,0.12)' },
  { name: 'sunset',   bg: '#1a0f0a', card: '#261810', accent1: '#fb923c', accent2: '#f472b6', accent3: '#fbbf24', glow: 'rgba(251,146,60,0.12)' },
  { name: 'emerald',  bg: '#0a1a14', card: '#0f2820', accent1: '#2dd4bf', accent2: '#a3e635', accent3: '#22d3ee', glow: 'rgba(45,212,191,0.12)' },
  { name: 'royal',    bg: '#120a1e', card: '#1a1030', accent1: '#a855f7', accent2: '#ec4899', accent3: '#6366f1', glow: 'rgba(168,85,247,0.12)' },
  { name: 'golden',   bg: '#1a1508', card: '#252010', accent1: '#fbbf24', accent2: '#f59e0b', accent3: '#fcd34d', glow: 'rgba(251,191,36,0.12)' },
];

// ─── Randomised Birthday Messages ───────────────────────────────────
const BIRTHDAY_MESSAGES = [
  { opening: "Wishing you the most amazing birthday filled with love, laughter, and all the wonderful things you deserve!", closing: "Here's to another year of greatness, growth, and incredible adventures. You are truly valued and appreciated!" },
  { opening: "Today is YOUR day! May every moment sparkle with happiness and every wish you make come true!", closing: "You bring so much light into this world. Cheers to another beautiful chapter in your story!" },
  { opening: "On this special day, we celebrate the incredible person you are. You make the world brighter just by being in it!", closing: "May this new year of your life bring you everything your heart desires and so much more!" },
  { opening: "Happy Birthday to someone who deserves all the confetti, cake, and joy the world has to offer!", closing: "Your kindness and spirit inspire everyone around you. Here's to an unforgettable year ahead!" },
  { opening: "Another trip around the sun, and you just keep getting more amazing! Today we celebrate YOU!", closing: "May your path forward be filled with exciting opportunities, warm moments, and endless happiness!" },
  { opening: "The world became a better place on the day you were born. Today, we celebrate that gift!", closing: "Wishing you 365 days of laughter, love, and beautiful surprises in the year ahead!" },
];

const WISH_BOX_MESSAGES = [
  { title: "✨ Make a wish & blow out the candles! ✨", sub: "May all your dreams come true this year 💫" },
  { title: "🌟 Close your eyes and make it count! 🌟", sub: "This is your moment — dream big 🚀" },
  { title: "💫 The stars are aligned just for you! 💫", sub: "Everything you wish for is within reach ✨" },
  { title: "🎇 Your brightest chapter starts now! 🎇", sub: "Make this year your masterpiece 🎨" },
];

// ─── Calculate Age ──────────────────────────────────────────────────
function calculateAge(dateOfBirth) {
  const today = new Date();
  const dob = new Date(dateOfBirth + 'T00:00:00');
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  return age;
}

function getOrdinalSuffix(n) {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

// ─── Birthday Email HTML Template ───────────────────────────────────
function getBirthdayEmailHTML(username, dateOfBirth) {
  const theme = pickRandom(EMAIL_THEMES);
  const msg = pickRandom(BIRTHDAY_MESSAGES);
  const wish = pickRandom(WISH_BOX_MESSAGES);
  const age = calculateAge(dateOfBirth);
  const ordinalAge = getOrdinalSuffix(age);
  const firstName = username.split(' ')[0];

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:${theme.bg};font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:${theme.bg};padding:40px 16px;">
<tr><td align="center">
  <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="background:${theme.card};border-radius:24px;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,0.5),0 0 80px ${theme.glow};">
    <!-- Accent top bar -->
    <tr><td style="height:4px;background:linear-gradient(90deg,${theme.accent1},${theme.accent2},${theme.accent3});"></td></tr>

    <!-- Confetti decoration -->
    <tr><td style="padding:10px 40px 0;text-align:center;font-size:18px;letter-spacing:12px;opacity:0.6;">🎊 🎉 ✨ 🎊 🎉 ✨ 🎊</td></tr>

    <!-- Hero section -->
    <tr><td style="padding:30px 40px 10px;text-align:center;">
      <div style="font-size:72px;line-height:1;">🎂</div>
      <h1 style="margin:16px 0 0;font-size:34px;font-weight:800;color:${theme.accent1};">Happy Birthday!</h1>
      <p style="margin:8px 0 0;font-size:16px;color:${theme.accent2};font-weight:600;letter-spacing:1px;">${firstName}'s ${ordinalAge} Birthday</p>
    </td></tr>

    <!-- Gradient divider -->
    <tr><td align="center" style="padding:16px 60px;">
      <div style="height:2px;background:linear-gradient(90deg,transparent,${theme.accent1},${theme.accent2},${theme.accent3},transparent);border-radius:2px;"></div>
    </td></tr>

    <!-- Body message -->
    <tr><td style="padding:10px 44px 20px;">
      <p style="color:#e0e0f0;font-size:19px;line-height:1.6;margin:0 0 12px;text-align:center;">Dear <strong style="color:${theme.accent2};">${username}</strong>,</p>
      <p style="color:#b0b0cc;font-size:15px;line-height:1.85;margin:0 0 16px;text-align:center;">🎉 ${msg.opening}</p>
      <p style="color:#b0b0cc;font-size:15px;line-height:1.85;margin:0;text-align:center;">🌟 ${msg.closing}</p>
    </td></tr>

    <!-- Age badge -->
    <tr><td align="center" style="padding:8px 40px 20px;">
      <table role="presentation" cellspacing="0" cellpadding="0"><tr>
        <td style="background:linear-gradient(135deg,${theme.accent1},${theme.accent2});border-radius:50px;padding:14px 36px;text-align:center;">
          <span style="font-size:28px;font-weight:800;color:#fff;">${age}</span>
          <span style="font-size:14px;color:rgba(255,255,255,0.85);margin-left:6px;">years young!</span>
        </td>
      </tr></table>
    </td></tr>

    <!-- Celebration emojis -->
    <tr><td style="text-align:center;padding:4px 40px 20px;font-size:28px;letter-spacing:10px;">🎈🎁🥳🎊🎉🎈🎁</td></tr>

    <!-- Wish box -->
    <tr><td style="padding:0 36px 28px;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr>
        <td style="background:linear-gradient(135deg,${theme.glow},rgba(0,0,0,0.15));border:1px solid ${theme.accent1}40;border-radius:16px;padding:24px;text-align:center;">
          <p style="margin:0;color:${theme.accent1};font-size:17px;font-weight:700;">${wish.title}</p>
          <p style="margin:8px 0 0;color:#9090b0;font-size:13px;">${wish.sub}</p>
        </td>
      </tr></table>
    </td></tr>

    <!-- Footer -->
    <tr><td style="background:rgba(0,0,0,0.25);padding:22px 40px;text-align:center;border-top:1px solid rgba(255,255,255,0.04);">
      <p style="margin:0;color:#6a6a88;font-size:12px;">Sent with ❤️ from your friends</p>
      <p style="margin:6px 0 0;color:#4a4a66;font-size:11px;">Birthday Reminder App &bull; Making birthdays unforgettable</p>
    </td></tr>
  </table>
</td></tr>
</table>
</body></html>`;
}

// ─── Send Birthday Email (with retry) ───────────────────────────────
async function sendBirthdayEmail(user, retries = 2) {
  const mailOptions = {
    from: `"🎂 Birthday Wishes" <${process.env.GMAIL_USER}>`,
    to: user.email,
    subject: `🎉 Happy Birthday, ${user.username}! 🎂`,
    html: getBirthdayEmailHTML(user.username, user.date_of_birth),
  };

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const info = await transporter.sendMail(mailOptions);
      console.log(`🎂 Birthday email sent to ${user.username} (${user.email}) — msgId: ${info.messageId}`);
      return true;
    } catch (error) {
      console.error(`❌ Attempt ${attempt + 1} failed for ${user.email}:`, error.message);
      if (attempt < retries) {
        const wait = 1000 * Math.pow(2, attempt);
        console.log(`   ⏳ Retrying in ${wait / 1000}s...`);
        await new Promise(r => setTimeout(r, wait));
      }
    }
  }
  return false;
}

// ─── Check & Send Birthday Emails ───────────────────────────────────
async function checkBirthdays() {
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  const pattern = `%-${month}-${day}`;

  console.log(`\n🔍 Checking birthdays for ${month}/${day}...`);

  const birthdayUsers = db
    .prepare("SELECT * FROM users WHERE date_of_birth LIKE ?")
    .all(pattern);

  if (birthdayUsers.length === 0) {
    console.log('📭 No birthdays today.');
    return { found: 0, sent: 0 };
  }

  console.log(`🎉 Found ${birthdayUsers.length} birthday(s) today!`);
  let sent = 0;

  for (const user of birthdayUsers) {
    const success = await sendBirthdayEmail(user);
    if (success) sent++;
  }

  console.log(`📊 Summary: ${sent}/${birthdayUsers.length} emails sent successfully`);
  return { found: birthdayUsers.length, sent };
}

// ─── Cron Job: Every day at 7:00 AM ────────────────────────────────
cron.schedule('0 7 * * *', () => {
  console.log('\n⏰ 7:00 AM - Running daily birthday check...');
  checkBirthdays();
}, {
  timezone: "Africa/Lagos" // Adjust to your timezone
});

console.log('⏰ Cron job scheduled: Daily birthday check at 7:00 AM');

// ─── API Routes ─────────────────────────────────────────────────────

// GET all users
app.get('/api/users', (req, res) => {
  try {
    const users = db.prepare('SELECT * FROM users ORDER BY created_at DESC').all();
    res.json({ success: true, data: users });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST new user
app.post('/api/users', (req, res) => {
  const { username, email, date_of_birth } = req.body;

  // Validation
  if (!username || !email || !date_of_birth) {
    return res.status(400).json({
      success: false,
      message: 'All fields are required: username, email, date_of_birth',
    });
  }

  // Email format validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({
      success: false,
      message: 'Please provide a valid email address',
    });
  }

  try {
    const stmt = db.prepare(
      'INSERT INTO users (username, email, date_of_birth) VALUES (?, ?, ?)'
    );
    const result = stmt.run(username, email.toLowerCase(), date_of_birth);

    res.status(201).json({
      success: true,
      message: 'User added successfully! 🎉',
      data: { id: result.lastInsertRowid, username, email: email.toLowerCase(), date_of_birth },
    });
  } catch (error) {
    if (error.message.includes('UNIQUE constraint failed')) {
      return res.status(409).json({
        success: false,
        message: 'This email is already registered',
      });
    }
    res.status(500).json({ success: false, message: error.message });
  }
});

// DELETE user
app.delete('/api/users/:id', (req, res) => {
  try {
    const stmt = db.prepare('DELETE FROM users WHERE id = ?');
    const result = stmt.run(req.params.id);

    if (result.changes === 0) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.json({ success: true, message: 'User removed successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// PUT (Edit) user
app.use((req, res, next) => {
  console.log(`[INCOMING] ${req.method} ${req.url}`);
  next();
});
app.put('/api/users/:id', (req, res) => {
  const { username, email, date_of_birth } = req.body;

  if (!username || !email || !date_of_birth) {
    return res.status(400).json({
      success: false,
      message: 'All fields are required: username, email, date_of_birth',
    });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({
      success: false,
      message: 'Please provide a valid email address',
    });
  }

  try {
    const stmt = db.prepare(
      'UPDATE users SET username = ?, email = ?, date_of_birth = ? WHERE id = ?'
    );
    const result = stmt.run(username, email.toLowerCase(), date_of_birth, req.params.id);

    if (result.changes === 0) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.json({ success: true, message: 'Contact updated successfully ✏️' });
  } catch (error) {
    if (error.message.includes('UNIQUE constraint failed')) {
      return res.status(409).json({
        success: false,
        message: 'This email is already registered to another contact',
      });
    }
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST trigger manual birthday check (for testing)
app.post('/api/check-birthdays', async (req, res) => {
  try {
    const result = await checkBirthdays();
    if (result.found === 0) {
      res.json({ success: true, message: '📭 No birthdays today!' });
    } else {
      res.json({ success: true, message: `🎉 Found ${result.found} birthday(s) — ${result.sent} email(s) sent!` });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET email preview (renders the template for a given user)
app.get('/api/email-preview/:id', (req, res) => {
  try {
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    const html = getBirthdayEmailHTML(user.username, user.date_of_birth);
    res.send(html);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Serve frontend
app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ─── Start Server ───────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚀 Birthday Reminder App running at http://localhost:${PORT}`);
  console.log(`📧 Email configured for: ${process.env.GMAIL_USER || 'NOT SET'}\n`);
});
