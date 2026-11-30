'use strict';
// Uso:
//   node scripts/setup.js            -> cria os acessos "dev" e "sr.braga" (se ainda não existirem)
//   node scripts/setup.js --demo     -> também cadastra produtos, entregas e cupons de exemplo
// As senhas aparecem UMA vez no terminal. No primeiro login o sistema obriga a trocar.
const crypto = require('crypto');
const { db } = require('../src/db');
const { hashPassword } = require('../src/security');
const { slugify } = require('../src/util');

function temp() {
  const a = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = ''; for (const b of crypto.randomBytes(14)) s += a[b % a.length];
  return s + '7a';
}

function ensureStaff(username, name, role) {
  const u = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
  if (u) { console.log(`- ${username} já existe (não alterado)`); return; }
  const fixed = process.env[`SENHA_${role.toUpperCase()}`];
  const pw = fixed || temp();
  // Se a senha foi definida por você (variável de ambiente), não obriga trocar no primeiro acesso
  db.prepare('INSERT INTO users (role, username, name, password_hash, must_change_password) VALUES (?,?,?,?,?)').run(role, username, name, hashPassword(pw), fixed ? 0 : 1);
  console.log(`+ Acesso criado: login "${username}"  senha temporária: ${pw}`);
}

ensureStaff('dev', 'Mateus (ADM Dev)', 'dev');
ensureStaff('sr.braga', 'Sr.Braga', 'dona');

if (process.argv.includes('--demo') && !db.prepare('SELECT 1 FROM products').get()) {
  const cats = ['Vestidos', 'Blusas', 'Conjuntos', 'Calças e Saias', 'Acessórios'];
  const catId = {};
  cats.forEach((c, i) => { catId[c] = db.prepare('INSERT INTO categories (name, slug, position) VALUES (?,?,?)').run(c, slugify(c), i).lastInsertRowid; });
  const P = [
    ['Vestidos', 'Vestido Midi Floral', 18990, 22990, '#e87aa0', 'Vestido midi em viscose com estampa floral delicada, decote V e faixa para amarrar na cintura. Perfeito para festas de dia e eventos especiais.', '100% viscose', 'Lavar à mão em água fria. Não usar alvejante.', 1, 1],
    ['Vestidos', 'Vestido Longo Cetim', 22990, null, '#2b3a6e', 'Vestido longo de cetim com caimento fluido, alças finas e fenda lateral. Elegância para a noite.', '97% poliéster, 3% elastano', 'Lavar a seco.', 1, 0],
    ['Vestidos', 'Vestido Tubinho Preto', 15990, null, '#1d1d1f', 'O clássico pretinho básico com modelagem ajustada e zíper invisível nas costas.', '95% poliéster, 5% elastano', 'Lavar à mão.', 0, 0],
    ['Blusas', 'Blusa Seda Off-White', 12990, null, '#efe6d8', 'Blusa fluida com toque de seda, gola padre e botões encapados.', '100% poliéster acetinado', 'Lavar à mão, passar em temperatura baixa.', 0, 1],
    ['Blusas', 'Blusa Ombro a Ombro Rosé', 8990, 10990, '#e9a8b8', 'Blusa ciganinha com elástico nos ombros e mangas bufantes.', '100% viscose', 'Lavar à mão.', 1, 1],
    ['Conjuntos', 'Conjunto Linho Areia', 15990, null, '#c4a878', 'Conjunto de calça pantalona e cropped em linho, leve e sofisticado.', '55% linho, 45% viscose', 'Lavar à mão. Pode amassar naturalmente.', 1, 1],
    ['Conjuntos', 'Conjunto Alfaiataria Verde', 26990, null, '#4f6b55', 'Blazer acinturado e calça reta de alfaiataria. Poder e elegância no dia a dia.', '96% poliéster, 4% elastano', 'Lavar a seco.', 0, 0],
    ['Calças e Saias', 'Saia Midi Plissada', 11990, null, '#b03a64', 'Saia midi plissada com cós elástico, movimento lindo ao caminhar.', '100% poliéster', 'Lavar à mão.', 0, 0],
    ['Calças e Saias', 'Calça Pantalona Crepe', 13990, 16990, '#7a5c4a', 'Pantalona de cintura alta em crepe, alonga a silhueta.', '100% poliéster', 'Lavar à mão.', 0, 0],
    ['Acessórios', 'Bolsa Clutch Dourada', 9990, null, '#c9a46a', 'Clutch metalizada com alça de corrente removível.', 'Material sintético', 'Limpar com pano seco.', 0, 1],
  ];
  const sizes = { Acessórios: ['Único'], default: ['P', 'M', 'G', 'GG'] };
  for (const [cat, name, price, compare, color, desc, comp, care, featured, isNew] of P) {
    const pid = db.prepare('INSERT INTO products (category_id, name, slug, description, composition, care, price_cents, compare_at_cents, color_hex, featured, is_new) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
      .run(catId[cat], name, slugify(name), desc, comp, care, price, compare, color, featured, isNew).lastInsertRowid;
    for (const s of sizes[cat] || sizes.default) db.prepare('INSERT INTO variants (product_id, size, stock) VALUES (?,?,?)').run(pid, s, s === 'GG' ? 1 : 2 + Math.floor(Math.random() * 4));
  }
  const Z = [
    ['Retirada na loja', 'retirada', '', 0, null, 'Pronto em até 2h no horário da loja'],
    ['Entrega em Herculândia', 'cidade', 'Herculândia', 800, 19900, 'No mesmo dia ou no horário que você escolher'],
    ['Cidades vizinhas', 'cidade', 'Tupã, Quintana, Iacri, Pompéia, Bastos, Queiroz', 1800, 39900, 'No mesmo dia ou no dia seguinte'],
    ['Encomenda (outras cidades)', 'encomenda', '', 2990, 49900, '3 a 7 dias úteis pelos Correios/transportadora'],
  ];
  Z.forEach((z, i) => db.prepare('INSERT INTO delivery_zones (name, kind, match_text, price_cents, free_above_cents, eta_text, position) VALUES (?,?,?,?,?,?,?)').run(...z, i));
  const SL = [
    ['Horário comercial (9h às 18h)', 'comercial', 0], ['Noite (18h às 22h)', 'noite', 500],
    ['Sábado à tarde (13h às 18h)', 'sabado', 500], ['Domingo e feriado', 'domingo_feriado', 1000],
  ];
  SL.forEach((s, i) => db.prepare('INSERT INTO delivery_slots (label, kind, extra_cents, position) VALUES (?,?,?,?)').run(...s, i));
  db.prepare("INSERT INTO coupons (code, kind, value, min_order_cents, description, first_purchase_only) VALUES ('BEMVINDA10','percentual',10,0,'10% na primeira compra',1)").run();
  db.prepare("INSERT INTO coupons (code, kind, value, min_order_cents, description) VALUES ('FRETEGRATIS','frete_gratis',0,15000,'Frete grátis acima de R$ 150')").run();
  console.log('+ Dados de demonstração cadastrados (10 produtos, 3 entregas, 4 horários, 2 cupons)');
  console.log('  Entregas configuradas para Herculândia e cidades vizinhas — ajuste em Painel > Entregas.');
}
