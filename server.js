const express = require('express');
const path = require('path');
const crypto = require('crypto');
const { db, initDb } = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;
const WHATSAPP_NUMBER = '256769634226';

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function hashPassword(pw) {
  return crypto.scryptSync(pw, 'salt', 64).toString('hex');
}

async function requireAdmin(req, res, next) {
  const email = req.headers['x-admin-email'];
  const pw = req.headers['x-admin-password'];
  if (!email || !pw) return res.status(401).json({ error: 'Admin credentials required' });
  try {
    const admin = await (await db.prepare('SELECT * FROM admins WHERE email = ?')).get([email]);
    if (!admin || admin.password_hash !== hashPassword(pw)) {
      return res.status(403).json({ error: 'Invalid admin credentials' });
    }
    next();
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
}

app.get('/api/health', async (req, res) => {
  try {
    const p = await (await db.prepare('SELECT COUNT(*) as c FROM projects')).get();
    const l = await (await db.prepare('SELECT COUNT(*) as c FROM leads')).get();
    res.json({ status: 'ok', projects: p.c, leads: l.c });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/projects', async (req, res) => {
  try {
    const rows = await (await db.prepare('SELECT * FROM projects ORDER BY is_featured DESC, id DESC')).all();
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/services', async (req, res) => {
  try {
    const rows = await (await db.prepare('SELECT * FROM services ORDER BY id ASC')).all();
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/pricing', async (req, res) => {
  try {
    const rows = await (await db.prepare('SELECT * FROM pricing ORDER BY id ASC')).all();
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/testimonials', async (req, res) => {
  try {
    const rows = await (await db.prepare('SELECT * FROM testimonials ORDER BY id DESC')).all();
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/leads', async (req, res) => {
  const { name, phone, email, business_type, budget, message } = req.body;
  if (!name || !phone || !message) return res.status(400).json({ error: 'Name, phone and message required' });
  try {
    const ins = await db.prepare(`
      INSERT INTO leads (name, phone, email, business_type, budget, message, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, 'new', ?)
    `);
    const info = await ins.run([name, phone, email || '', business_type || '', budget || '', message, new Date().toISOString()]);
    const waText = `Hello, I am ${encodeURIComponent(name)}. I need a website (${encodeURIComponent(business_type || 'General')}). Budget: ${encodeURIComponent(budget || 'TBD')}. ${encodeURIComponent(message)}`;
    res.json({
      ok: true,
      lead_id: info.lastInsertRowid || info.lastRowid,
      whatsapp_url: `https://wa.me/${WHATSAPP_NUMBER}?text=${waText}`
    });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// --- Admin ---
app.get('/api/admin/leads', requireAdmin, async (req, res) => {
  try {
    const rows = await (await db.prepare('SELECT * FROM leads ORDER BY id DESC')).all();
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.patch('/api/admin/leads/:id', requireAdmin, async (req, res) => {
  try {
    await (await db.prepare('UPDATE leads SET status = ? WHERE id = ?')).run([req.body.status, req.params.id]);
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/admin/projects', requireAdmin, async (req, res) => {
  const { title, category, description, demo_url, image_url, tech, is_featured } = req.body;
  try {
    const ins = await db.prepare('INSERT INTO projects (title, category, description, demo_url, image_url, tech, is_featured, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    const info = await ins.run([title, category, description, demo_url || '', image_url || '', tech || '', is_featured ? 1 : 0, new Date().toISOString()]);
    res.json({ ok: true, id: info.lastInsertRowid || info.lastRowid });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.delete('/api/admin/projects/:id', requireAdmin, async (req, res) => {
  try {
    await (await db.prepare('DELETE FROM projects WHERE id = ?')).run([req.params.id]);
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/admin/testimonials', requireAdmin, async (req, res) => {
  const { client_name, role, quote, rating } = req.body;
  try {
    const ins = await db.prepare('INSERT INTO testimonials (client_name, role, quote, rating, created_at) VALUES (?, ?, ?, ?, ?)');
    const info = await ins.run([client_name, role || '', quote, Number(rating || 5), new Date().toISOString()]);
    res.json({ ok: true, id: info.lastInsertRowid || info.lastRowid });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.delete('/api/admin/testimonials/:id', requireAdmin, async (req, res) => {
  try {
    await (await db.prepare('DELETE FROM testimonials WHERE id = ?')).run([req.params.id]);
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

initDb().then(() => {
  app.listen(PORT, () => console.log(`Portfolio server running at http://localhost:${PORT}`));
}).catch(err => {
  console.error('DB init failed:', err);
  process.exit(1);
});
