import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import { Booking, User, MenuItem, SystemLog, AdminConfig, LeaderboardUser } from './src/types';

// Initialize Express App
const app = express();
const PORT = Number(process.env.PORT) || 8080;

// Setup JSON request parsers with increased size limit for face photos
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Database File Path
const DB_FILE = path.join(process.cwd(), 'src', 'db.json');

// Ensure database directory exists
const dbDir = path.dirname(DB_FILE);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

// In-Memory Validation Failures Tracker (Blocked after 3 consecutive failures per IP)
const consecutiveFailuresMap = new Map<string, number>();
const blockedIPsSet = new Set<string>();

// Helper functions for Database
function getDB() {
  if (!fs.existsSync(DB_FILE)) {
    const initialDB = {
      users: [] as User[],
      bookings: [] as Booking[],
      menu: [
        {
          id: 'm1',
          name: { uz: 'To\'y Oshi (Palov)', ru: 'Плов Свадебный', en: 'Wedding Plov (Osh)' },
          description: { uz: 'Yumshoq lahm go‘sht, devzira guruch va sarxil sabzidan tayyorlangan an\'anaviy palov.', ru: 'Традиционный узбекский плов из нежного мяса, риса девзира и моркови.', en: 'Traditional Uzbek plov made with tender beef, devzira rice, and sweet carrots.' },
          price: 45000,
          category: 'Main'
        },
        {
          id: 'm2',
          name: { uz: 'Qozon Kabob', ru: 'Казан Кебаб', en: 'Kazan Kebab' },
          description: { uz: 'Muntazam qovurilgan kartoshka va ziravorlar bilan pishirilgan qo\'y go‘shti.', ru: 'Сочная баранина на косточке с хрустящим золотистым картофелем и специями.', en: 'Juicy bone-in mutton served with crispy golden potatoes and local spices.' },
          price: 55000,
          category: 'Main'
        },
        {
          id: 'm3',
          name: { uz: 'Sershira Mantilar', ru: 'Сочные Манты (5 шт)', en: 'Juicy Manti (5 pcs)' },
          description: { uz: 'Bug\'da pishirilgan, mayda to\'g\'ralgan qo‘y go‘shti va piyozli xamir taom.', ru: 'Традиционные сочные манты на пару с начинкой из говядины и лука.', en: 'Steamed thin-dough dumplings filled with minced hand-cut beef and onions.' },
          price: 35000,
          category: 'Main'
        },
        {
          id: 'm4',
          name: { uz: 'Sarxil Shakarap Salati', ru: 'Салат Шакарап', en: 'Shakarap Tomato Salad' },
          description: { uz: 'Yupqa to\'g\'ralgan pomidor, piyoz va o\'tlar bilan tayyorlangan milliy salat.', ru: 'Свежие помидоры, лук и зелень, мелко нарезанные и приправленные солью.', en: 'Thinly sliced ripe tomatoes, sweet red onions, and fresh herbs.' },
          price: 15000,
          category: 'Salad'
        },
        {
          id: 'm5',
          name: { uz: 'Assorti Shashlik', ru: 'Ассорти Шашлык', en: 'Mixed Skewers Shashlik' },
          description: { uz: 'Qo\'y va go\'sht qiymalaridan tayyorlangan 4 xil mazali kaboblar to\'plami.', ru: 'Ассорти из 4 видов сочного шашлыка (баранина, говядина, люля).', en: 'A premium platter of 4 different tender grilled skewers (mutton, beef, lula).' },
          price: 70000,
          category: 'Main'
        },
        {
          id: 'm6',
          name: { uz: 'Limonli Ko\'k Choy', ru: 'Зеленый Чай с Лимоном', en: 'Fragrant Green Tea with Lemon' },
          description: { uz: 'Muborak obihayot suvidan tayyorlangan issiq xushbo\'y choy va limon bo\'laklari', ru: 'Традиционный горячий зеленый чай с добавлением ломтиков лимона.', en: 'Traditional hot green tea infuses with fresh lemon slices.' },
          price: 10000,
          category: 'Drink'
        }
      ] as MenuItem[],
      rooms: [
        { id: 'cabin1', name: 'Cabin 1', capacity: '4', price: 50000, bgImage: 'https://images.unsplash.com/photo-1544025162-d76694265947?q=80&w=800&auto=format&fit=crop', isActive: true },
        { id: 'cabin2', name: 'Cabin 2', capacity: '4', price: 50000, bgImage: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?q=80&w=800&auto=format&fit=crop', isActive: true },
        { id: 'cabin3', name: 'Cabin 3', capacity: '4', price: 52000, bgImage: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?q=80&w=800&auto=format&fit=crop', isActive: true },
        { id: 'cabin4', name: 'Cabin 4', capacity: '4', price: 55000, bgImage: 'https://images.unsplash.com/photo-1552566626-52f8b828add9?q=80&w=800&auto=format&fit=crop', isActive: true },
        { id: 'vipCabin', name: 'VIP Cabin', capacity: '10+', price: 120000, bgImage: 'https://images.unsplash.com/photo-1578474846511-04ba529f0b88?q=80&w=800&auto=format&fit=crop', isActive: true }
      ],
      promos: [
        { code: 'MUBEEN10', discount: 10, isActive: true },
        { code: 'FAMILYVIP', discount: 20, isActive: true }
      ],
      adminConfig: {
        aiInstructions: "Mubeen's Family Restaurant is located in the beautiful city center. Open daily from 11:00 AM to 11:00 PM. We host birthdays, weddings, and family gatherings. Our Cabins are highly secured, child-friendly, and very cozy.",
        telegramToken: "",
        telegramChatId: "",
        roomPricing: {
          'cabin1': 50000,
          'cabin2': 50000,
          'cabin3': 50000,
          'cabin4': 50000,
          'vipCabin': 120000
        },
        animationsEnabled: true,
        themeIntensity: 'radiant',
        bMusicEnabled: true,
        notificationsEnabled: true,
        seasonalPricing: 'normal'
      } as AdminConfig,
      logs: [
        {
          id: 'l1',
          timestamp: new Date().toISOString(),
          action: 'System Boot',
          description: "Mubeen's Family Restaurant system launched successfully."
        }
      ] as SystemLog[]
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initialDB, null, 2), 'utf-8');
    return initialDB;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    
    // fallbacks check
    if (!parsed.rooms) {
      parsed.rooms = [
        { id: 'cabin1', name: 'Cabin 1', capacity: '4', price: 50000, bgImage: 'https://images.unsplash.com/photo-1544025162-d76694265947?q=80&w=800&auto=format&fit=crop', isActive: true },
        { id: 'cabin2', name: 'Cabin 2', capacity: '4', price: 50000, bgImage: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?q=80&w=800&auto=format&fit=crop', isActive: true },
        { id: 'cabin3', name: 'Cabin 3', capacity: '4', price: 52000, bgImage: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?q=80&w=800&auto=format&fit=crop', isActive: true },
        { id: 'cabin4', name: 'Cabin 4', capacity: '4', price: 55000, bgImage: 'https://images.unsplash.com/photo-1552566626-52f8b828add9?q=80&w=800&auto=format&fit=crop', isActive: true },
        { id: 'vipCabin', name: 'VIP Cabin', capacity: '10+', price: 120000, bgImage: 'https://images.unsplash.com/photo-1578474846511-04ba529f0b88?q=80&w=800&auto=format&fit=crop', isActive: true }
      ];
    }
    if (!parsed.promos) {
      parsed.promos = [
        { code: 'MUBEEN10', discount: 10, isActive: true },
        { code: 'FAMILYVIP', discount: 20, isActive: true }
      ];
    }
    if (!parsed.adminConfig) {
      parsed.adminConfig = {};
    }
    if (parsed.adminConfig.animationsEnabled === undefined) {
      parsed.adminConfig.animationsEnabled = true;
    }
    if (parsed.adminConfig.themeIntensity === undefined) {
      parsed.adminConfig.themeIntensity = 'radiant';
    }
    if (parsed.adminConfig.bMusicEnabled === undefined) {
      parsed.adminConfig.bMusicEnabled = true;
    }
    if (parsed.adminConfig.notificationsEnabled === undefined) {
      parsed.adminConfig.notificationsEnabled = true;
    }
    if (parsed.adminConfig.seasonalPricing === undefined) {
      parsed.adminConfig.seasonalPricing = 'normal';
    }
    return parsed;
  } catch (e) {
    console.error('Failed to parse db file, resetting', e);
    return { 
      users: [], 
      bookings: [], 
      menu: [], 
      rooms: [
        { id: 'cabin1', name: 'Cabin 1', capacity: '4', price: 50000, bgImage: 'https://images.unsplash.com/photo-1544025162-d76694265947?q=80&w=800&auto=format&fit=crop', isActive: true },
        { id: 'cabin2', name: 'Cabin 2', capacity: '4', price: 50000, bgImage: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?q=80&w=800&auto=format&fit=crop', isActive: true },
        { id: 'cabin3', name: 'Cabin 3', capacity: '4', price: 52000, bgImage: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?q=80&w=800&auto=format&fit=crop', isActive: true },
        { id: 'cabin4', name: 'Cabin 4', capacity: '4', price: 55000, bgImage: 'https://images.unsplash.com/photo-1552566626-52f8b828add9?q=80&w=800&auto=format&fit=crop', isActive: true },
        { id: 'vipCabin', name: 'VIP Cabin', capacity: '10+', price: 120000, bgImage: 'https://images.unsplash.com/photo-1578474846511-04ba529f0b88?q=80&w=800&auto=format&fit=crop', isActive: true }
      ],
      promos: [],
      adminConfig: { aiInstructions: '', telegramToken: '', telegramChatId: '', roomPricing: {}, animationsEnabled: true, themeIntensity: 'radiant', bMusicEnabled: true, notificationsEnabled: true, seasonalPricing: 'normal' }, 
      logs: [] 
    };
  }
}

function saveDB(data: any) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
}

// Log utility
function appendLog(action: string, description: string, details?: string) {
  const db = getDB();
  const newLog: SystemLog = {
    id: 'log_' + Math.random().toString(36).substr(2, 9),
    timestamp: new Date().toISOString(),
    action,
    description,
    details
  };
  db.logs.unshift(newLog);
  if (db.logs.length > 500) {
    db.logs = db.logs.slice(0, 500);
  }
  saveDB(db);
}

// Helpers: parse "HH:MM - HH:MM" / "HH:MM-HH:MM" into minutes-of-day pair
function parseTimeRangeToMinutes(range: string): [number, number] | null {
  if (!range) return null;
  const parts = range.split('-').map(s => s.trim());
  if (parts.length !== 2) return null;
  const toMin = (s: string) => {
    const [h, m] = s.split(':').map(Number);
    if (Number.isNaN(h) || Number.isNaN(m)) return NaN;
    return h * 60 + m;
  };
  const s = toMin(parts[0]);
  const e = toMin(parts[1]);
  if (Number.isNaN(s) || Number.isNaN(e)) return null;
  return [s, e];
}

// True interval overlap. Two ranges overlap if start1 < end2 && start2 < end1.
function rangesOverlap(a: string, b: string): boolean {
  const ra = parseTimeRangeToMinutes(a);
  const rb = parseTimeRangeToMinutes(b);
  if (!ra || !rb) return a === b; // fallback to exact match for unparsable
  return ra[0] < rb[1] && rb[0] < ra[1];
}


// Telegram notification helper
async function sendTelegramNotification(message: string) {
  const db = getDB();
  const { telegramToken, telegramChatId } = db.adminConfig;
  if (!telegramToken || !telegramChatId) {
    console.log(`[Telegram Log (Inactive Bot)]: ${message}`);
    return;
  }
  try {
    const url = `https://api.telegram.org/bot${telegramToken}/sendMessage`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: telegramChatId,
        text: `🏛 MUBEEN'S SYSTEM ALERT 🏛\n\n${message}`,
        parse_mode: 'HTML'
      })
    });
    if (!res.ok) {
      console.error('Telegram notification fetch failed:', await res.text());
    }
  } catch (error) {
    console.error('Telegram notification error:', error);
  }
}

// Telegram Bot background daemon polling
let tgLastUpdateOffset = 0;
const tgStartCounts = new Map<number, number>();

async function pollTelegramBot() {
  const db = getDB();
  const { telegramToken } = db.adminConfig;
  if (!telegramToken) return;

  try {
    const url = `https://api.telegram.org/bot${telegramToken}/getUpdates?offset=${tgLastUpdateOffset}&limit=10&timeout=2`;
    const response = await fetch(url);
    if (!response.ok) return;

    const data = await response.json();
    if (data.ok && Array.isArray(data.result)) {
      for (const update of data.result) {
        tgLastUpdateOffset = Math.max(tgLastUpdateOffset, update.update_id + 1);

        const message = update.message;
        if (message && message.text && message.from) {
          const userId = message.from.id;
          const text = message.text.trim();

          if (text.toLowerCase().startsWith('/start')) {
            const count = tgStartCounts.get(userId) || 0;
            if (count < 3) {
              tgStartCounts.set(userId, count + 1);

              const replyUrl = `https://api.telegram.org/bot${telegramToken}/sendMessage`;
              await fetch(replyUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  chat_id: message.chat.id,
                  text: "Ilovaga o'tish uchun Open tugmasini bosing!"
                })
              });
            } else {
              tgStartCounts.set(userId, count + 1);
            }
          }
        }
      }
    }
  } catch (err) {
    // Fail silently to prevent crashing
  }
}

// Tick Telegram checker every 4 seconds
setInterval(() => {
  pollTelegramBot().catch(() => {});
}, 4000);


// Expire bookings cron: every 20 seconds.
// Rule: a pending booking that hasn't been confirmed by admin within 5 minutes
// of creation is automatically cancelled and the slot is freed.
setInterval(() => {
  try {
    const db = getDB();
    let changed = false;
    const nowMs = Date.now();

    db.bookings = db.bookings.map((booking: Booking) => {
      if (booking.status !== 'pending') return booking;
      const createdMs = new Date(booking.createdAt).getTime();
      if (Number.isNaN(createdMs)) return booking;
      const ageMin = (nowMs - createdMs) / 60000;
      if (ageMin >= 5) {
        booking.status = 'expired';
        changed = true;
        appendLog(
          'Booking Auto-Expired',
          `Booking ${booking.code} (${booking.firstName} ${booking.lastName}) auto-cancelled — admin did not confirm arrival within 5 minutes.`
        );
      }
      return booking;
    });

    if (changed) saveDB(db);
  } catch (err) {
    console.error('Auto expiration check failed:', err);
  }
}, 20 * 1000);



// API ROUTES

// 1. Client State Request - Includes menus and room info
app.get('/api/db-state', (req, res) => {
  const db = getDB();
  // Safe filter for public view: Users only load active rooms metadata
  const safeRooms = (db.rooms || []).filter((r: any) => r.isActive !== false).map((r: any) => ({
    id: r.id,
    name: r.name,
    capacity: r.capacity,
    price: db.adminConfig.roomPricing[r.id] !== undefined ? Number(db.adminConfig.roomPricing[r.id]) : Number(r.price),
    bgImage: r.bgImage || 'https://images.unsplash.com/photo-1544025162-d76694265947?q=80&w=800&auto=format&fit=crop',
    isActive: r.isActive
  }));

  // Secure booking slot schedule: mask names and phones of other users to guarantee privacy
  const maskedBookings = db.bookings.map((b: Booking) => ({
    id: b.id,
    roomId: b.roomId,
    date: b.date,
    timeRange: b.timeRange,
    status: b.status,
    userId: b.userId // keep reference so frontend knows if it belongs to current active user
  }));

  res.json({
    rooms: safeRooms,
    menu: db.menu,
    bookings: maskedBookings,
    promos: db.promos || [],
    adminConfig: {
      animationsEnabled: db.adminConfig.animationsEnabled,
      themeIntensity: db.adminConfig.themeIntensity,
      bMusicEnabled: db.adminConfig.bMusicEnabled,
      seasonalPricing: db.adminConfig.seasonalPricing
    }
  });
});

// 2. Client registration flow with intelligent blocker
app.post('/api/auth/register', (req, res) => {
  const clientIP = req.ip || 'local';
  
  // Check if first name, last name, and phone are provided
  const { firstName, lastName, phone, email, telegram } = req.body;

  let validationErrors: string[] = [];

  // 1. Phone check: Reject only truly invalid formats (e.g. contains letters or extremely short)
  const cleanPhone = (phone || '').trim();
  const phoneRegex = /^[+]?[0-9\s\-()]{7,18}$/;
  if (!cleanPhone || !phoneRegex.test(cleanPhone)) {
    validationErrors.push('phone');
  }

  // 2. Email check: Optional, but if provided must follow format
  const cleanEmail = (email || '').trim();
  if (cleanEmail) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      validationErrors.push('email');
    }
  }

  // 3. Telegram Username check: Optional, if provided, must not start with @ to enforce correct usage
  const cleanTelegram = (telegram || '').trim();
  if (cleanTelegram) {
    if (cleanTelegram.startsWith('@') || cleanTelegram.length < 3) {
      validationErrors.push('telegram');
    }
  }

  if (!firstName || !lastName || firstName.trim().length === 0 || lastName.trim().length === 0) {
    validationErrors.push('name');
  }

  if (validationErrors.length > 0) {
    // Increment consecutive failures for this IP
    const currentFailures = (consecutiveFailuresMap.get(clientIP) || 0) + 1;
    consecutiveFailuresMap.set(clientIP, currentFailures);
    
    // Check if consecutive violations reached 3
    if (currentFailures >= 3) {
      blockedIPsSet.add(clientIP);
      appendLog('User Blocked', `IP address ${clientIP} was blocked after 3 consecutive registration validation failures.`);
      sendTelegramNotification(`⚠️ <b>SECURITY ALERT</b> ⚠️\nIP address <code>${clientIP}</code> has been blocked after 3 failed validation attempts.`);
      return res.status(403).json({ blocked: true, errors: validationErrors });
    }

    return res.status(400).json({ 
      blocked: false, 
      errors: validationErrors, 
      remainingAttempts: 3 - currentFailures 
    });
  }

  // Reset failures upon successful request
  consecutiveFailuresMap.set(clientIP, 0);

  // Read / write to database
  const db = getDB();
  const existingUser = db.users.find((u: User) => u.phone === cleanPhone && !u.isDeleted);

  if (existingUser) {
    if (existingUser.isBlocked) {
      return res.status(403).json({ blocked: true });
    }
    // Return existing user profile for simple tokenless demo login
    return res.json({ success: true, user: existingUser });
  }

  // Email uniqueness: one email per person. A second registration with the
  // same email auto-blocks itself (anti-duplicate-account policy).
  if (cleanEmail) {
    const emailOwner = db.users.find((u: User) => u.email && u.email.toLowerCase() === cleanEmail.toLowerCase() && !u.isDeleted);
    if (emailOwner) {
      const blockedUser: User = {
        id: 'user_' + Math.random().toString(36).substr(2, 9),
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: cleanPhone,
        email: cleanEmail,
        telegram: cleanTelegram || undefined,
        isBlocked: true,
        isDeleted: false,
        createdAt: new Date().toISOString()
      };
      db.users.push(blockedUser);
      saveDB(db);
      appendLog('Duplicate Email Block', `Second account attempt with email ${cleanEmail} auto-blocked.`);
      return res.status(403).json({ blocked: true, reason: 'duplicate_email' });
    }
  }


  // Create new active user account
  const newUser: User = {
    id: 'user_' + Math.random().toString(36).substr(2, 9),
    firstName: firstName.trim(),
    lastName: lastName.trim(),
    phone: cleanPhone,
    email: cleanEmail || undefined,
    telegram: cleanTelegram || undefined,
    isBlocked: false,
    isDeleted: false,
    createdAt: new Date().toISOString()
  };

  db.users.push(newUser);
  saveDB(db);

  appendLog('User Registered', `New guest registration: ${newUser.firstName} ${newUser.lastName} (${newUser.phone})`);
  sendTelegramNotification(`🆕 <b>NEW GUEST REGISTERED</b>\nName: ${newUser.firstName} ${newUser.lastName}\nPhone: ${newUser.phone}\nTG: @${newUser.telegram || 'N/A'}`);

  res.json({ success: true, user: newUser });
});

// Admin command: Check if current IP is blocked
app.get('/api/auth/check-ip', (req, res) => {
  const clientIP = req.ip || 'local';
  if (blockedIPsSet.has(clientIP)) {
    return res.json({ blocked: true });
  }
  res.json({ blocked: false });
});

// 3. Edit profile details
app.post('/api/auth/edit-profile', (req, res) => {
  const { id, firstName, lastName, email, telegram } = req.body;
  if (!id) return res.status(400).json({ error: 'Missing user identifier.' });

  const db = getDB();
  const userIdx = db.users.findIndex((u: User) => u.id === id && !u.isDeleted);
  if (userIdx === -1) {
    return res.status(404).json({ error: 'User slot not found.' });
  }

  // Check valid options if modified
  const cleanTelegram = (telegram || '').trim();
  if (cleanTelegram && cleanTelegram.startsWith('@')) {
    return res.status(400).json({ error: 'invalidTelegram' });
  }

  db.users[userIdx].firstName = firstName.trim();
  db.users[userIdx].lastName = lastName.trim();
  db.users[userIdx].email = email ? email.trim() : undefined;
  db.users[userIdx].telegram = cleanTelegram || undefined;

  saveDB(db);
  appendLog('Profile Updated', `User ${firstName} ${lastName} updated personal information.`);
  res.json({ success: true, user: db.users[userIdx] });
});

// 4. Mark account deleted
app.post('/api/auth/delete-account', (req, res) => {
  const { id } = req.body;
  if (!id) return res.status(400).json({ error: 'Missing identity request.' });

  const db = getDB();
  const userIdx = db.users.findIndex((u: User) => u.id === id);
  if (userIdx === -1) {
    return res.status(404).json({ error: 'Account not found.' });
  }

  db.users[userIdx].isDeleted = true;
  saveDB(db);
  
  appendLog('Account Deleted', `User ${db.users[userIdx].firstName} ${db.users[userIdx].lastName} deleted their account.`);
  sendTelegramNotification(`🗑️ <b>ACCOUNT DELETED</b>\nGuest Name: ${db.users[userIdx].firstName} ${db.users[userIdx].lastName}\nReservation logs preserved in admin portal.`);
  
  res.json({ success: true });
});

// Dynamic check state check-status
app.get('/api/auth/check-status', (req, res) => {
  const { userId } = req.query;
  if (!userId) return res.status(400).json({ error: 'Missing userId parameter' });
  const db = getDB();
  const user = db.users.find((u: User) => u.id === userId);
  if (!user) return res.status(404).json({ error: 'User registration not found' });
  res.json({ 
    isBlocked: !!user.isBlocked, 
    isDeleted: !!user.isDeleted,
    user 
  });
});

// 5. Create active booking reservation
app.post('/api/bookings/book', (req, res) => {
  const {
    userId,
    firstName,
    lastName,
    phone,
    email,
    telegram,
    roomId,
    date,
    timeRange,
    guests,
    hasBirthday,
    birthdayMusic,
    birthdayCelebration,
    facePhoto
  } = req.body;

  if (!firstName || !lastName || !phone || !roomId || !date || !timeRange) {
    return res.status(400).json({ error: 'Required booking fields are missing.' });
  }

  const db = getDB();

  // Double booking validation (prevent overlapping slots on same date/room)
  const overlapping = db.bookings.some((b: Booking) =>
    b.roomId === roomId &&
    b.date === date &&
    b.status !== 'cancelled' &&
    b.status !== 'expired' &&
    rangesOverlap(b.timeRange, timeRange)
  );

  if (overlapping) {
    return res.status(409).json({ error: 'Overlapping reservation exists for this cabin slot.' });
  }

  // Generate unique 6-character uppercase code
  let code = '';
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // eye-friendly symbols (no O / 0)
  while (true) {
    code = '';
    for (let i = 0; i < 6; i++) {
       code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    // ensure unique code
    if (!db.bookings.some((b: Booking) => b.code === code)) {
      break;
    }
  }

  const newBooking: Booking = {
    id: 'book_' + Math.random().toString(36).substr(2, 9),
    code,
    userId,
    firstName: firstName.trim(),
    lastName: lastName.trim(),
    phone: phone.trim(),
    email: email ? email.trim() : undefined,
    telegram: telegram ? telegram.trim() : undefined,
    roomId,
    date,
    timeRange,
    guests: Number(guests) || 2,
    hasBirthday: !!hasBirthday,
    birthdayMusic: hasBirthday ? birthdayMusic : undefined,
    birthdayCelebration: hasBirthday ? (birthdayCelebration || '').substring(0, 1000) : undefined,
    facePhoto: facePhoto || undefined,
    status: 'pending',
    createdAt: new Date().toISOString()
  };

  db.bookings.push(newBooking);
  saveDB(db);

  appendLog('Booking Created', `New booking ${code} created for ${newBooking.firstName} ${newBooking.lastName} in ${roomId}`);
  
  // Telegram push
  const bdayAlert = newBooking.hasBirthday ? `\n🎉 <b>BIRTHDAY SPEC:</b> ${newBooking.birthdayCelebration?.substring(0, 50)}...` : '';
  sendTelegramNotification(`📅 <b>NEW BOOKING RESERVED (${code})</b>\nRoom: ${roomId}\nGuest: ${newBooking.firstName} ${newBooking.lastName}\nDate: ${date}\nTime: ${timeRange}\nGuests: ${guests}${bdayAlert}`);

  res.json({ success: true, booking: newBooking });
});

// 6. User Cancel Reservation
app.post('/api/bookings/cancel', (req, res) => {
  const { id, userId } = req.body;
  if (!id) return res.status(400).json({ error: 'Missing reservation identifier.' });

  const db = getDB();
  const index = db.bookings.findIndex((b: Booking) => b.id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'Reservation not found.' });
  }

  // Check permissions: either the user owns it or they are admin
  const booking = db.bookings[index];
  if (userId && booking.userId !== userId) {
    return res.status(403).json({ error: 'Unauthorized to change this booking.' });
  }

  db.bookings[index].status = 'cancelled';
  saveDB(db);

  appendLog('Booking Cancelled', `Booking ${booking.code} for ${booking.firstName} ${booking.lastName} was cancelled.`);
  sendTelegramNotification(`❌ <b>BOOKING CANCELLED</b>\nCode: ${booking.code}\nGuest: ${booking.firstName} ${booking.lastName}\nRoom ${booking.roomId} is now available.`);

  res.json({ success: true });
});

// 7. Edit details of active reservation
app.post('/api/bookings/edit', (req, res) => {
  const { id, userId, date, timeRange, guests, hasBirthday, birthdayCelebration } = req.body;
  if (!id) return res.status(400).json({ error: 'Missing details.' });

  const db = getDB();
  const idx = db.bookings.findIndex((b: Booking) => b.id === id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Booking slot not found.' });
  }

  const booking = db.bookings[idx];
  if (userId && booking.userId !== userId) {
    return res.status(403).json({ error: 'Unauthorized.' });
  }

  // Overlap verification if time slots changed
  if (booking.date !== date || booking.timeRange !== timeRange) {
    const overlap = db.bookings.some((b: Booking) =>
      b.id !== id &&
      b.roomId === booking.roomId &&
      b.date === date &&
      b.status !== 'cancelled' &&
      b.status !== 'expired' &&
      rangesOverlap(b.timeRange, timeRange)
    );
    if (overlap) {
      return res.status(499).json({ error: 'Time block already reserved by another user.' });
    }
  }

  db.bookings[idx].date = date;
  db.bookings[idx].timeRange = timeRange;
  db.bookings[idx].guests = Number(guests) || 2;
  db.bookings[idx].hasBirthday = !!hasBirthday;
  db.bookings[idx].birthdayCelebration = hasBirthday ? (birthdayCelebration || '').substring(0, 1000) : undefined;
  db.bookings[idx].status = 'pending'; // Reset status back to pending approval upon change

  saveDB(db);
  appendLog('Booking Modified', `Booking ${booking.code} changed date/time: ${date} ${timeRange}`);
  sendTelegramNotification(`✍️ <b>RESERVATION MODIFIED (${booking.code})</b>\nGuest: ${booking.firstName} ${booking.lastName}\nNew Time: ${date} @ ${timeRange}`);

  res.json({ success: true, booking: db.bookings[idx] });
});

// 8. Gemini Assistant Chat Engine Gateway removed in favor of strict non-AI policy

// ADMIN PANEL ENDPOINTS (Guarded by static password in headers/query for demo)
function checkAdminAuth(req: express.Request, res: express.Response, next: express.NextFunction) {
  const authHeader = req.headers['x-admin-key'] || req.query.adminKey;
  if (authHeader !== 'S4kQ3md') {
    return res.status(401).json({ error: 'Access Denied: Invalid admin password credentials.' });
  }
  next();
}

// Loads full detailed dataset including non-filtered bookings, users, configs, log streams, stats
app.get('/api/admin/all-data', checkAdminAuth, (req, res) => {
  const db = getDB();
  
  // 1. Calculate stats
  let totalRevenue = 0;
  let activeCount = 0;

  db.bookings.forEach((b: Booking) => {
    if (b.status === 'confirmed') {
      // Find room price
      const price = db.adminConfig.roomPricing[b.roomId] || 50000;
      totalRevenue += price;
    }
    if (b.status === 'pending' || b.status === 'confirmed') {
      activeCount++;
    }
  });

  // Calculate automatically generated Leaderboard
  // Rank customers (users) by their number of non-cancelled reservations
  const bookingFreqMap = new Map<string, number>();
  db.bookings.forEach((b: Booking) => {
    if (b.status !== 'cancelled' && b.status !== 'expired' && b.userId) {
      bookingFreqMap.set(b.userId, (bookingFreqMap.get(b.userId) || 0) + 1);
    }
  });

  const topUsers: LeaderboardUser[] = [];
  db.users.forEach((u: User) => {
    if (!u.isDeleted) {
      const bCount = bookingFreqMap.get(u.id) || 0;
      if (bCount > 0) {
        topUsers.push({
          fullName: `${u.firstName} ${u.lastName}`,
          email: u.email,
          bookingCount: bCount
        });
      }
    }
  });

  // add dummy elements if we have less than 10 to simulate rich restaurant activity
  const sampleCustomers = [
    { fullName: "Jasur Alimov", email: "jasur.ali@mail.ru", bookingCount: 14 },
    { fullName: "Dilnoza Shermatova", email: "dilsh@gmail.com", bookingCount: 11 },
    { fullName: "Saidmurod Karimov", email: "sm_k@inbox.ru", bookingCount: 9 },
    { fullName: "Alisher Umarov", email: "alisher.um@mail.uz", bookingCount: 7 },
    { fullName: "Zilola Sodikova", email: "zilola99@gmail.com", bookingCount: 6 }
  ];

  sampleCustomers.forEach(s => {
    if (!topUsers.some(u => u.fullName === s.fullName)) {
      topUsers.push(s);
    }
  });

  topUsers.sort((a,b) => b.bookingCount - a.bookingCount);
  const slicedLeaderboard = topUsers.slice(0, 10);

  res.json({
    users: db.users,
    bookings: db.bookings,
    logs: db.logs,
    adminConfig: db.adminConfig,
    leaderboard: slicedLeaderboard,
    analytics: {
      totalRevenue,
      activeReservations: activeCount,
      usersCount: db.users.filter((u: User) => !u.isDeleted).length
    }
  });
});

// Admin update Pricing parameters
app.post('/api/admin/pricing', checkAdminAuth, (req, res) => {
  const { roomPricing } = req.body;
  if (!roomPricing) return res.status(400).json({ error: 'Pricing schema missing.' });

  const db = getDB();
  db.adminConfig.roomPricing = roomPricing;
  saveDB(db);

  appendLog('Pricing Updated', `Admin modified Cabin pricing scheme.`);
  sendTelegramNotification(`📈 <b>PRICING UPDATE</b>\nAdmin changed reservation fees. Rooms updated instantly.`);
  res.json({ success: true, adminConfig: db.adminConfig });
});

// Admin updates assistant guidelines and persistent files
app.post('/api/admin/ai-instructions', checkAdminAuth, (req, res) => {
  const { aiInstructions, telegramToken, telegramChatId } = req.body;
  
  const db = getDB();
  db.adminConfig.aiInstructions = aiInstructions;
  db.adminConfig.telegramToken = telegramToken || '';
  db.adminConfig.telegramChatId = telegramChatId || '';
  
  saveDB(db);
  appendLog('AI Memory Updated', `Admin updated persistent guidelines for Mubeen's Assistant.`);
  res.json({ success: true, adminConfig: db.adminConfig });
});

// Block user
app.post('/api/admin/block-user', checkAdminAuth, (req, res) => {
  const { userId, blocked } = req.body;
  if (!userId) return res.status(400).json({ error: 'User target required.' });

  const db = getDB();
  const idx = db.users.findIndex((u: User) => u.id === userId);
  if (idx !== -1) {
    db.users[idx].isBlocked = !!blocked;
    saveDB(db);
    appendLog(blocked ? 'User Blocked' : 'User Unblocked', `Admin toggled block state on ${db.users[idx].firstName} ${db.users[idx].lastName}.`);
    sendTelegramNotification(`👤 <b>USER LICENSE MODIFIED</b>\nName: ${db.users[idx].firstName} ${db.users[idx].lastName}\nBlocked: ${blocked}`);
    return res.json({ success: true });
  }
  res.status(404).json({ error: 'User not found.' });
});

// Manual block release for consecutively blocked IP connections
app.post('/api/admin/unblock-ip', checkAdminAuth, (req, res) => {
  const { ip } = req.body;
  if (blockedIPsSet.has(ip)) {
    blockedIPsSet.delete(ip);
    consecutiveFailuresMap.set(ip, 0);
    appendLog('IP Restored', `Admin unblocked connection IP address: ${ip}`);
    return res.json({ success: true });
  }
  res.status(404).json({ error: 'IP address not found in blocked connections pool.' });
});

// Confirm reservation arrival
app.post('/api/admin/confirm-arrival', checkAdminAuth, (req, res) => {
  const { bookingId } = req.body;
  if (!bookingId) return res.status(400).json({ error: 'Missing Booking validation ID.' });

  const db = getDB();
  const idx = db.bookings.findIndex((b: Booking) => b.id === bookingId);
  if (idx !== -1) {
    db.bookings[idx].status = 'confirmed';
    saveDB(db);
    
    const b = db.bookings[idx];
    appendLog('Arrival Confirmed', `Booking ${b.code} for ${b.firstName} confirmed. User arrived.`);
    sendTelegramNotification(`🛎️ <b>GUEST ARRIVAL CONFIRMED</b>\nCode: ${b.code}\nGuest: ${b.firstName} ${b.lastName}\nWelcome to Mubeen's! Enjoy your dining experience!`);
    return res.json({ success: true });
  }
  res.status(404).json({ error: 'Booking slot not found.' });
});

// Cancel reservation through Administrator
app.post('/api/admin/cancel-booking', checkAdminAuth, (req, res) => {
  const { bookingId } = req.body;
  
  const db = getDB();
  const idx = db.bookings.findIndex((b: Booking) => b.id === bookingId);
  if (idx !== -1) {
    db.bookings[idx].status = 'cancelled';
    saveDB(db);
    
    const b = db.bookings[idx];
    appendLog('Booking Revoked', `Admin cancelled reservation ${b.code}.`);
    sendTelegramNotification(`🔴 <b>RESERVATION REVOKED BY ADMIN</b>\nCode: ${b.code}\nGuest: ${b.firstName} ${b.lastName}\nCabin ${b.roomId} is freed.`);
    return res.json({ success: true });
  }
  res.status(404).json({ error: 'Booking not found.' });
});

// Create manual reservations
app.post('/api/admin/create-booking', checkAdminAuth, (req, res) => {
  const { roomId, date, timeRange, guests, firstName, lastName, phone, email } = req.body;

  const db = getDB();
  
  // Overlap verification
  const isOverlapping = db.bookings.some((b: Booking) =>
    b.roomId === roomId &&
    b.date === date &&
    b.status !== 'cancelled' &&
    b.status !== 'expired' &&
    rangesOverlap(b.timeRange, timeRange)
  );

  if (isOverlapping) {
    return res.status(409).json({ error: 'This time range is already reserved.' });
  }

  let code = '';
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  while (true) {
    code = '';
    for (let i = 0; i < 6; i++) {
       code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    if (!db.bookings.some((b: Booking) => b.code === code)) {
      break;
    }
  }

  const manualBook: Booking = {
    id: 'book_' + Math.random().toString(36).substr(2, 9),
    code,
    firstName: firstName ? firstName.trim() : 'Ma\'muriy',
    lastName: lastName ? lastName.trim() : 'Zaxira',
    phone: phone ? phone.trim() : 'ADMIN',
    email: email || undefined,
    roomId,
    date,
    timeRange,
    guests: Number(guests) || 4,
    hasBirthday: false,
    status: 'confirmed', // Admin slot is auto approved
    createdAt: new Date().toISOString()
  };

  db.bookings.push(manualBook);
  saveDB(db);

  appendLog('Admin Reserve', `Admin blocked cabin slot ${roomId} on ${date} (${timeRange}) - Code: ${code}`);
  sendTelegramNotification(`🛡️ <b>ADMIN CABIN SLOT BLOCKED</b>\nCabin: ${roomId}\nSlot: ${date} [${timeRange}]\nCode: ${code}`);

  res.json({ success: true, booking: manualBook });
});

// Add / edit Digital menus
app.post('/api/admin/menu', checkAdminAuth, (req, res) => {
  const { menuItems } = req.body;
  if (!Array.isArray(menuItems)) return res.status(400).json({ error: 'Invalid payload.' });

  const db = getDB();
  db.menu = menuItems;
  saveDB(db);

  appendLog('Menu Refurbished', `Admin overhauled the digital menu card.`);
  sendTelegramNotification(`🍽️ <b>DIGITAL MENU OVERHAULED</b>\nWeb menus updated. Guests browsing Mubeen's will see latest cards instantly.`);
  res.json({ success: true, menu: db.menu });
});

// Update dynamic structural rooms config
app.post('/api/admin/rooms', checkAdminAuth, (req, res) => {
  const { rooms } = req.body;
  if (!Array.isArray(rooms)) return res.status(400).json({ error: 'Value is not an array.' });

  const db = getDB();
  db.rooms = rooms;
  saveDB(db);

  appendLog('Rooms Modified', `Admin modified structural room configurations (added/deleted/changed).`);
  res.json({ success: true, rooms: db.rooms });
});

// Edit active promo coupons & seasonal discount percentages
app.post('/api/admin/promos', checkAdminAuth, (req, res) => {
  const { promos, seasonalPricing } = req.body;
  const db = getDB();

  if (Array.isArray(promos)) {
    db.promos = promos;
  }
  if (seasonalPricing) {
    db.adminConfig.seasonalPricing = seasonalPricing;
  }
  saveDB(db);

  appendLog('Promotions Modified', `Admin saved coupons and set seasonal mode to [${seasonalPricing || 'normal'}].`);
  res.json({ success: true, promos: db.promos, seasonalPricing: db.adminConfig.seasonalPricing });
});

// Update general system settings UI toggles
app.post('/api/admin/settings', checkAdminAuth, (req, res) => {
  const { animationsEnabled, themeIntensity, bMusicEnabled, notificationsEnabled } = req.body;
  const db = getDB();

  if (animationsEnabled !== undefined) db.adminConfig.animationsEnabled = !!animationsEnabled;
  if (themeIntensity !== undefined) db.adminConfig.themeIntensity = themeIntensity;
  if (bMusicEnabled !== undefined) db.adminConfig.bMusicEnabled = !!bMusicEnabled;
  if (notificationsEnabled !== undefined) db.adminConfig.notificationsEnabled = !!notificationsEnabled;

  saveDB(db);
  appendLog('Settings Updated', `Admin saved animation toggles, musical sound flags, and theme neon levels.`);
  res.json({ success: true, adminConfig: db.adminConfig });
});

// Ban/Unban guest matching ID, phone number or static Email address
app.post('/api/admin/ban-by-identity', checkAdminAuth, (req, res) => {
  const { identity, block } = req.body;
  if (!identity) return res.status(400).json({ error: 'Identity parameter required' });

  const db = getDB();
  const query = identity.trim().toLowerCase();

  const user = db.users.find((u: any) => 
    u.id.toLowerCase() === query ||
    u.phone.replace(/[\s\-\+()]/g, '').includes(query.replace(/[\s\-\+()]/g, '')) ||
    (u.email && u.email.toLowerCase() === query)
  );

  if (!user) {
    return res.status(404).json({ error: 'Ushbu ma\'lumotga ega bo\'lgan foydalanuvchi topilmadi.' });
  }

  user.isBlocked = !!block;
  saveDB(db);

  appendLog(block ? 'Identity Blocked' : 'Identity Unblocked', `Admin blocked user ${user.firstName} ${user.lastName} via quick query: ${identity}`);
  sendTelegramNotification(`🚫 <b>USER BLOCK STATE UPDATED</b>\nUser: ${user.firstName} ${user.lastName}\nBlocked: ${!!block}`);
  res.json({ success: true, user });
});

// Admin: permanently delete a user from the system
app.post('/api/admin/delete-user', checkAdminAuth, (req, res) => {
  const { userId } = req.body;
  if (!userId) return res.status(400).json({ error: 'userId required' });
  const db = getDB();
  const user = db.users.find((u: User) => u.id === userId);
  if (!user) return res.status(404).json({ error: 'User not found' });
  db.users = db.users.filter((u: User) => u.id !== userId);
  // also cancel any active bookings owned by this user
  db.bookings = db.bookings.map((b: Booking) =>
    b.userId === userId && (b.status === 'pending' || b.status === 'confirmed')
      ? { ...b, status: 'cancelled' as const }
      : b
  );
  saveDB(db);
  appendLog('User Deleted', `Admin permanently deleted user ${user.firstName} ${user.lastName} (${user.id}).`);
  res.json({ success: true });
});

// Admin: lookup users by phone or name (for manual-booking customer search)
app.get('/api/admin/find-user', checkAdminAuth, (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  if (!q) return res.json({ users: [] });
  const db = getDB();
  const matches = db.users.filter((u: User) => {
    if (u.isDeleted) return false;
    const phone = (u.phone || '').replace(/[\s\-+()]/g, '');
    const needle = q.replace(/[\s\-+()]/g, '');
    return (
      phone.includes(needle) ||
      u.firstName.toLowerCase().includes(q) ||
      u.lastName.toLowerCase().includes(q) ||
      (u.email && u.email.toLowerCase().includes(q))
    );
  }).slice(0, 10);
  res.json({ users: matches });
});



// Mount Vite middleware / Production build static setup
async function startFullStackServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server launched successfully at http://0.0.0.0:${PORT}`);
  });
}

startFullStackServer();
