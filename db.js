const crypto = require('crypto');
const { connect } = require('@tursodatabase/serverless');

const url = process.env.TURSO_DATABASE_URL;
if (!url) throw new Error('TURSO_DATABASE_URL is not set');

const db = connect({
  url,
  authToken: process.env.TURSO_AUTH_TOKEN
});

async function initDb() {
  await db.batch([
    `CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT,
      category TEXT,
      description TEXT,
      demo_url TEXT,
      image_url TEXT,
      tech TEXT,
      is_featured INTEGER DEFAULT 0,
      created_at TEXT
    )`,
    `CREATE TABLE IF NOT EXISTS services (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT,
      description TEXT,
      icon TEXT DEFAULT '💻',
      created_at TEXT
    )`,
    `CREATE TABLE IF NOT EXISTS pricing (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      package_name TEXT,
      price_ugx TEXT,
      features TEXT,
      created_at TEXT
    )`,
    `CREATE TABLE IF NOT EXISTS testimonials (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      client_name TEXT,
      role TEXT,
      quote TEXT,
      rating INTEGER DEFAULT 5,
      created_at TEXT
    )`,
    `CREATE TABLE IF NOT EXISTS leads (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT,
      phone TEXT,
      email TEXT,
      business_type TEXT,
      budget TEXT,
      message TEXT,
      status TEXT DEFAULT 'new',
      created_at TEXT
    )`,
    `CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE,
      password_hash TEXT
    )`
  ]);

  const adminEmail = 'zedpowerinternet@gmail.com';
  const existing = await (await db.prepare('SELECT id FROM admins WHERE email = ?')).get([adminEmail]);
  if (!existing) {
    const hash = crypto.scryptSync('admin123', 'salt', 64).toString('hex');
    await (await db.prepare('INSERT INTO admins (email, password_hash) VALUES (?, ?)')).run([adminEmail, hash]);
    console.log('[seed] admin created (admin123)');
  }

  const pCount = await (await db.prepare('SELECT COUNT(*) as c FROM projects')).get();
  if (pCount.c === 0) {
    const projects = [
      ['Uganda Car Dealers Portal', 'Car Dealership', 'Full car import & bond dealership site with USD/UGX pricing, Stock IDs, filters, WhatsApp inquiry, How to Buy, FAQ, Reviews & Admin panel.', 'https://car-dealers-wm97.onrender.com', 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=800', 'Node.js, Express, Turso SQLite, HTML/CSS/JS', 1],
      ['Uganda E-Commerce Shop', 'Online Store', 'LetaCart-style mobile e-commerce store with product variations, cart, Cash on Delivery, Mobile Money instructions, WhatsApp orders & Admin product manager.', 'https://uganda-shop.onrender.com', 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=800', 'Node.js, Express, Turso SQLite, HTML/CSS/JS', 1],
      ['Community NGO Website', 'NGO / Community', 'Community foundation portal with programs, funding progress bars, announcements, Mobile Money donations, volunteer inquiries & Admin panel.', 'https://community-ngo.onrender.com', 'https://images.unsplash.com/photo-1559027615-cd4628902d4a?w=800', 'Node.js, Express, Turso SQLite, HTML/CSS/JS', 1],
      ['Rubaare Secondary School Portal', 'School Portal', 'Professional Ugandan school portal with Term fees table (Day/Boarding UGX), notice board, term programme news, admissions inquiry form & Admin panel.', 'https://school-portal-1275.onrender.com', 'https://images.unsplash.com/photo-1580582932707-520aed937b7b?w=800', 'Node.js, Express, Turso SQLite, HTML/CSS/JS', 1],
      ['Uganda News & Blog Platform', 'News / Blog', 'Modern mobile news site with breaking ticker, categories, search, comments, related stories, view counters & Admin publishing panel.', 'https://uganda-news.onrender.com', 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=800', 'Node.js, Express, Turso SQLite, HTML/CSS/JS', 1],
      ['Sports Betting Analysis Site', 'Sports / Data', 'Multi-sport data analysis site with implied probabilities, Poisson score heatmap, real odds integration, sport filters & scheduled sync.', 'https://betting-site-31gq.onrender.com', 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=800', 'Node.js, Express, SportDB API, SQLite, HTML/CSS/JS', 0]
    ];
    const ins = await db.prepare('INSERT INTO projects (title, category, description, demo_url, image_url, tech, is_featured, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    for (const p of projects) await ins.run([...p, new Date().toISOString()]);
    console.log('[seed] projects inserted:', projects.length);
  }

  const sCount = await (await db.prepare('SELECT COUNT(*) as c FROM services')).get();
  if (sCount.c === 0) {
    const services = [
      ['E-Commerce & Online Shops', 'Sell products online with cart, Mobile Money instructions, Cash on Delivery, WhatsApp ordering, and an admin panel to manage stock.', '🛒'],
      ['Car Dealership & Import Portals', 'List vehicles with USD/UGX prices, Stock IDs, Duty Paid/CIF badges, search filters, and buyer inquiries.', '🚗'],
      ['School & Institutional Portals', 'Publish fees structures, notice boards, term calendars, news, and online admission inquiries.', '🎓'],
      ['NGO & Community Websites', 'Showcase programs, collect donations via Mobile Money, post announcements, and receive volunteer messages.', '🌍'],
      ['News, Blog & Magazine Sites', 'Publish articles with categories, breaking news ticker, comments, and a simple admin dashboard.', '📰'],
      ['Business Landing Pages & Booking Sites', 'Professional mobile websites for salons, hotels, restaurants, clinics, real estate & services with WhatsApp integration.', '📱']
    ];
    const ins = await db.prepare('INSERT INTO services (title, description, icon, created_at) VALUES (?, ?, ?, ?)');
    for (const s of services) await ins.run([...s, new Date().toISOString()]);
    console.log('[seed] services inserted:', services.length);
  }

  const prCount = await (await db.prepare('SELECT COUNT(*) as c FROM pricing')).get();
  if (prCount.c === 0) {
    const pricing = [
      ['Starter Business Landing Page', 'From UGX 350,000', 'Mobile-friendly single/few-page site, WhatsApp button, contact form, business info, basic SEO.'],
      ['Business / Blog / NGO Site', 'From UGX 650,000', 'Multi-section website with Admin panel, Turso database, news/notices/programs, inquiry form.'],
      ['Full E-Commerce / Portal + Admin', 'From UGX 1,200,000', 'Complete shop or portal with user accounts, cart/orders or filters, Mobile Money & WhatsApp checkout, Admin dashboard, free deployment setup.']
    ];
    const ins = await db.prepare('INSERT INTO pricing (package_name, price_ugx, features, created_at) VALUES (?, ?, ?, ?)');
    for (const pr of pricing) await ins.run([...pr, new Date().toISOString()]);
    console.log('[seed] pricing inserted:', pricing.length);
  }

  const tCount = await (await db.prepare('SELECT COUNT(*) as c FROM testimonials')).get();
  if (tCount.c === 0) {
    const testimonials = [
      ['Moses K.', 'Kampala Business Owner', 'Fast delivery and easy to use on phone. My customers now order directly on WhatsApp.', 5],
      ['Aisha N.', 'School Administrator', 'The fees table and admissions form save us so many phone calls every term.', 5],
      ['Patrick O.', 'Car Bond Dealer', 'Clean website with USD and UGX prices and an admin panel I can update myself.', 5]
    ];
    const ins = await db.prepare('INSERT INTO testimonials (client_name, role, quote, rating, created_at) VALUES (?, ?, ?, ?, ?)');
    for (const t of testimonials) await ins.run([...t, new Date().toISOString()]);
    console.log('[seed] testimonials inserted:', testimonials.length);
  }
}

module.exports = { db, initDb };
