require('dotenv').config();

const required = ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME', 'ADMIN_USER', 'ADMIN_PASSWORD', 'JWT_SECRET'];
const missing = required.filter((k) => !process.env[k]);
if (missing.length) {
  console.error(`Faltan variables de entorno: ${missing.join(', ')}`);
  process.exit(1);
}

const app = require('./app');
const { init } = require('./db');

const port = Number(process.env.PORT || 3000);

init()
  .then(() => app.listen(port, () => console.log(`API escuchando en :${port}`)))
  .catch((e) => {
    console.error('No se pudo conectar a MySQL:', e.message);
    process.exit(1);
  });
