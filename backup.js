'use strict';
// Cópia de segurança do banco de dados (pode rodar com a loja no ar).
// Uso: node scripts/backup.js   -> cria data/backups/loja-AAAA-MM-DD-HHMM.db e mantém os 30 mais recentes.
// Agende 1x por dia (cron no servidor) e copie a pasta de backups para fora do servidor (Google Drive, S3...).
const fs = require('fs');
const path = require('path');
const { db } = require('../src/db');
const config = require('../src/config');

const dir = path.join(path.dirname(config.dbFile), 'backups');
fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
const stamp = new Date().toISOString().slice(0, 16).replace(/[T:]/g, '-');
const file = path.join(dir, `loja-${stamp}.db`);
db.backup(file).then(() => {
  fs.chmodSync(file, 0o600);
  const all = fs.readdirSync(dir).filter((f) => f.endsWith('.db')).sort();
  for (const old of all.slice(0, Math.max(0, all.length - 30))) fs.unlinkSync(path.join(dir, old));
  console.log('Backup criado:', file);
}).catch((e) => { console.error('Falha no backup:', e.message); process.exit(1); });
