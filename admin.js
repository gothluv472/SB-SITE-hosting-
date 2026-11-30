// Painel da equipe: ADM Dev, Dona (Sr.Braga) e funcionários.
// O que cada um vê é decidido pelo SERVIDOR (permissões). Esconder botões aqui é só conforto visual.
'use strict';

const A = { me: null, page: 'inicio', statusLabels: {} };
const root = $('#root');
const can = (p) => A.me && A.me.permissions.includes(p);
const ROLE = { dev: 'ADM Dev', dona: 'Dona', funcionario: 'Funcionário(a)' };

// ================== Login ==================
function loginScreen(msg) {
  const l = h('input', { autocomplete: 'username', placeholder: 'sr.braga', maxlength: 120 });
  const p = h('input', { type: 'password', autocomplete: 'current-password', maxlength: 128 });
  const f = h('form', {}, h('label', {}, 'Login'), l, h('label', {}, 'Senha'), p, h('button', { class: 'btn block', style: { marginTop: '18px' } }, 'Entrar no painel'));
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const r = await API.post('/api/auth/login', { login: l.value, password: p.value });
      if (r.usuario.role === 'cliente') { await API.post('/api/auth/logout'); return toast('Esta área é só para a equipe da loja', 'err'); }
      A.me = r.usuario; sessionStorage.removeItem('sbm_welcome'); boot();
    } catch (err) { toast(err.message, 'err'); }
  });
  root.replaceChildren(h('div', { class: 'login-screen' }, h('div', { class: 'login-box' },
    h('div', { class: 'brand-mark' }, 'Silvia Braga'), h('div', { class: 'brand-sub' }, 'PAINEL DA LOJA'),
    msg ? h('p', { class: 'muted small' }, msg) : null, f,
    h('p', { class: 'small muted', style: { marginTop: '18px' } }, '🔒 Acesso restrito. Todas as ações ficam registradas.'))));
  l.focus();
}

function forceChangePassword() {
  const a = h('input', { type: 'password', autocomplete: 'current-password' }); const n = h('input', { type: 'password', autocomplete: 'new-password' }); const c = h('input', { type: 'password', autocomplete: 'new-password' });
  const f = h('form', {}, h('label', {}, 'Senha temporária'), a, h('label', {}, 'Nova senha (mín. 12, letras e números)'), n, h('label', {}, 'Repita a nova senha'), c, h('button', { class: 'btn block', style: { marginTop: '16px' } }, 'Salvar e entrar'));
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (n.value !== c.value) return toast('As senhas não são iguais', 'err');
    try { await API.post('/api/auth/trocar-senha', { atual: a.value, nova: n.value }); A.me.must_change_password = false; toast('Senha criada! 🔐'); boot(); } catch (err) { toast(err.message, 'err'); }
  });
  root.replaceChildren(h('div', { class: 'login-screen' }, h('div', { class: 'login-box' }, h('div', { class: 'brand-mark' }, 'Primeiro acesso'), h('p', { class: 'muted' }, `Olá, ${A.me.name}! Por segurança, crie a sua senha pessoal.`), f)));
}

// ================== Boas-vindas fofas da Sr.Braga ==================
function mascot() {
  const s = (tag, attrs) => h(tag, { __svg: true, ...attrs });
  const svg = h('svg', { viewBox: '0 0 150 150', class: 'mascot', 'aria-hidden': 'true' });
  svg.append(
    s('ellipse', { cx: 75, cy: 140, rx: 38, ry: 6, fill: '#000', opacity: .07 }),
    s('path', { d: 'M75 18 L83 42 L67 42 Z', fill: '#c9a46a' }), // laço/cabide
    s('circle', { cx: 75, cy: 18, r: 6, fill: '#c9a46a' }),
    s('path', { d: 'M48 50 Q75 38 102 50 L118 128 Q75 142 32 128 Z', fill: '#e87aa0' }), // vestidinho
    s('path', { d: 'M48 50 Q75 62 102 50', fill: 'none', stroke: '#fff', 'stroke-width': 3, opacity: .7 }),
    s('circle', { cx: 60, cy: 100, r: 4, fill: '#fff', opacity: .8 }), s('circle', { cx: 88, cy: 112, r: 4, fill: '#fff', opacity: .8 }), s('circle', { cx: 78, cy: 92, r: 3, fill: '#fff', opacity: .8 }),
    s('ellipse', { class: 'eye', cx: 64, cy: 74, rx: 4, ry: 5, fill: '#3b2a2f' }), s('ellipse', { class: 'eye', cx: 86, cy: 74, rx: 4, ry: 5, fill: '#3b2a2f' }),
    s('circle', { cx: 57, cy: 84, r: 5, fill: '#ff9fbd', opacity: .8 }), s('circle', { cx: 93, cy: 84, r: 5, fill: '#ff9fbd', opacity: .8 }),
    s('path', { d: 'M68 84 Q75 91 82 84', fill: 'none', stroke: '#3b2a2f', 'stroke-width': 3, 'stroke-linecap': 'round' }),
    s('path', { d: 'M46 70 Q34 84 38 98', fill: 'none', stroke: '#e87aa0', 'stroke-width': 8, 'stroke-linecap': 'round' }),
    s('path', { class: 'arm', d: 'M104 70 Q124 60 130 44', fill: 'none', stroke: '#e87aa0', 'stroke-width': 8, 'stroke-linecap': 'round' }),
  );
  return svg;
}
function welcome(frase) {
  const hr = new Date().getHours();
  const saud = hr < 12 ? 'Bom dia' : hr < 18 ? 'Boa tarde' : 'Boa noite';
  const first = A.me.name.replace(/\(.*\)/, '').trim();
  const bg = h('div', { class: 'welcome', role: 'dialog', 'aria-label': 'Boas-vindas' });
  const icons = ['💖', '🌸', '✨', '🌷', '💐', '🦋', '👗', '💕', '🌼'];
  for (let i = 0; i < 22; i++) {
    bg.append(h('span', { class: 'floaty', style: { left: `${Math.random() * 100}%`, animationDuration: `${7 + Math.random() * 8}s`, animationDelay: `${Math.random() * 6}s`, fontSize: `${18 + Math.random() * 22}px` } }, icons[i % icons.length]));
  }
  for (let i = 0; i < 14; i++) bg.append(h('span', { class: 'sparkle', style: { left: `${Math.random() * 100}%`, top: `${Math.random() * 100}%`, animationDelay: `${Math.random() * 2}s` } }));
  const close = () => { bg.classList.add('bye'); setTimeout(() => bg.remove(), 600); };
  bg.append(h('div', { class: 'card-w' }, mascot(),
    h('div', { class: 'date' }, new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })),
    h('h1', {}, `${saud}, ${first}! 💖`),
    h('p', { class: 'phrase' }, `“${frase}”`),
    h('button', { class: 'btn', onclick: close }, 'Vamos brilhar hoje ✨')));
  document.body.append(bg);
  bg.addEventListener('click', (e) => { if (e.target === bg) close(); });
}

// ================== Estrutura ==================
const MENU = [
  ['inicio', '🏠', 'Início', 'painel'], ['pedidos', '📦', 'Pedidos', 'pedidos'], ['produtos', '👗', 'Produtos e estoque', 'produtos'],
  ['clientes', '💁‍♀️', 'Clientes', 'clientes'], ['cupons', '🏷️', 'Cupons', 'cupons'], ['entregas', '🚗', 'Entregas', 'entregas'],
  ['atendente', '💬', 'Atendente WhatsApp', 'bot'], ['acessos', '🔑', 'Acessos', 'acessos'], ['config', '⚙️', 'Configurações', 'config'], ['auditoria', '📜', 'Auditoria', 'auditoria'],
];
let side; let content; let notifCount = 0;
function shell() {
  side = h('aside', { class: 'side' });
  content = h('main', { class: 'content' });
  root.replaceChildren(h('div', { class: 'mob-top' }, h('button', { onclick: () => side.classList.toggle('open'), 'aria-label': 'Menu' }, '☰'), h('b', {}, 'Silvia Braga · Painel')), h('div', { class: 'layout' }, side, content));
  drawSide();
}
function drawSide() {
  side.replaceChildren(h('div', { class: 'brand-mark' }, 'Silvia Braga'), h('div', { class: 'brand-sub' }, 'PAINEL'),
    h('div', { class: 'who' }, h('b', {}, A.me.name), `${ROLE[A.me.role]} · ${A.me.username || ''}`),
    h('nav', {}, MENU.filter((m) => can(m[3])).map(([k, ic, t]) => h('button', { class: A.page === k ? 'on' : '', onclick: () => go(k) }, ic, ' ', t, k === 'inicio' && notifCount ? h('span', { class: 'count' }, notifCount) : null)),
      h('button', { onclick: () => window.open('/', '_blank') }, '🛍️ Ver a loja'),
      h('button', { onclick: changePwd }, '🔐 Trocar minha senha'),
      h('button', { onclick: async () => { await API.post('/api/auth/logout'); A.me = null; loginScreen('Você saiu do painel.'); } }, '🚪 Sair')));
}
function go(page) { A.page = page; side.classList.remove('open'); drawSide(); render(); }
async function render() {
  content.replaceChildren(h('div', { class: 'spinner' }));
  try { await PAGES[A.page](); } catch (e) {
    if (e.status === 401) return loginScreen('Sua sessão expirou. Entre novamente.');
    content.replaceChildren(h('div', { class: 'card' }, '⚠️ ', e.message));
  }
}
function drawer(title, ...body) {
  const bg = h('div', { class: 'drawer-bg' });
  const close = () => bg.remove();
  bg.append(h('div', { class: 'drawer' }, h('button', { class: 'close', onclick: close, 'aria-label': 'Fechar' }, '×'), h('h2', {}, title), ...body));
  bg.addEventListener('click', (e) => { if (e.target === bg) close(); });
  document.body.append(bg);
  return close;
}
function table(cols, rows, onClick) {
  return h('div', { class: 'table-wrap' }, h('table', { class: 't' }, h('thead', {}, h('tr', {}, cols.map((c) => h('th', {}, c[0])))),
    h('tbody', {}, rows.length ? rows.map((r) => h('tr', { class: onClick ? 'click' : '', onclick: onClick ? () => onClick(r) : null }, cols.map((c) => h('td', {}, c[1](r))))) : h('tr', {}, h('td', { colspan: cols.length, class: 'muted center' }, 'Nada por aqui ainda.')))));
}
// Formata *negrito* e _itálico_ do WhatsApp com segurança (sem innerHTML)
function waText(t) {
  return String(t).split(/(\*[^*\n]+\*|_[^_\n]+_)/g).map((p) => (/^\*.+\*$/.test(p) ? h('b', {}, p.slice(1, -1)) : /^_.+_$/.test(p) ? h('i', {}, p.slice(1, -1)) : p));
}
const ACTION = { pago: 'Confirmar pagamento', separando: 'Começar a separar', saiu_entrega: 'Saiu para entrega', pronto_retirada: 'Pronto para retirada', entregue: 'Marcar como entregue', cancelado: 'Cancelar pedido', condicional_aprovada: 'Aprovar condicional', condicional_com_cliente: 'Peças entregues à cliente' };
const statusPill = (s) => h('span', { class: `pill ${s === 'pago' || s === 'entregue' ? 'ok' : s === 'cancelado' ? 'err' : s === 'aguardando_pagamento' || s.startsWith('condicional') ? 'warn' : ''}` }, A.statusLabels[s] || s.replace(/_/g, ' '));
const field = (label, el, full) => h('div', { class: full ? 'full' : '' }, h('label', {}, label), el);
const money = (c) => h('input', { inputmode: 'decimal', value: c == null ? '' : centsInput(c), placeholder: '0,00' });
const checkbox = (v) => h('input', { type: 'checkbox', checked: !!v });

function changePwd() {
  const a = h('input', { type: 'password' }); const n = h('input', { type: 'password' });
  const close = drawer('Trocar minha senha', h('label', {}, 'Senha atual'), a, h('label', {}, 'Nova senha (mín. 12 caracteres)'), n,
    h('button', { class: 'btn', style: { marginTop: '14px' }, onclick: async () => { try { await API.post('/api/auth/trocar-senha', { atual: a.value, nova: n.value }); toast('Senha alterada'); close(); } catch (e) { toast(e.message, 'err'); } } }, 'Salvar'));
}

// ================== Páginas ==================
const PAGES = {};

PAGES.inicio = async () => {
  const r = await API.get('/api/admin/resumo');
  notifCount = (r.notificacoes || []).length; drawSide();
  const blocks = [h('div', { class: 'topline' }, h('div', {}, h('h1', { style: { margin: 0 } }, `Olá, ${A.me.name.replace(/\(.*\)/, '').trim()}!`), h('p', { class: 'muted', style: { margin: 0, fontStyle: 'italic' } }, r.frase_do_dia)))];
  if (r.vendas_hoje) {
    const abertos = r.pendentes.reduce((a, x) => a + x.n, 0);
    const pend = (s) => (r.pendentes.find((x) => x.status === s) || { n: 0 }).n;
    blocks.push(h('div', { class: 'stats' },
      h('div', { class: 'stat' }, h('div', { class: 'l' }, 'Vendas hoje'), h('div', { class: 'v' }, brl(r.vendas_hoje.t)), h('div', { class: 'small muted' }, `${r.vendas_hoje.n} pedidos pagos`)),
      h('div', { class: 'stat' }, h('div', { class: 'l' }, 'Vendas no mês'), h('div', { class: 'v' }, brl(r.vendas_mes.t)), h('div', { class: 'small muted' }, `${r.vendas_mes.n} pedidos`)),
      h('div', { class: 'stat' }, h('div', { class: 'l' }, 'Para separar'), h('div', { class: 'v' }, pend('pago')), h('div', { class: 'small muted' }, `${abertos} pedidos em aberto`)),
      h('div', { class: 'stat' }, h('div', { class: 'l' }, 'Condicionais'), h('div', { class: 'v' }, pend('condicional_solicitada') + pend('condicional_aprovada') + pend('condicional_com_cliente')), h('div', { class: 'small muted' }, 'em andamento'))));
    const max = Math.max(1, ...r.ultimos_7_dias.map((d) => d.t));
    blocks.push(h('div', { class: 'two' },
      h('div', { class: 'card' }, h('h3', {}, 'Avisos e solicitações'), r.notificacoes.length ? [r.notificacoes.map((n) => h('div', { class: 'notif' }, h('b', {}, n.title), h('small', {}, n.body), h('small', {}, fmtDate(n.created_at)))),
        h('button', { class: 'btn small ghost', style: { marginTop: '10px' }, onclick: async () => { await API.post('/api/admin/notificacoes/lidas'); render(); } }, 'Marcar todos como lidos')] : h('p', { class: 'muted' }, 'Nenhum aviso novo. Tudo em dia! ✨')),
      h('div', { class: 'card' }, h('h3', {}, 'Vendas dos últimos 7 dias'), r.ultimos_7_dias.length ? h('div', { class: 'bars', style: { marginBottom: '26px' } }, r.ultimos_7_dias.map((d) => h('div', { style: { height: `${(d.t / max) * 100}%` }, title: `${brl(d.t)} · ${d.n} pedidos` }, h('span', {}, d.dia.slice(8, 10) + '/' + d.dia.slice(5, 7))))) : h('p', { class: 'muted' }, 'Ainda sem vendas nesse período.'))));
  }
  blocks.push(h('div', { class: 'card', style: { marginTop: '16px' } }, h('h3', {}, '⚠️ Estoque baixo'), r.estoque_baixo.length ? table([['Peça', (x) => x.name], ['Tamanho', (x) => `${x.size} ${x.color || ''}`], ['Estoque', (x) => h('span', { class: `pill ${x.stock === 0 ? 'err' : 'warn'}` }, x.stock)]], r.estoque_baixo) : h('p', { class: 'muted' }, 'Estoque saudável.')));
  content.replaceChildren(...blocks);
  if (A.me.role === 'dona' && !sessionStorage.getItem('sbm_welcome')) { sessionStorage.setItem('sbm_welcome', '1'); welcome(r.frase_do_dia); }
};

PAGES.pedidos = async () => {
  const filtro = A.orderFilter || 'abertos';
  const busca = h('input', { placeholder: 'Buscar por código, nome ou telefone', value: A.orderSearch || '', style: { maxWidth: '320px' } });
  const r = await API.get(`/api/admin/pedidos?status=${encodeURIComponent(filtro === 'todos' ? '' : filtro)}&busca=${encodeURIComponent(A.orderSearch || '')}`);
  A.statusLabels = r.status;
  busca.addEventListener('change', () => { A.orderSearch = busca.value; render(); });
  const chips = [['abertos', 'Em aberto'], ['aguardando_pagamento', 'Aguardando pagamento'], ['pago', 'Para separar'], ['saiu_entrega', 'Em entrega'], ['condicional_solicitada', 'Condicionais novos'], ['entregue', 'Entregues'], ['cancelado', 'Cancelados'], ['todos', 'Todos']];
  content.replaceChildren(h('div', { class: 'topline' }, h('h1', { style: { margin: 0 } }, 'Pedidos'), busca),
    h('div', { class: 'chips', style: { marginBottom: '14px' } }, chips.map(([k, t]) => h('button', { class: `chip ${filtro === k ? 'on' : ''}`, onclick: () => { A.orderFilter = k; render(); } }, t))),
    table([['Pedido', (o) => h('b', {}, o.code)], ['Cliente', (o) => o.customer_name], ['Canal', (o) => o.source === 'whatsapp' ? '💬 WhatsApp' : '🌐 Site'], ['Total', (o) => brl(o.total_cents)],
      ['Entrega', (o) => `${o.zone_name || ''}${o.slot_label ? ' · ' + o.slot_label : ''}`], ['Status', (o) => statusPill(o.status)], ['Data', (o) => fmtDate(o.created_at)]], r.pedidos, (o) => orderDetail(o.id)));
};
async function orderDetail(oid) {
  const o = await API.get(`/api/admin/pedidos/${oid}`);
  const addr = o.address_json ? JSON.parse(o.address_json) : null;
  const nota = h('input', { placeholder: 'Observação (opcional)', maxlength: 300 });
  const avisar = checkbox(true);
  let close;
  const act = async (status) => {
    if (status === 'cancelado' && !confirm('Cancelar o pedido? As peças voltam para o estoque.')) return;
    try { await API.post(`/api/admin/pedidos/${oid}/status`, { status, nota: nota.value, avisar_cliente: avisar.checked }); toast('Status atualizado'); close(); render(); } catch (e) { toast(e.message, 'err'); }
  };
  const condBox = h('div');
  if (o.status === 'condicional_com_cliente') {
    const inputs = {};
    condBox.append(h('h3', {}, 'Finalizar condicional'), h('p', { class: 'small muted' }, 'Informe quantas peças VOLTARAM. O restante é cobrado (Pix).'),
      o.items.map((i) => h('div', { class: 'sum-line' }, h('span', {}, `${i.name} (${i.size}) · levou ${i.qty}`), inputs[i.id] = h('input', { type: 'number', min: 0, max: i.qty, value: i.qty, style: { width: '80px' } }))),
      h('button', { class: 'btn', onclick: async () => {
        const devolvidos = Object.fromEntries(Object.entries(inputs).map(([k, el]) => [k, Number(el.value)]));
        try { await API.post(`/api/admin/pedidos/${oid}/condicional-finalizar`, { devolvidos }); toast('Condicional finalizado'); close(); render(); } catch (e) { toast(e.message, 'err'); }
      } }, 'Finalizar condicional'));
  }
  close = drawer(`Pedido ${o.code}`,
    h('p', {}, statusPill(o.status), ' ', h('span', { class: 'pill' }, o.type === 'condicional' ? 'Condicional' : 'Venda'), ' ', h('span', { class: 'pill' }, o.source)),
    h('div', { class: 'card' }, h('b', {}, o.customer_name), h('div', { class: 'small' }, `📱 ${o.customer_phone || '-'} · ✉️ ${o.customer_email || '-'}`),
      h('div', { class: 'small', style: { marginTop: '6px' } }, addr ? `📍 ${addr.street}, ${addr.number}${addr.complement ? ' - ' + addr.complement : ''} · ${addr.district} · ${addr.city}/${addr.state}${addr.reference ? ' · Ref: ' + addr.reference : ''}` : '🛍️ Retirada na loja'),
      h('div', { class: 'small' }, `🚗 ${o.zone_name}${o.slot_label ? ' · ' + o.slot_label : ''} · ${o.eta_text || ''}`),
      o.customer_phone ? h('a', { class: 'btn small ghost', style: { marginTop: '8px' }, href: `https://wa.me/${o.customer_phone}`, target: '_blank', rel: 'noopener' }, 'Abrir conversa no WhatsApp') : null),
    h('h3', { style: { marginTop: '18px' } }, 'Itens'),
    o.items.map((i) => h('div', { class: 'sum-line' }, h('span', {}, `${i.qty}× ${i.name} (${i.size}${i.color ? ' ' + i.color : ''})`), h('span', {}, brl(i.unit_cents * i.qty)))),
    o.discount_cents ? h('div', { class: 'sum-line disc' }, h('span', {}, `Descontos ${o.coupon_code ? '(' + o.coupon_code + ')' : ''}`), h('span', {}, '−' + brl(o.discount_cents))) : null,
    h('div', { class: 'sum-line' }, h('span', {}, 'Entrega'), h('span', {}, brl(o.shipping_cents))),
    o.gift_cents ? h('div', { class: 'sum-line' }, h('span', {}, '🎁 Embrulho presente'), h('span', {}, brl(o.gift_cents))) : null,
    h('div', { class: 'sum-line total' }, h('span', {}, 'Total'), h('span', {}, brl(o.total_cents))),
    h('p', { class: 'small muted' }, `Pagamento: ${o.payment_method || '-'}${o.installments > 1 ? ` em ${o.installments}x` : ''} · ${o.payment_status}`),
    o.gift_message ? h('p', {}, '💌 Cartão: ', h('i', {}, o.gift_message)) : null,
    o.notes ? h('p', {}, '📝 ', o.notes) : null,
    o.proximos.length ? h('div', { class: 'card', style: { marginTop: '16px' } }, h('h3', {}, 'Próximo passo'), nota, h('label', { class: 'check', style: { margin: '10px 0' } }, avisar, 'Avisar a cliente pelo WhatsApp'),
      h('div', { class: 'chips' }, o.proximos.map((s) => h('button', { class: `btn small ${s === 'cancelado' ? 'danger' : ''}`, onclick: () => act(s) }, ACTION[s] || o.status_label[s])))) : null,
    o.status === 'aguardando_pagamento' ? h('button', { class: 'btn small ghost', style: { marginTop: '10px' }, onclick: async () => { if (!confirm('Confirmar que o pagamento foi recebido por fora do sistema?')) return; await API.post(`/api/admin/pedidos/${oid}/marcar-pago`); toast('Marcado como pago'); close(); render(); } }, 'Recebi o pagamento por fora') : null,
    condBox,
    h('h3', { style: { marginTop: '18px' } }, 'Histórico'),
    h('ul', {}, o.events.map((e) => h('li', { class: 'small' }, `${fmtDate(e.created_at)} — ${e.note || o.status_label[e.status] || e.status}${e.by_name ? ' (' + e.by_name + ')' : ''}`))),
    h('button', { class: 'btn small ghost', onclick: () => window.print() }, '🖨️ Imprimir'));
}

PAGES.produtos = async () => {
  const list = await API.get('/api/admin/produtos');
  const q = h('input', { placeholder: 'Buscar peça', style: { maxWidth: '260px' }, oninput: () => draw() });
  const box = h('div');
  const draw = () => {
    const t = q.value.toLowerCase();
    box.replaceChildren(table([
      ['', (p) => productVisual({ ...p, category: p.category }, 'thumb')], ['Peça', (p) => h('b', {}, p.name)], ['Categoria', (p) => p.category || '-'],
      ['Preço', (p) => brl(p.price_cents)], ['Estoque', (p) => h('span', { class: `pill ${p.stock === 0 ? 'err' : p.stock <= 3 ? 'warn' : 'ok'}` }, p.stock)],
      ['Status', (p) => (p.active ? 'Ativo' : 'Oculto') + (p.featured ? ' · ★' : '') + (p.is_new ? ' · Novo' : '')]],
    list.filter((p) => p.name.toLowerCase().includes(t)), (p) => productForm(p.id)));
  };
  draw();
  content.replaceChildren(h('div', { class: 'topline' }, h('h1', { style: { margin: 0 } }, 'Produtos e estoque'), h('div', {}, q, ' ', h('button', { class: 'btn', onclick: () => productForm(null) }, '+ Nova peça'), ' ', h('button', { class: 'btn ghost', onclick: categoriesForm }, 'Categorias'))), box);
};
async function productForm(idv) {
  const [p, cats, all] = await Promise.all([idv ? API.get(`/api/admin/produtos/${idv}`) : Promise.resolve({ variants: [{ size: 'P', color: '', stock: 0, active: 1 }, { size: 'M', color: '', stock: 0, active: 1 }, { size: 'G', color: '', stock: 0, active: 1 }], images: [], related: [], active: 1, allow_conditional: 1, color_hex: '#d6457a' }), API.get('/api/admin/categorias'), API.get('/api/admin/produtos')]);
  const f = {
    name: h('input', { value: p.name || '', maxlength: 100 }),
    category_id: h('select', {}, h('option', { value: '' }, '—'), cats.map((c) => h('option', { value: c.id, selected: p.category_id === c.id ? true : null }, c.name))),
    price: money(p.price_cents), compare: money(p.compare_at_cents),
    description: h('textarea', { rows: 4, maxlength: 4000, value: p.description || '' }),
    composition: h('input', { value: p.composition || '', maxlength: 300 }), care: h('input', { value: p.care || '', maxlength: 500 }),
    color_hex: h('input', { type: 'color', value: p.color_hex || '#d6457a' }),
    active: checkbox(p.active), featured: checkbox(p.featured), is_new: checkbox(p.is_new), allow_conditional: checkbox(p.allow_conditional),
    related: h('select', { multiple: true, size: 5 }, all.filter((x) => x.id !== p.id).map((x) => h('option', { value: x.id, selected: (p.related || []).includes(x.id) ? true : null }, x.name))),
  };
  f.description.value = p.description || '';
  const vbox = h('div');
  const variants = p.variants.map((v) => ({ ...v }));
  const drawV = () => vbox.replaceChildren(h('div', { class: 'vrow small muted' }, h('span', {}, 'Tamanho'), h('span', {}, 'Cor'), h('span', {}, 'SKU'), h('span', {}, 'Estoque'), h('span', {}, 'Ativo'), h('span')),
    ...variants.map((v, i) => h('div', { class: 'vrow' },
      h('input', { value: v.size, oninput: (e) => { v.size = e.target.value; } }), h('input', { value: v.color || '', oninput: (e) => { v.color = e.target.value; } }), h('input', { value: v.sku || '', oninput: (e) => { v.sku = e.target.value; } }),
      h('input', { type: 'number', min: 0, value: v.stock, oninput: (e) => { v.stock = Number(e.target.value); } }), h('input', { type: 'checkbox', checked: !!v.active, onchange: (e) => { v.active = e.target.checked; } }),
      h('button', { class: 'link', title: 'Remover', onclick: () => { variants.splice(i, 1); drawV(); } }, '×'))),
    h('button', { class: 'link', onclick: () => { variants.push({ size: '', color: '', stock: 0, active: 1 }); drawV(); } }, '+ tamanho/cor'));
  drawV();
  const photos = h('div', { class: 'photos' });
  const drawPhotos = (imgs) => photos.replaceChildren(...imgs.map((im) => h('div', { class: 'ph' }, h('img', { src: '/uploads/' + encodeURIComponent(im.file), alt: '' }),
    h('button', { title: 'Excluir foto', onclick: async () => { await API.del(`/api/admin/imagens/${im.id}`); const np = await API.get(`/api/admin/produtos/${p.id}`); drawPhotos(np.images); } }, '×'))));
  drawPhotos(p.images);
  const upload = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', multiple: true, onchange: async (e) => {
    for (const file of e.target.files) {
      if (file.size > 4 * 1024 * 1024) { toast(`${file.name}: máximo 4 MB`, 'err'); continue; }
      try { await API.req('POST', `/api/admin/produtos/${p.id}/imagens`, file, { headers: { 'Content-Type': file.type, 'X-Alt': f.name.value.slice(0, 100) } }); } catch (err) { toast(err.message, 'err'); }
    }
    const np = await API.get(`/api/admin/produtos/${p.id}`); drawPhotos(np.images); toast('Fotos enviadas');
  } });
  const close = drawer(idv ? 'Editar peça' : 'Nova peça',
    h('div', { class: 'form-grid' },
      field('Nome da peça', f.name, true), field('Categoria', f.category_id), field('Cor do cartão (sem foto)', f.color_hex),
      field('Preço (R$)', f.price), field('Preço "de" (riscado, opcional)', f.compare),
      field('Descrição', f.description, true), field('Composição', f.composition), field('Cuidados', f.care),
      h('div', { class: 'full', style: { display: 'flex', gap: '18px', flexWrap: 'wrap', marginTop: '12px' } },
        h('label', { class: 'check' }, f.active, 'Visível na loja'), h('label', { class: 'check' }, f.featured, 'Destaque'), h('label', { class: 'check' }, f.is_new, 'Novidade'), h('label', { class: 'check' }, f.allow_conditional, 'Pode ir em condicional'))),
    h('h3', { style: { marginTop: '18px' } }, 'Tamanhos e estoque'), vbox,
    idv ? [h('h3', { style: { marginTop: '18px' } }, 'Fotos'), photos, upload, h('p', { class: 'small muted' }, 'JPG, PNG ou WEBP até 4 MB. A primeira foto é a capa.')] : h('p', { class: 'small muted' }, 'Salve a peça para poder enviar fotos.'),
    field('Complete o look (segure Ctrl para escolher várias)', f.related, true),
    h('div', { style: { display: 'flex', gap: '10px', marginTop: '20px' } },
      h('button', { class: 'btn', onclick: async () => {
        const body = { name: f.name.value, category_id: f.category_id.value ? Number(f.category_id.value) : null, price_cents: toCents(f.price.value), compare_at_cents: f.compare.value ? toCents(f.compare.value) : null,
          description: f.description.value, composition: f.composition.value, care: f.care.value, color_hex: f.color_hex.value,
          active: f.active.checked, featured: f.featured.checked, is_new: f.is_new.checked, allow_conditional: f.allow_conditional.checked,
          variants: variants.filter((v) => v.size.trim()).map((v) => ({ id: v.id, size: v.size, color: v.color || '', sku: v.sku || '', stock: Number(v.stock) || 0, active: !!v.active })),
          related: [...f.related.selectedOptions].map((o) => Number(o.value)) };
        try { const r = await (idv ? API.put(`/api/admin/produtos/${idv}`, body) : API.post('/api/admin/produtos', body)); toast('Peça salva 💖'); close(); render(); if (!idv) productForm(r.id); } catch (e) { toast(e.message, 'err'); }
      } }, 'Salvar'),
      idv ? h('button', { class: 'btn ghost', onclick: async () => { if (!confirm('Ocultar esta peça da loja?')) return; await API.del(`/api/admin/produtos/${idv}`); toast('Peça ocultada'); close(); render(); } }, 'Ocultar da loja') : null));
}
async function categoriesForm() {
  const cats = await API.get('/api/admin/categorias');
  const name = h('input', { placeholder: 'Nova categoria' });
  drawer('Categorias',
    cats.map((c) => { const n = h('input', { value: c.name }); const pos = h('input', { type: 'number', value: c.position, style: { width: '70px' } }); const act = checkbox(c.active);
      return h('div', { class: 'vrow', style: { gridTemplateColumns: '1fr 80px 70px 90px' } }, n, pos, act, h('button', { class: 'btn small ghost', onclick: async () => { try { await API.put(`/api/admin/categorias/${c.id}`, { name: n.value, position: Number(pos.value), active: act.checked }); toast('Salvo'); } catch (e) { toast(e.message, 'err'); } } }, 'Salvar')); }),
    h('div', { class: 'notify', style: { marginTop: '14px' } }, name, h('button', { class: 'btn small', onclick: async () => { try { await API.post('/api/admin/categorias', { name: name.value }); toast('Categoria criada'); document.querySelector('.drawer-bg').remove(); categoriesForm(); } catch (e) { toast(e.message, 'err'); } } }, 'Adicionar')));
}

PAGES.clientes = async () => {
  const q = h('input', { placeholder: 'Buscar por nome, e-mail ou telefone', value: A.cliSearch || '', style: { maxWidth: '320px' } });
  q.addEventListener('change', () => { A.cliSearch = q.value; render(); });
  const list = await API.get(`/api/admin/clientes?busca=${encodeURIComponent(A.cliSearch || '')}`);
  content.replaceChildren(h('div', { class: 'topline' }, h('h1', { style: { margin: 0 } }, 'Clientes'), q),
    h('p', { class: 'small muted' }, '🔒 Visível apenas para ADM Dev e Dona. Cada consulta fica registrada (LGPD).'),
    table([['Nome', (c) => h('b', {}, c.name)], ['WhatsApp', (c) => c.phone || '-'], ['E-mail', (c) => c.email], ['Pedidos', (c) => c.pedidos], ['Total comprado', (c) => brl(c.total)], ['Aceita ofertas', (c) => (c.marketing_consent ? 'Sim' : 'Não')], ['Desde', (c) => fmtDate(c.created_at)]], list,
      async (c) => { const d = await API.get(`/api/admin/clientes/${c.id}`);
        drawer(d.name, h('p', {}, `📱 ${d.phone || '-'} · ✉️ ${d.email}`), d.birthday ? h('p', {}, `🎂 ${d.birthday.split('-').reverse().join('/')}`) : null,
          h('h3', {}, 'Endereços'), d.enderecos.map((a) => h('p', { class: 'small' }, `${a.street}, ${a.number} · ${a.district} · ${a.city}/${a.state}`)),
          h('h3', {}, 'Pedidos'), d.pedidos.map((o) => h('div', { class: 'sum-line' }, h('span', {}, `${o.code} · ${fmtDate(o.created_at)}`), h('span', {}, brl(o.total_cents), ' ', statusPill(o.status))))); }));
};

PAGES.cupons = async () => {
  const list = await API.get('/api/admin/cupons');
  const KIND = { percentual: '% de desconto', fixo: 'Valor fixo (R$)', frete_gratis: 'Frete grátis' };
  content.replaceChildren(h('div', { class: 'topline' }, h('h1', { style: { margin: 0 } }, 'Cupons de desconto'), h('button', { class: 'btn', onclick: () => couponForm(null) }, '+ Novo cupom')),
    table([['Código', (c) => h('b', {}, c.code)], ['Tipo', (c) => KIND[c.kind]], ['Valor', (c) => (c.kind === 'percentual' ? `${c.value}%` : c.kind === 'fixo' ? brl(c.value) : '-')], ['Mínimo', (c) => brl(c.min_order_cents)],
      ['Usos', (c) => `${c.used_count}${c.max_uses ? '/' + c.max_uses : ''}`], ['Validade', (c) => `${c.starts_at || '...'} → ${c.ends_at || '...'}`], ['Ativo', (c) => (c.active ? '✅' : '—')]], list, couponForm));
  function couponForm(c) {
    c = c || { kind: 'percentual', value: 10, min_order_cents: 0, once_per_customer: 1, active: 1 };
    const f = { code: h('input', { value: c.code || '', style: { textTransform: 'uppercase' } }), kind: h('select', {}, Object.entries(KIND).map(([k, t]) => h('option', { value: k, selected: c.kind === k ? true : null }, t))),
      value: h('input', { value: c.kind === 'fixo' ? centsInput(c.value) : c.value }), min: money(c.min_order_cents), max: h('input', { type: 'number', value: c.max_uses || '' }),
      starts: h('input', { type: 'date', value: c.starts_at || '' }), ends: h('input', { type: 'date', value: c.ends_at || '' }), desc: h('input', { value: c.description || '' }),
      once: checkbox(c.once_per_customer), first: checkbox(c.first_purchase_only), active: checkbox(c.active) };
    const close = drawer(c.id ? `Cupom ${c.code}` : 'Novo cupom', h('div', { class: 'form-grid' },
      field('Código', f.code), field('Tipo', f.kind), field('Valor (% ou R$)', f.value), field('Compra mínima (R$)', f.min), field('Limite de usos (vazio = sem limite)', f.max), field('Descrição interna', f.desc),
      field('Começa em', f.starts), field('Termina em', f.ends),
      h('div', { class: 'full', style: { display: 'flex', gap: '18px', flexWrap: 'wrap', marginTop: '12px' } }, h('label', { class: 'check' }, f.once, 'Uma vez por cliente'), h('label', { class: 'check' }, f.first, 'Só primeira compra'), h('label', { class: 'check' }, f.active, 'Ativo'))),
      h('button', { class: 'btn', style: { marginTop: '18px' }, onclick: async () => {
        const body = { code: f.code.value, kind: f.kind.value, value: f.kind.value === 'fixo' ? toCents(f.value.value) : Number(f.value.value) || 0, min_order_cents: toCents(f.min.value), max_uses: f.max.value ? Number(f.max.value) : null,
          starts_at: f.starts.value || null, ends_at: f.ends.value || null, description: f.desc.value, once_per_customer: f.once.checked, first_purchase_only: f.first.checked, active: f.active.checked };
        try { await (c.id ? API.put(`/api/admin/cupons/${c.id}`, body) : API.post('/api/admin/cupons', body)); toast('Cupom salvo'); close(); render(); } catch (e) { toast(e.message, 'err'); }
      } }, 'Salvar cupom'));
  }
};

PAGES.entregas = async () => {
  const r = await API.get('/api/admin/entregas');
  const KIND = { cidade: 'Entrega na cidade', encomenda: 'Encomenda (outras cidades)', retirada: 'Retirada na loja' };
  const SK = { comercial: 'Horário comercial', noite: 'Noite', sabado: 'Sábado', domingo_feriado: 'Domingo/feriado' };
  content.replaceChildren(h('h1', {}, 'Entregas'),
    h('p', { class: 'muted' }, 'Defina onde a loja entrega, quanto custa, prazos e horários extras (noite, sábado, feriado). As mudanças valem na hora no site e no WhatsApp.'),
    h('div', { class: 'topline' }, h('h3', { style: { margin: 0 } }, 'Formas de entrega'), h('button', { class: 'btn small', onclick: () => zoneForm(null) }, '+ Nova')),
    table([['Nome', (z) => h('b', {}, z.name)], ['Tipo', (z) => KIND[z.kind]], ['Cidades/bairros', (z) => z.match_text || '-'], ['Preço', (z) => brl(z.price_cents)], ['Grátis acima de', (z) => (z.free_above_cents != null ? brl(z.free_above_cents) : '-')], ['Prazo', (z) => z.eta_text], ['Ativo', (z) => (z.active ? '✅' : '—')]], r.zonas, zoneForm),
    h('div', { class: 'topline', style: { marginTop: '26px' } }, h('h3', { style: { margin: 0 } }, 'Horários de entrega na cidade'), h('button', { class: 'btn small', onclick: () => slotForm(null) }, '+ Novo')),
    table([['Horário', (s) => h('b', {}, s.label)], ['Tipo', (s) => SK[s.kind]], ['Taxa extra', (s) => brl(s.extra_cents)], ['Ativo', (s) => (s.active ? '✅' : '—')]], r.horarios, slotForm));
  function zoneForm(z) {
    z = z || { kind: 'cidade', price_cents: 0, active: 1, position: 0 };
    const f = { name: h('input', { value: z.name || '' }), kind: h('select', {}, Object.entries(KIND).map(([k, t]) => h('option', { value: k, selected: z.kind === k ? true : null }, t))),
      match: h('textarea', { rows: 2, value: z.match_text || '' }), price: money(z.price_cents), free: h('input', { value: z.free_above_cents != null ? centsInput(z.free_above_cents) : '' }), eta: h('input', { value: z.eta_text || '' }), pos: h('input', { type: 'number', value: z.position }), active: checkbox(z.active) };
    f.match.value = z.match_text || '';
    const close = drawer(z.id ? z.name : 'Nova forma de entrega', h('div', { class: 'form-grid' }, field('Nome', f.name), field('Tipo', f.kind),
      field('Cidades atendidas (separe por vírgula). Para bairros: Cidade:Bairro', f.match, true), field('Preço (R$)', f.price), field('Grátis acima de (R$, vazio = nunca)', f.free), field('Prazo exibido', f.eta), field('Ordem', f.pos),
      h('label', { class: 'check full', style: { marginTop: '10px' } }, f.active, 'Ativa')),
      h('button', { class: 'btn', style: { marginTop: '16px' }, onclick: async () => {
        const body = { name: f.name.value, kind: f.kind.value, match_text: f.match.value, price_cents: toCents(f.price.value), free_above_cents: f.free.value ? toCents(f.free.value) : null, eta_text: f.eta.value, position: Number(f.pos.value) || 0, active: f.active.checked };
        try { await (z.id ? API.put(`/api/admin/entregas/zonas/${z.id}`, body) : API.post('/api/admin/entregas/zonas', body)); toast('Salvo'); close(); render(); } catch (e) { toast(e.message, 'err'); }
      } }, 'Salvar'));
  }
  function slotForm(s) {
    s = s || { kind: 'noite', extra_cents: 0, active: 1, position: 0 };
    const f = { label: h('input', { value: s.label || '' }), kind: h('select', {}, Object.entries(SK).map(([k, t]) => h('option', { value: k, selected: s.kind === k ? true : null }, t))), extra: money(s.extra_cents), pos: h('input', { type: 'number', value: s.position }), active: checkbox(s.active) };
    const close = drawer(s.id ? s.label : 'Novo horário', h('div', { class: 'form-grid' }, field('Texto exibido', f.label, true), field('Tipo', f.kind), field('Taxa extra (R$)', f.extra), field('Ordem', f.pos), h('label', { class: 'check', style: { marginTop: '30px' } }, f.active, 'Ativo')),
      h('button', { class: 'btn', style: { marginTop: '16px' }, onclick: async () => {
        const body = { label: f.label.value, kind: f.kind.value, extra_cents: toCents(f.extra.value), position: Number(f.pos.value) || 0, active: f.active.checked };
        try { await (s.id ? API.put(`/api/admin/entregas/horarios/${s.id}`, body) : API.post('/api/admin/entregas/horarios', body)); toast('Salvo'); close(); render(); } catch (e) { toast(e.message, 'err'); }
      } }, 'Salvar'));
  }
};

PAGES.atendente = async () => {
  const tab = A.waTab || 'simulador';
  const tabs = h('div', { class: 'chips', style: { marginBottom: '16px' } }, [['simulador', '🧪 Testar atendente'], ['conversas', '💬 Conversas reais']].map(([k, t]) => h('button', { class: `chip ${tab === k ? 'on' : ''}`, onclick: () => { A.waTab = k; render(); } }, t)));
  if (tab === 'simulador') {
    const phone = '5500000000000';
    const chat = h('div', { class: 'chat' });
    const input = h('input', { placeholder: 'Digite como se fosse a cliente…', maxlength: 500 });
    const loadLog = async () => {
      const msgs = await API.get(`/api/admin/bot/conversas/${phone}`);
      chat.replaceChildren(...msgs.map((m) => h('div', { class: `msg ${m.direction}` }, waText(m.body))));
      chat.scrollTop = chat.scrollHeight;
    };
    const send = async (t) => { const text = t || input.value.trim(); if (!text) return; input.value = ''; await API.post('/api/admin/bot/simular', { telefone: phone, texto: text, nome: 'Cliente Teste' }); await loadLog(); };
    const form = h('form', { class: 'phone-input' }, input, h('button', { 'aria-label': 'Enviar' }, '➤'));
    form.addEventListener('submit', (e) => { e.preventDefault(); send(); });
    content.replaceChildren(h('h1', {}, 'Atendente WhatsApp'), tabs,
      h('div', { class: 'two' },
        h('div', { class: 'phone' }, h('div', { class: 'phone-head' }, h('div', { class: 'av' }, 'SB'), h('div', {}, h('b', {}, 'Silvia Braga Modas'), h('div', { class: 'small' }, 'online'))), chat,
          h('div', { class: 'quick' }, ['oi', '1', '2', 'carrinho', 'paguei', 'atendente', 'menu'].map((q) => h('button', { type: 'button', onclick: () => send(q) }, q))), form),
        h('div', { class: 'card' }, h('h3', {}, 'Como testar'), h('ol', {}, h('li', {}, 'Digite "oi" para começar.'), h('li', {}, 'Responda com os números das opções.'), h('li', {}, 'Monte o carrinho, escolha a entrega e confirme.'), h('li', {}, 'Digite "paguei" para simular o Pix (só no modo demonstração).'), h('li', {}, 'Veja o pedido aparecer em Pedidos e o aviso em Início.')),
          h('p', { class: 'small muted' }, 'O atendente usa o mesmo estoque, preços, cupons e entregas do site. Os textos podem ser editados em Configurações › Atendente.'),
          h('button', { class: 'btn ghost small', onclick: async () => { await API.post('/api/admin/bot/simular/reiniciar', { telefone: phone }); loadLog(); } }, 'Reiniciar conversa de teste'))));
    await loadLog();
    return;
  }
  const list = await API.get('/api/admin/bot/conversas');
  const right = h('div', { class: 'card' }, h('p', { class: 'muted' }, 'Escolha uma conversa.'));
  const open = async (c) => {
    const msgs = await API.get(`/api/admin/bot/conversas/${c.phone}`);
    const t = h('input', { placeholder: 'Responder como equipe…' });
    right.replaceChildren(h('div', { class: 'topline' }, h('h3', { style: { margin: 0 } }, `+${c.phone}`),
      h('button', { class: 'btn small ' + (c.human_mode ? '' : 'ghost'), onclick: async () => { await API.post(`/api/admin/bot/conversas/${c.phone}/modo`, { humano: !c.human_mode }); toast(c.human_mode ? 'Atendente virtual reativado' : 'Você assumiu a conversa'); render(); } }, c.human_mode ? '🤖 Devolver ao atendente virtual' : '🙋 Assumir conversa')),
    h('div', { class: 'chat', style: { maxHeight: '420px', background: '#ece5dd', borderRadius: '12px' } }, msgs.map((m) => h('div', { class: `msg ${m.direction}` }, waText(m.body)))),
    h('div', { class: 'notify' }, t, h('button', { class: 'btn small', onclick: async () => { try { await API.post(`/api/admin/bot/conversas/${c.phone}/responder`, { texto: t.value }); toast('Enviado'); open(c); } catch (e) { toast(e.message, 'err'); } } }, 'Enviar')));
  };
  content.replaceChildren(h('h1', {}, 'Atendente WhatsApp'), tabs,
    h('div', { class: 'wa' }, h('div', { class: 'card wa-list', style: { padding: 0, overflow: 'hidden' } }, list.length ? list.map((c) => h('button', { onclick: () => open(c) }, h('b', {}, `+${c.phone}`), c.human_mode ? ' 🙋' : '', h('div', { class: 'small muted' }, (c.ultima || '').slice(0, 60)))) : h('p', { class: 'muted', style: { padding: '14px' } }, 'Nenhuma conversa ainda.')), right));
};

PAGES.acessos = async () => {
  const r = await API.get('/api/admin/acessos');
  content.replaceChildren(h('div', { class: 'topline' }, h('h1', { style: { margin: 0 } }, 'Acessos ao painel'), h('button', { class: 'btn', onclick: () => userForm(null) }, '+ Novo acesso')),
    h('div', { class: 'card', style: { marginBottom: '16px' } }, h('b', {}, 'Quem pode o quê'), h('ul', { class: 'small' },
      h('li', {}, h('b', {}, 'ADM Dev: '), 'tudo, inclusive criar outros devs e configurações técnicas.'),
      h('li', {}, h('b', {}, 'Dona (Sr.Braga): '), 'tudo da loja — pedidos, clientes, produtos, cupons, entregas, atendente, acessos e configurações.'),
      h('li', {}, h('b', {}, 'Funcionário(a): '), 'somente produtos e estoque. Não vê clientes nem pedidos.'))),
    table([['Nome', (u) => h('b', {}, u.name)], ['Login', (u) => u.username], ['Perfil', (u) => r.papeis[u.role]], ['Status', (u) => (u.active ? h('span', { class: 'pill ok' }, 'Ativo') : h('span', { class: 'pill err' }, 'Bloqueado'))],
      ['Último acesso', (u) => fmtDate(u.last_login_at) || 'nunca']], r.usuarios, userForm));
  function showSecret(title, login, senha) {
    drawer(title, h('p', {}, 'Envie estes dados para a pessoa por um canal seguro. ', h('b', {}, 'A senha aparece só agora'), ' e deverá ser trocada no primeiro acesso.'),
      h('div', { class: 'secret' }, `Endereço: ${location.origin}/admin.html\nLogin: ${login}\nSenha temporária: ${senha}`),
      h('button', { class: 'btn', onclick: async () => { await navigator.clipboard.writeText(`Painel Silvia Braga Modas\n${location.origin}/admin.html\nLogin: ${login}\nSenha temporária: ${senha}`); toast('Copiado'); } }, 'Copiar'));
  }
  function userForm(u) {
    const isNew = !u; u = u || { role: 'funcionario', active: 1 };
    const roles = Object.entries(r.papeis).filter(([k]) => k !== 'dev' || A.me.role === 'dev');
    const f = { name: h('input', { value: u.name || '' }), username: h('input', { value: u.username || '', disabled: !isNew, placeholder: 'ex.: ana.loja' }), email: h('input', { value: u.email || '', type: 'email' }),
      role: h('select', {}, roles.map(([k, t]) => h('option', { value: k, selected: u.role === k ? true : null }, t))), active: checkbox(u.active) };
    const close = drawer(isNew ? 'Novo acesso' : `Acesso de ${u.name}`, h('div', { class: 'form-grid' }, field('Nome', f.name), field('Login', f.username), isNew ? field('E-mail (opcional)', f.email) : null, field('Perfil', f.role),
      !isNew ? h('label', { class: 'check', style: { marginTop: '30px' } }, f.active, 'Acesso ativo') : null),
      h('div', { style: { display: 'flex', gap: '10px', marginTop: '18px', flexWrap: 'wrap' } },
        h('button', { class: 'btn', onclick: async () => {
          try {
            if (isNew) { const x = await API.post('/api/admin/acessos', { name: f.name.value, username: f.username.value, email: f.email.value, role: f.role.value }); close(); render(); showSecret('Acesso criado 🔑', f.username.value, x.senha_temporaria); }
            else { await API.put(`/api/admin/acessos/${u.id}`, { name: f.name.value, role: f.role.value, active: f.active.checked }); toast('Acesso atualizado'); close(); render(); }
          } catch (e) { toast(e.message, 'err'); }
        } }, 'Salvar'),
        !isNew ? h('button', { class: 'btn ghost', onclick: async () => { if (!confirm(`Gerar nova senha temporária para ${u.name}?`)) return; try { const x = await API.post(`/api/admin/acessos/${u.id}/resetar-senha`); close(); showSecret('Nova senha gerada', u.username, x.senha_temporaria); } catch (e) { toast(e.message, 'err'); } } }, 'Resetar senha') : null));
  }
};

// Formulário automático de configurações: qualquer campo novo aparece sozinho aqui
const LABELS = {
  loja: ['Dados da loja (aparecem no rodapé — exigidos por lei)', { nome_fantasia: 'Nome da loja', razao_social: 'Razão social', cnpj: 'CNPJ', endereco: 'Endereço completo', email: 'E-mail de atendimento', whatsapp: 'WhatsApp da loja (com DDI e DDD, só números)', instagram: 'Instagram', horario: 'Horário de funcionamento', slogan: 'Frase da marca', cor_principal: 'Cor principal', cor_destaque: 'Cor de destaque (dourado)' }],
  vitrine: ['Vitrine (página inicial)', { titulo: 'Título principal', subtitulo: 'Subtítulo', faixa_aviso: 'Faixa de aviso no topo' }],
  pagamento: ['Pagamento', { pix_ativo: 'Aceitar Pix', cartao_ativo: 'Aceitar cartão', parcelas_sem_juros: 'Máximo de parcelas sem juros', parcela_minima_cents: 'Parcela mínima (R$)', pix_desconto_pct: 'Desconto no Pix (%)', expira_pix_min: 'Pix expira em (minutos)' }],
  extras: ['Extras', { embrulho_presente_ativo: 'Oferecer embrulho para presente', embrulho_presente_cents: 'Preço do embrulho (R$)', condicional_ativa: 'Oferecer condicional', condicional_max_pecas: 'Máximo de peças no condicional', condicional_prazo_horas: 'Prazo do condicional (horas)', pedido_minimo_cents: 'Pedido mínimo (R$)' }],
  equipe: ['Quem recebe as solicitações no WhatsApp', { notificar_whatsapp: 'Números (um por linha, com 55 + DDD)' }],
  frases_do_dia: ['Frases do dia da Sr.Braga 💖', null],
  bot: ['Atendente virtual (textos)', { ativo: 'Atendente ligado', nome_assistente: 'Nome da assistente', saudacao: 'Saudação ({nome}, {assistente}, {loja})', fora_horario: 'Mensagem fora do horário', menu: 'Opções do menu (uma por linha — mantenha a ordem: catálogo, pedidos, condicional, atendente)', pedido_confirmado: 'Pagamento confirmado ({codigo}, {prazo})', chamar_atendente: 'Ao chamar atendente', despedida: 'Despedida' }],
  lgpd: ['LGPD — Encarregado de dados', { encarregado_nome: 'Nome do encarregado (DPO)', encarregado_email: 'E-mail para pedidos de privacidade' }],
};
PAGES.config = async () => {
  const all = await API.get('/api/admin/config');
  const key = A.cfgTab || 'loja';
  const tabs = h('div', { class: 'chips', style: { marginBottom: '16px' } }, Object.keys(LABELS).map((k) => h('button', { class: `chip ${key === k ? 'on' : ''}`, onclick: () => { A.cfgTab = k; render(); } }, LABELS[k][0].split(' (')[0])));
  const val = all[key]; const labels = LABELS[key][1]; const inputs = {};
  let formBody;
  if (Array.isArray(val)) {
    inputs.__list = h('textarea', { rows: 14 }); inputs.__list.value = val.join('\n');
    formBody = [h('p', { class: 'small muted' }, 'Uma frase por linha. Cada dia aparece uma diferente quando a Sr.Braga entra no painel.'), inputs.__list];
  } else {
    formBody = h('div', { class: 'form-grid' }, Object.entries(val).filter(([k]) => !['logo', 'banner'].includes(k)).map(([k, v]) => {
      const lbl = (labels && labels[k]) || k;
      let el;
      if (typeof v === 'boolean') el = checkbox(v);
      else if (Array.isArray(v)) { el = h('textarea', { rows: 4 }); el.value = v.join('\n'); }
      else if (k.endsWith('_cents')) el = money(v);
      else if (typeof v === 'number') el = h('input', { type: 'number', value: v });
      else if (k.startsWith('cor_')) el = h('input', { type: 'color', value: v });
      else if (String(v).length > 60) { el = h('textarea', { rows: 3 }); el.value = v; }
      else el = h('input', { value: v });
      inputs[k] = { el, v };
      return typeof v === 'boolean' ? h('label', { class: 'check full', style: { marginTop: '12px' } }, el, lbl) : field(lbl, el, String(v).length > 60 || Array.isArray(v));
    }));
  }
  const save = async () => {
    let body;
    if (inputs.__list) body = inputs.__list.value.split('\n').map((s) => s.trim()).filter(Boolean);
    else body = Object.fromEntries(Object.entries(inputs).map(([k, { el, v }]) => [k, typeof v === 'boolean' ? el.checked : Array.isArray(v) ? el.value.split('\n').map((s) => s.trim()).filter(Boolean) : k.endsWith('_cents') ? toCents(el.value) : typeof v === 'number' ? Number(el.value) : el.value]));
    try { await API.put(`/api/admin/config/${key}`, body); toast('Configurações salvas ✨'); } catch (e) { toast(e.message, 'err'); }
  };
  let brand = null;
  if (key === 'loja' || key === 'vitrine') {
    const tipo = key === 'loja' ? 'logo' : 'banner'; const atual = key === 'loja' ? val.logo : val.banner;
    const inp = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', onchange: async (e) => {
      const file = e.target.files[0]; if (!file) return;
      try { await API.req('POST', `/api/admin/marca/${tipo}`, file, { headers: { 'Content-Type': file.type } }); toast('Imagem atualizada ✨'); render(); } catch (err) { toast(err.message, 'err'); }
    } });
    brand = h('div', { class: 'card', style: { marginBottom: '16px' } },
      h('h3', {}, tipo === 'logo' ? 'Logo da loja' : 'Foto de capa (fachada, faixa da loja ou coleção)'),
      h('p', { class: 'small muted' }, tipo === 'logo' ? 'Use o logo do Instagram da loja (PNG com fundo transparente fica perfeito). Aparece no topo do site.' : 'Aparece grande na página inicial. Foto na horizontal fica melhor.'),
      atual ? h('img', { src: '/uploads/' + encodeURIComponent(atual), alt: '', style: { maxHeight: tipo === 'logo' ? '90px' : '180px', borderRadius: '10px', margin: '8px 0', background: '#f3ece9' } }) : null,
      inp, atual ? h('button', { class: 'link', style: { marginLeft: '12px' }, onclick: async () => { await API.del(`/api/admin/marca/${tipo}`); render(); } }, 'Remover') : null);
  }
  content.replaceChildren(h('h1', {}, 'Configurações'), tabs, brand, h('div', { class: 'card' }, h('h3', {}, LABELS[key][0]), formBody, h('button', { class: 'btn', style: { marginTop: '18px' }, onclick: save }, 'Salvar')));
};

PAGES.auditoria = async () => {
  const list = await API.get('/api/admin/auditoria');
  content.replaceChildren(h('h1', {}, 'Auditoria'), h('p', { class: 'muted' }, 'Registro de logins, alterações e acessos a dados de clientes. Guardado por 12 meses.'),
    table([['Quando', (a) => fmtDate(a.created_at)], ['Quem', (a) => (a.name ? `${a.name} (${ROLE[a.role] || a.role})` : '-')], ['Ação', (a) => h('b', {}, a.action.replace(/_/g, ' '))], ['Detalhe', (a) => a.detail || ''], ['IP', (a) => a.ip || '']], list));
};

// ================== Início ==================
async function boot() {
  try {
    if (!A.me) { const r = await API.get('/api/auth/eu'); A.me = r.usuario; }
    if (!A.me || A.me.role === 'cliente') return loginScreen();
    if (A.me.must_change_password) return forceChangePassword();
    A.page = MENU.find((m) => can(m[3]))[0];
    shell(); render();
    setInterval(async () => { try { const r = await API.get('/api/admin/resumo'); const n = (r.notificacoes || []).length; if (n > notifCount) toast(`🔔 ${n - notifCount} novo(s) aviso(s)`); notifCount = n; drawSide(); } catch { /* sessão expirou */ } }, 60000);
  } catch { loginScreen(); }
}
boot();
