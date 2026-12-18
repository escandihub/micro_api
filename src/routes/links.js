const router = require('express').Router();
const fs = require('fs/promises');
const path = require('path');
const { pool } = require('../db');
const auth = require('../middleware/auth');
const { upload, UPLOAD_DIR } = require('../middleware/upload');

const toBool = (v) => [true, 1, '1', 'true', 'on'].includes(v);

const validUrl = (v) => {
  try {
    const u = new URL(v);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
};

const publicUrl = (p) => `${(process.env.PUBLIC_URL || '').replace(/\/$/, '')}${p}`;
const format = (r) => ({ id: r.id, status: !!r.status, link_img: publicUrl(r.link_img), link: r.link });

const removeFile = async (rel) => {
  if (!rel) return;
  await fs.unlink(path.join(UPLOAD_DIR, path.basename(rel))).catch(() => {});
};

// GET /api/links?status=true   (público)
router.get('/', async (req, res, next) => {
  try {
    const where = req.query.status !== undefined ? 'WHERE status = ?' : '';
    const params = where ? [toBool(req.query.status) ? 1 : 0] : [];
    const [rows] = await pool.query(`SELECT * FROM links ${where} ORDER BY id DESC`, params);
    res.json(rows.map(format));
  } catch (e) { next(e); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM links WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'No encontrado' });
    res.json(format(rows[0]));
  } catch (e) { next(e); }
});

// POST /api/links  (multipart: image, link, status)
router.post('/', auth, upload.single('image'), async (req, res, next) => {
  const rel = req.file ? `/uploads/${req.file.filename}` : null;
  try {
    const { link } = req.body;
    if (!req.file) return res.status(400).json({ error: 'La imagen (campo "image") es obligatoria' });
    if (!validUrl(link)) { await removeFile(rel); return res.status(400).json({ error: 'Link inválido (http/https)' }); }

    const status = req.body.status === undefined ? 1 : toBool(req.body.status) ? 1 : 0;
    const [r] = await pool.query('INSERT INTO links (status, link_img, link) VALUES (?, ?, ?)', [status, rel, link]);
    res.status(201).json(format({ id: r.insertId, status, link_img: rel, link }));
  } catch (e) { await removeFile(rel); next(e); }
});

// PUT /api/links/:id  (image opcional, link, status)
router.put('/:id', auth, upload.single('image'), async (req, res, next) => {
  const newRel = req.file ? `/uploads/${req.file.filename}` : null;
  try {
    const [rows] = await pool.query('SELECT * FROM links WHERE id = ?', [req.params.id]);
    if (!rows.length) { await removeFile(newRel); return res.status(404).json({ error: 'No encontrado' }); }
    const cur = rows[0];

    const link = req.body.link ?? cur.link;
    if (!validUrl(link)) { await removeFile(newRel); return res.status(400).json({ error: 'Link inválido (http/https)' }); }
    const status = req.body.status === undefined ? cur.status : toBool(req.body.status) ? 1 : 0;
    const link_img = newRel || cur.link_img;

    await pool.query('UPDATE links SET status = ?, link_img = ?, link = ? WHERE id = ?', [status, link_img, link, cur.id]);
    if (newRel) await removeFile(cur.link_img);
    res.json(format({ id: cur.id, status, link_img, link }));
  } catch (e) { await removeFile(newRel); next(e); }
});

// DELETE /api/links/:id
router.delete('/:id', auth, async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT link_img FROM links WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'No encontrado' });
    await pool.query('DELETE FROM links WHERE id = ?', [req.params.id]);
    await removeFile(rows[0].link_img);
    res.status(204).end();
  } catch (e) { next(e); }
});

module.exports = router;
