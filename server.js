// Maya লাইসেন্স সার্ভার — Node.js + Express + SQLite
// চালানো: npm install && npm start
const express = require("express");
const Database = require("better-sqlite3");
const crypto = require("crypto");

const app = express();
app.use(express.json());
app.use(express.static("public"));

const PORT = process.env.PORT || 3000;
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || "change-me-please";

const db = new Database("licenses.db");
db.exec(`
CREATE TABLE IF NOT EXISTS licenses (
  key TEXT PRIMARY KEY,
  note TEXT,
  created INTEGER,
  expires INTEGER,
  max_devices INTEGER,
  revoked INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS devices (
  key TEXT,
  device_id TEXT,
  first_seen INTEGER,
  PRIMARY KEY (key, device_id)
);
`);

function genKey() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 12; i++) {
    s += chars[crypto.randomInt(chars.length)];
    if (i % 4 === 3 && i < 11) s += "-";
  }
  return "MAYA-" + s;
}

// সব /admin/* রুট এই মিডলওয়্যার দিয়ে সুরক্ষিত — শুধু অ্যাডমিন প্যানেল এগুলো কল করবে
function requireAdmin(req, res, next) {
  if (req.get("Authorization") !== `Bearer ${ADMIN_TOKEN}`) {
    return res.status(401).json({ error: "unauthorized" });
  }
  next();
}

// ---- অ্যাডমিন রুট ----

app.post("/admin/keys", requireAdmin, (req, res) => {
  const { count = 1, days = 30, maxDevices = 1, note = "" } = req.body || {};
  const n = Math.min(50, Math.max(1, parseInt(count)));
  const now = Date.now();
  const expires = now + Math.max(1, parseInt(days)) * 86400000;
  const insert = db.prepare(
    "INSERT INTO licenses (key, note, created, expires, max_devices, revoked) VALUES (?,?,?,?,?,0)"
  );
  const keys = [];
  const tx = db.transaction(() => {
    for (let i = 0; i < n; i++) {
      const key = genKey();
      insert.run(key, note, now, expires, Math.max(1, parseInt(maxDevices)));
      keys.push(key);
    }
  });
  tx();
  res.json({ keys });
});

app.get("/admin/keys", requireAdmin, (req, res) => {
  const rows = db.prepare("SELECT * FROM licenses ORDER BY created DESC").all();
  res.json({ licenses: rows });
});

app.post("/admin/keys/:key/revoke", requireAdmin, (req, res) => {
  const r = db.prepare("UPDATE licenses SET revoked = 1 WHERE key = ?").run(req.params.key);
  if (r.changes === 0) return res.status(404).json({ error: "not_found" });
  res.json({ ok: true });
});

app.post("/admin/keys/:key/restore", requireAdmin, (req, res) => {
  const r = db.prepare("UPDATE licenses SET revoked = 0 WHERE key = ?").run(req.params.key);
  if (r.changes === 0) return res.status(404).json({ error: "not_found" });
  res.json({ ok: true });
});

app.post("/admin/keys/:key/extend", requireAdmin, (req, res) => {
  const { days = 30 } = req.body || {};
  const row = db.prepare("SELECT expires FROM licenses WHERE key = ?").get(req.params.key);
  if (!row) return res.status(404).json({ error: "not_found" });
  const base = Math.max(row.expires, Date.now());
  db.prepare("UPDATE licenses SET expires = ? WHERE key = ?").run(
    base + Math.max(1, parseInt(days)) * 86400000,
    req.params.key
  );
  res.json({ ok: true });
});

app.delete("/admin/keys/:key", requireAdmin, (req, res) => {
  db.prepare("DELETE FROM devices WHERE key = ?").run(req.params.key);
  const r = db.prepare("DELETE FROM licenses WHERE key = ?").run(req.params.key);
  if (r.changes === 0) return res.status(404).json({ error: "not_found" });
  res.json({ ok: true });
});

// ---- অ্যাপ এই রুট কল করবে (কোনো টোকেন লাগবে না, কিন্তু নিজের ডোমেইন/APIকী দিয়ে রেট-লিমিট রাখা ভালো) ----

app.post("/verify", (req, res) => {
  const { key, deviceId } = req.body || {};
  if (!key) return res.status(400).json({ valid: false, reason: "missing_key" });

  const lic = db.prepare("SELECT * FROM licenses WHERE key = ?").get(key);
  if (!lic) return res.json({ valid: false, reason: "not_found" });
  if (lic.revoked) return res.json({ valid: false, reason: "revoked" });
  if (Date.now() > lic.expires) return res.json({ valid: false, reason: "expired" });

  if (deviceId) {
    const existing = db.prepare("SELECT * FROM devices WHERE key = ? AND device_id = ?").get(key, deviceId);
    if (!existing) {
      const countRow = db.prepare("SELECT COUNT(*) c FROM devices WHERE key = ?").get(key);
      if (countRow.c >= lic.max_devices) {
        return res.json({ valid: false, reason: "device_limit" });
      }
      db.prepare("INSERT INTO devices (key, device_id, first_seen) VALUES (?,?,?)").run(key, deviceId, Date.now());
    }
  }

  res.json({ valid: true, expires: lic.expires });
});

app.listen(PORT, () => console.log(`Maya license server running on port ${PORT}`));
