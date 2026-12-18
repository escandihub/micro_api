const router = require('express').Router();
const crypto = require('crypto');
const jwt = require('jsonwebtoken');

const safeEqual = (a, b) => {
  const ha = crypto.createHash('sha256').update(String(a ?? '')).digest();
  const hb = crypto.createHash('sha256').update(String(b ?? '')).digest();
  return crypto.timingSafeEqual(ha, hb);
};

// POST /api/auth/login  { username, password } -> { token }
router.post('/login', (req, res) => {
  const { username, password } = req.body || {};
  const userOk = safeEqual(username, process.env.ADMIN_USER);
  const passOk = safeEqual(password, process.env.ADMIN_PASSWORD);
  if (!(userOk && passOk)) return res.status(401).json({ error: 'Credenciales inválidas' });

  const token = jwt.sign({ sub: username }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES || '12h',
  });
  res.json({ token });
});

module.exports = router;
