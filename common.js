// Funções compartilhadas pela loja e pelo painel.
// SEGURANÇA: nada vindo do servidor é inserido como HTML. Tudo passa por textContent (h()),
// o que impede ataques de XSS mesmo que alguém cadastre um nome de produto malicioso.
'use strict';

// append/replaceChildren ignoram null/false (evita aparecer "null" na tela)
for (const m of ['append', 'replaceChildren']) {
  const orig = Element.prototype[m];
  Element.prototype[m] = function (...a) { return orig.apply(this, a.flat(Infinity).filter((x) => x != null && x !== false)); };
}

const API = {
  csrf: null,
  async req(method, url, body, extra = {}) {
    const headers = { ...(extra.headers || {}) };
    let payload = body;
    if (body !== undefined && !(body instanceof Blob)) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
    if (method !== 'GET' && API.csrf) headers['X-CSRF-Token'] = API.csrf;
    const r = await fetch(url, { method, headers, body: payload, credentials: 'same-origin' });
    let data = null;
    const ct = r.headers.get('content-type') || '';
    if (ct.includes('json')) data = await r.json();
    if (!r.ok) {
      const err = new Error((data && data.erro) || `Erro ${r.status}`);
      err.status = r.status; throw err;
    }
    if (data && data.csrf) API.csrf = data.csrf;
    return data;
  },
  get: (u) => API.req('GET', u),
  post: (u, b) => API.req('POST', u, b === undefined ? {} : b),
  put: (u, b) => API.req('PUT', u, b),
  del: (u) => API.req('DELETE', u),
};

// Cria elementos com segurança: h('div', {class:'x', onclick: fn}, 'texto', outroEl)
function h(tag, attrs, ...children) {
  const el = tag === 'svg' || attrs && attrs.__svg ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false || k === '__svg') continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k === 'value') el.value = v;
    else if (k === 'checked') el.checked = !!v;
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}
const $ = (s, el = document) => el.querySelector(s);
const brl = (c) => (Number(c || 0) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const toCents = (v) => Math.round(Number(String(v).replace(/\./g, '').replace(',', '.')) * 100) || 0;
const centsInput = (c) => (Number(c || 0) / 100).toFixed(2).replace('.', ',');
const fmtDate = (s) => { if (!s) return ''; const d = new Date(s.replace(' ', 'T') + (s.includes('Z') || s.includes('T') ? '' : 'Z')); return d.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }); };

function toast(msg, kind = 'ok') {
  let box = $('#toasts');
  if (!box) { box = h('div', { id: 'toasts', 'aria-live': 'polite' }); document.body.append(box); }
  const t = h('div', { class: `toast ${kind}` }, msg);
  box.append(t);
  setTimeout(() => t.classList.add('show'), 10);
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 400); }, 3800);
}

// Ilustração de peça quando o produto ainda não tem foto
function garmentArt(color, kind) {
  const svg = h('svg', { viewBox: '0 0 200 240', class: 'garment', 'aria-hidden': 'true' });
  const p = (d, fill, op) => svg.append(h('path', { __svg: true, d, fill, opacity: op || 1 }));
  const k = String(kind || '').toLowerCase();
  if (k.includes('blusa')) p('M60 50 L85 40 Q100 52 115 40 L140 50 L165 85 L145 97 L138 85 L138 170 L62 170 L62 85 L55 97 L35 85 Z', color);
  else if (k.includes('conjunto')) { p('M70 40 L90 34 Q100 44 110 34 L130 40 L140 95 L60 95 Z', color); p('M64 102 L136 102 L142 215 L108 215 L100 140 L92 215 L58 215 Z', color, .85); }
  else if (k.includes('cal') || k.includes('saia')) p('M68 40 L132 40 L150 215 L50 215 Z', color);
  else if (k.includes('acess')) { p('M50 110 Q50 95 65 95 L135 95 Q150 95 150 110 L150 165 Q150 180 135 180 L65 180 Q50 180 50 165 Z', color); svg.append(h('path', { __svg: true, d: 'M75 95 Q100 50 125 95', fill: 'none', stroke: color, 'stroke-width': 5 })); }
  else { p('M82 30 L90 30 L95 55 L105 55 L110 30 L118 30 L122 70 Q100 82 78 70 Z', color); p('M78 70 Q100 82 122 70 L160 215 Q100 230 40 215 Z', color, .92); }
  return svg;
}
function productVisual(p, cls = 'pimg') {
  const box = h('div', { class: cls, style: { background: `linear-gradient(160deg, ${p.color_hex || '#e8c9d3'}22, ${p.color_hex || '#e8c9d3'}55)` } });
  if (p.image || (p.images && p.images[0])) box.append(h('img', { src: '/uploads/' + encodeURIComponent(p.image || p.images[0].file), alt: p.name, loading: 'lazy' }));
  else box.append(garmentArt(p.color_hex || '#b03a64', p.category || p.category_name || ''));
  return box;
}
