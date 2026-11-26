'use strict';
const express = require('express');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const path = require('path');
const config = require('./src/config');
require('./src/db');
const sec = require('./src/security');
const orders = require('./src/services/orders');

const app = express();
app.disable('x-powered-by');
// Atrás de proxy/HTTPS (Nginx, Cloudflare, Render, etc.) para o IP real e "secure cookies" funcionarem
app.set('trust proxy', config.isProd || config.trustProxy ? 1 : false);

// ---------- Cabeçalhos de segurança ----------
app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: true,
    directives: {
      'default-src': ["'self'"],
      'script-src': ["'self'", 'https://sdk.mercadopago.com'],
      'style-src': ["'self'", "'unsafe-inline'"],
      'font-src': ["'self'"],
      'img-src': ["'self'", 'data:', 'blob:'],
      'connect-src': ["'self'", 'https://api.mercadopago.com', 'https://viacep.com.br'],
      'frame-src': ['https://sdk.mercadopago.com', 'https://www.mercadopago.com.br'],
      'frame-ancestors': ["'none'"],
      'form-action': ["'self'"],
      'object-src': ["'none'"],
      'base-uri': ["'self'"],
      'upgrade-insecure-requests': config.isProd ? [] : null,
    },
  },
  strictTransportSecurity: config.isProd ? { maxAge: 31536000, includeSubDomains: true } : false,
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  crossOriginEmbedderPolicy: false,
}));
app.use((req, res, next) => { res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(self)'); next(); });

// Webhooks precisam do corpo "cru" para conferir assinatura: vêm antes do parser JSON
app.use('/api/webhooks', require('./src/routes/webhooks'));

app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());
app.use('/api', rateLimit({ windowMs: 60 * 1000, limit: 300, standardHeaders: true, legacyHeaders: false }));
app.use(sec.loadSession);
app.use('/api', sec.csrfProtect);
app.use('/api', (req, res, next) => { res.setHeader('Cache-Control', 'no-store'); next(); });

app.use('/api/auth', require('./src/routes/auth'));
app.use('/api/conta', require('./src/routes/account'));
app.use('/api/admin', require('./src/routes/admin'));
app.use('/api', require('./src/routes/shop'));
app.use('/api', (req, res) => res.status(404).json({ erro: 'Rota não encontrada' }));

// Fotos enviadas: servidas como arquivo estático, sem execução, sem listar pasta
app.use('/uploads', express.static(config.uploadDir, {
  index: false, dotfiles: 'deny', maxAge: '30d',
  setHeaders: (res) => { res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Content-Security-Policy', "default-src 'none'"); },
}));
app.use(express.static(path.join(__dirname, 'public'), {
  index: 'index.html', dotfiles: 'deny', extensions: ['html'],
  setHeaders: (res, file) => { if (file.endsWith('sw.js')) res.setHeader('Cache-Control', 'no-cache'); },
}));

// Erros: nunca mostra detalhes internos para o usuário
app.use((err, req, res, next) => {
  if (err && err.type === 'entity.too.large') return res.status(413).json({ erro: 'Arquivo ou dados muito grandes' });
  if (err && err.type === 'entity.parse.failed') return res.status(400).json({ erro: 'Dados inválidos' });
  console.error(err);
  res.status(500).json({ erro: 'Erro inesperado' });
});

// Rotinas automáticas a cada 5 minutos
setInterval(() => { try { sec.housekeeping(); orders.expireUnpaid(); } catch (e) { console.error(e); } }, 5 * 60 * 1000).unref();

if (require.main === module) {
  app.listen(config.port, () => console.log(`Silvia Braga Modas rodando em ${config.publicUrl} (porta ${config.port}, pagamentos: ${config.payments.provider})`));
}
module.exports = app;
