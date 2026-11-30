// Loja Silvia Braga Modas — app de página única (funciona no navegador e instalado no celular)
'use strict';

const S = { loja: null, me: null, cats: [], cart: loadCart(), mode: localStorage.getItem('sbm_mode') || 'venda' };
const app = $('#app');

// ---------------- Carrinho (fica no aparelho; preços são reconferidos no servidor) ----------------
function loadCart() { try { const c = JSON.parse(localStorage.getItem('sbm_cart') || '[]'); return Array.isArray(c) ? c.slice(0, 30) : []; } catch { return []; } }
function saveCart() { localStorage.setItem('sbm_cart', JSON.stringify(S.cart)); $('#cartCount').textContent = S.cart.reduce((a, c) => a + c.qty, 0); }
function addToCart(p, v, qty = 1) {
  const it = S.cart.find((c) => c.variant_id === v.id);
  const have = it ? it.qty : 0;
  if (have + qty > v.stock) return toast(`Só temos ${v.stock} unidade(s) desse tamanho`, 'err');
  if (it) it.qty += qty; else S.cart.push({ variant_id: v.id, qty, name: p.name, size: v.size, color: v.color, price_cents: p.price_cents, slug: p.slug, color_hex: p.color_hex, category: p.category, image: p.images && p.images[0] ? p.images[0].file : null, stock: v.stock });
  saveCart(); toast('Adicionado à sacola 💖');
}

// ---------------- Sessão ----------------
async function refreshMe() { const r = await API.get('/api/auth/eu'); S.me = r.usuario; }
function needLogin(next) { location.hash = `#/entrar?volta=${encodeURIComponent(next || location.hash)}`; }

// ---------------- Roteador ----------------
const routes = [
  [/^#?\/?$/, home],
  [/^#\/c\/([\w-]+)$/, (m) => listing({ categoria: m[1] })],
  [/^#\/novidades$/, () => listing({ filtro: 'novidades' }, 'Novidades')],
  [/^#\/promocao$/, () => listing({ filtro: 'promocao' }, 'Promoções')],
  [/^#\/busca\?q=(.*)$/, (m) => listing({ busca: decodeURIComponent(m[1]) }, `Busca: ${decodeURIComponent(m[1])}`)],
  [/^#\/produto\/([\w-]+)$/, (m) => product(m[1])],
  [/^#\/carrinho$/, cartPage],
  [/^#\/checkout$/, checkout],
  [/^#\/pedido\/([\w-]+)$/, (m) => orderPage(m[1])],
  [/^#\/entrar(\?volta=(.*))?$/, (m) => authPage(m[2] ? decodeURIComponent(m[2]) : '#/conta')],
  [/^#\/conta(\/(\w+))?$/, (m) => account(m[2] || 'pedidos')],
  [/^#\/favoritos$/, () => account('favoritos')],
  [/^#\/pagina\/(\w+)$/, (m) => legalPage(m[1])],
];
async function route() {
  const hash = location.hash || '#/';
  app.replaceChildren(h('div', { class: 'spinner' }));
  document.querySelectorAll('.catnav a').forEach((a) => a.classList.toggle('on', a.getAttribute('href') === hash));
  for (const [re, fn] of routes) {
    const m = hash.match(re);
    if (m) {
      try { await fn(m); } catch (e) { app.replaceChildren(h('div', { class: 'wrap empty' }, h('div', { class: 'big' }, '😕'), e.message)); }
      window.scrollTo(0, 0); return;
    }
  }
  app.replaceChildren(h('div', { class: 'wrap empty' }, h('div', { class: 'big' }, '🔎'), 'Página não encontrada.'));
}

// ---------------- Componentes ----------------
function priceLine(p) {
  return h('div', { class: 'pprice' }, p.compare_at_cents > p.price_cents ? h('s', {}, brl(p.compare_at_cents)) : null, brl(p.price_cents));
}
function productCard(p) {
  const sale = p.compare_at_cents > p.price_cents;
  return h('a', { class: 'pcard', href: `#/produto/${p.slug}` },
    h('div', { class: 'tags' }, p.stock === 0 ? h('span', { class: 'tag out' }, 'Esgotado') : null, p.is_new ? h('span', { class: 'tag' }, 'Novo') : null,
      sale ? h('span', { class: 'tag sale' }, `-${Math.round((1 - p.price_cents / p.compare_at_cents) * 100)}%`) : null),
    productVisual(p), h('div', { class: 'pname' }, p.name), priceLine(p));
}
function grid(list) { return list.length ? h('div', { class: 'grid' }, list.map(productCard)) : h('div', { class: 'empty' }, h('div', { class: 'big' }, '👗'), 'Nenhuma peça encontrada.'); }

// ---------------- Páginas ----------------
async function home() {
  const [novos, destaques] = await Promise.all([API.get('/api/produtos?filtro=novidades'), API.get('/api/produtos?ordem=destaque')]);
  const v = S.loja.vitrine; const pag = S.loja.pagamento;
  app.replaceChildren(
    h('section', { class: 'hero' },
      h('div', { class: 'hero-text' },
        h('span', { class: 'hero-kicker' }, S.loja.loja.slogan),
        h('h1', {}, v.titulo), h('p', {}, v.subtitulo),
        h('div', {}, h('a', { class: 'btn', href: '#/novidades' }, 'Ver a coleção'), ' ', h('a', { class: 'btn ghost', href: '#/promocao' }, 'Promoções'))),
      v.banner ? h('div', { class: 'hero-art hero-photo', style: { backgroundImage: `url("/uploads/${encodeURIComponent(v.banner)}")` } })
        : h('div', { class: 'hero-art' }, h('div', { class: 'orb' }), garmentArt(S.loja.loja.cor_principal, 'vestido'))),
    h('div', { class: 'perks' },
      h('div', { class: 'perk' }, h('span', { class: 'ic' }, '🚗'), h('b', {}, 'Entrega à noite e sábado'), 'na cidade, no horário que for melhor'),
      h('div', { class: 'perk' }, h('span', { class: 'ic' }, '👗'), h('b', {}, 'Condicional'), 'prove em casa, pague só o que ficar'),
      h('div', { class: 'perk' }, h('span', { class: 'ic' }, '⚡'), h('b', {}, `${pag.pix_desconto_pct}% off no Pix`), `ou até ${pag.parcelas}x sem juros`),
      h('div', { class: 'perk' }, h('span', { class: 'ic' }, '🔁'), h('b', {}, 'Troca fácil'), '7 dias para devolver compras online')),
    h('div', { class: 'wrap' },
      h('div', { class: 'section-head' }, h('h2', {}, 'Novidades'), h('a', { href: '#/novidades' }, 'Ver todas →')), grid(novos.slice(0, 8)),
      h('div', { class: 'section-head' }, h('h2', {}, 'Escolhidas por nós'), h('a', { href: '#/promocao' }, 'Promoções →')), grid(destaques.filter((p) => p.featured).slice(0, 8)),
      h('div', { class: 'stylist' },
        h('div', {}, h('h2', {}, 'Atendimento personalizado'), h('p', {}, 'Não sabe qual tamanho ou quer montar um look para um evento? Fale com a gente no WhatsApp — atendemos 24h com nossa assistente virtual e a equipe da loja.')),
        h('a', { class: 'btn gold', href: `https://wa.me/${S.loja.loja.whatsapp}`, target: '_blank', rel: 'noopener' }, 'Falar no WhatsApp'))),
  );
}

async function listing(params, title) {
  const ordem = sessionStorage.getItem('sbm_ordem') || 'novidades';
  const qs = new URLSearchParams({ ...params, ordem });
  const list = await API.get('/api/produtos?' + qs);
  const cat = params.categoria ? S.cats.find((c) => c.slug === params.categoria) : null;
  const sel = h('select', { 'aria-label': 'Ordenar', onchange: (e) => { sessionStorage.setItem('sbm_ordem', e.target.value); route(); } },
    [['novidades', 'Novidades'], ['destaque', 'Destaques'], ['menor', 'Menor preço'], ['maior', 'Maior preço']].map(([v, t]) => h('option', { value: v, selected: v === ordem ? true : null }, t)));
  app.replaceChildren(h('div', { class: 'wrap' },
    h('div', { class: 'toolbar' }, h('h1', { style: { margin: 0 } }, title || (cat ? cat.name : 'Coleção')), h('div', {}, h('span', { class: 'muted small' }, `${list.length} peças · `), sel)),
    grid(list)));
}

const MEASURES = [['P', '84–88', '66–70', '92–96'], ['M', '89–93', '71–75', '97–101'], ['G', '94–99', '76–81', '102–107'], ['GG', '100–106', '82–88', '108–114']];

async function product(slug) {
  const p = await API.get('/api/produtos/' + encodeURIComponent(slug));
  const pag = S.loja.pagamento;
  let chosen = p.variants.find((v) => v.stock > 0) || null;
  let mainImg = 0;
  const gallery = h('div', { class: 'gallery' });
  const drawGallery = () => {
    const main = productVisual({ ...p, image: p.images[mainImg] ? p.images[mainImg].file : null }, 'pimg');
    gallery.replaceChildren(main, p.images.length > 1 ? h('div', { class: 'thumbs' }, p.images.map((im, i) => h('button', { onclick: () => { mainImg = i; drawGallery(); }, 'aria-label': `Foto ${i + 1}` }, h('img', { src: '/uploads/' + encodeURIComponent(im.file), alt: im.alt || p.name })))) : null);
  };
  drawGallery();
  const sizes = h('div', { class: 'sizes' });
  const stockInfo = h('div', { class: 'small muted' });
  const notifyBox = h('div');
  const drawSizes = () => {
    sizes.replaceChildren(...p.variants.map((v) => h('button', { class: `size ${chosen && chosen.id === v.id ? 'on' : ''} ${v.stock === 0 ? 'off' : ''}`, onclick: () => { chosen = v; drawSizes(); } }, v.size + (v.color ? ` · ${v.color}` : ''))));
    stockInfo.textContent = chosen ? (chosen.stock === 0 ? 'Esgotado neste tamanho' : chosen.stock <= 2 ? `Corra! Últimas ${chosen.stock} unidades` : 'Disponível') : 'Escolha um tamanho';
    notifyBox.replaceChildren();
    if (chosen && chosen.stock === 0) {
      const inp = h('input', { placeholder: 'Seu WhatsApp ou e-mail', maxlength: 120 });
      notifyBox.append(h('div', { class: 'notify' }, inp, h('button', { class: 'btn small', onclick: async () => {
        try { await API.post('/api/avise-me', { variant_id: chosen.id, contato: inp.value }); toast('Pronto! Avisaremos quando chegar.'); inp.value = ''; } catch (e) { toast(e.message, 'err'); }
      } }, 'Avise-me')));
    }
    addBtn.disabled = !chosen || chosen.stock === 0; condBtn.disabled = addBtn.disabled;
  };
  const addBtn = h('button', { class: 'btn', onclick: () => { addToCart(p, chosen); } }, 'Adicionar à sacola');
  const condBtn = h('button', { class: 'btn ghost', onclick: () => { S.mode = 'condicional'; localStorage.setItem('sbm_mode', 'condicional'); addToCart(p, chosen); } }, 'Quero provar em casa');
  const fav = h('button', { class: `fav ${p.favorito ? 'on' : ''}`, 'aria-label': 'Favoritar', onclick: async () => {
    if (!S.me) return needLogin();
    const r = await API.post(`/api/conta/favoritos/${p.id}`); fav.classList.toggle('on', r.favorito); fav.textContent = r.favorito ? '♥' : '♡';
  } }, p.favorito ? '♥' : '♡');
  drawSizes();
  const pixPrice = Math.round(p.price_cents * (1 - pag.pix_desconto_pct / 100));
  const parcelas = Math.max(1, Math.min(pag.parcelas, Math.floor(p.price_cents / 5000) || 1));
  app.replaceChildren(h('div', { class: 'wrap' },
    h('div', { class: 'product' }, gallery,
      h('div', { class: 'pinfo' },
        h('div', { class: 'crumb' }, h('a', { href: `#/c/${p.category}` }, p.category_name || '')),
        h('h1', { style: { fontSize: '40px' } }, p.name),
        h('div', { class: 'price-big' }, p.compare_at_cents > p.price_cents ? h('s', {}, brl(p.compare_at_cents)) : null, brl(p.price_cents)),
        h('div', { class: 'price-alt' }, pag.pix_desconto_pct ? `${brl(pixPrice)} no Pix · ` : '', `ou ${parcelas}x de ${brl(Math.ceil(p.price_cents / parcelas))} sem juros`),
        h('label', {}, 'Tamanho'), sizes, stockInfo, notifyBox,
        h('div', { class: 'buy' }, addBtn, fav),
        p.allow_conditional && S.loja.extras.condicional ? h('div', { class: 'buy', style: { marginTop: 0 } }, condBtn) : null,
        h('div', { class: 'trust' }, h('span', {}, '🚗 Entrega na cidade, inclusive à noite e aos sábados'), h('span', {}, '🔒 Pagamento seguro — não guardamos dados do seu cartão'), h('span', {}, '🔁 7 dias para troca ou devolução'),
          S.loja.extras.embrulho_cents != null ? h('span', {}, `🎁 Embrulho para presente por ${brl(S.loja.extras.embrulho_cents)}`) : null),
        h('details', { open: true }, h('summary', {}, 'Descrição'), h('p', {}, p.description)),
        p.composition ? h('details', {}, h('summary', {}, 'Composição'), h('p', {}, p.composition)) : null,
        p.care ? h('details', {}, h('summary', {}, 'Cuidados'), h('p', {}, p.care)) : null,
        h('details', {}, h('summary', {}, 'Guia de medidas (cm)'), h('table', { class: 'measure' }, h('tr', {}, ['Tam.', 'Busto', 'Cintura', 'Quadril'].map((t) => h('th', {}, t))), MEASURES.map((r) => h('tr', {}, r.map((c) => h('td', {}, c))))), h('p', { class: 'small muted' }, 'Na dúvida entre dois tamanhos, fale com a gente no WhatsApp.')))),
    p.related.length ? [h('div', { class: 'section-head' }, h('h2', {}, 'Complete o look')), grid(p.related)] : null));
  document.title = `${p.name} · Silvia Braga Modas`;
}

function cartPage() {
  if (!S.cart.length) {
    app.replaceChildren(h('div', { class: 'wrap empty' }, h('div', { class: 'big' }, '👜'), h('p', {}, 'Sua sacola está vazia.'), h('a', { class: 'btn', href: '#/' }, 'Ver a coleção')));
    return;
  }
  const sub = S.cart.reduce((a, c) => a + c.price_cents * c.qty, 0);
  const setMode = (m) => { S.mode = m; localStorage.setItem('sbm_mode', m); cartPage(); };
  app.replaceChildren(h('div', { class: 'wrap' }, h('h1', {}, 'Sua sacola'),
    h('div', { class: 'cart-layout' },
      h('div', {}, S.cart.map((c, i) => h('div', { class: 'cart-item' },
        productVisual({ ...c }, 'pimg'),
        h('div', {}, h('a', { href: `#/produto/${c.slug}` }, c.name), h('div', { class: 'small muted' }, `Tamanho ${c.size}${c.color ? ' · ' + c.color : ''}`), h('div', { class: 'pprice' }, brl(c.price_cents)),
          h('button', { class: 'link small', onclick: () => { S.cart.splice(i, 1); saveCart(); cartPage(); } }, 'Remover')),
        h('div', { class: 'qty' }, h('button', { 'aria-label': 'Menos', onclick: () => { c.qty > 1 ? c.qty-- : S.cart.splice(i, 1); saveCart(); cartPage(); } }, '−'), h('span', {}, c.qty),
          h('button', { 'aria-label': 'Mais', onclick: () => { if (c.qty < (c.stock || 20)) { c.qty++; saveCart(); cartPage(); } else toast('Limite do estoque', 'err'); } }, '+'))))),
      h('div', { class: 'card summary' },
        S.loja.extras.condicional ? h('div', { class: 'mode-switch' }, h('button', { class: S.mode === 'venda' ? 'on' : '', onclick: () => setMode('venda') }, 'Comprar'), h('button', { class: S.mode === 'condicional' ? 'on' : '', onclick: () => setMode('condicional') }, 'Condicional')) : null,
        S.mode === 'condicional' ? h('p', { class: 'small muted' }, `Receba até ${S.loja.extras.condicional_max} peças para provar em casa e pague só o que ficar. Válido para entrega na cidade ou retirada.`) : null,
        h('div', { class: 'sum-line' }, h('span', {}, 'Subtotal'), h('span', {}, brl(sub))),
        h('div', { class: 'sum-line small muted' }, h('span', {}, 'Frete e descontos'), h('span', {}, 'na próxima etapa')),
        h('a', { class: 'btn block', href: '#/checkout', style: { marginTop: '14px' } }, S.mode === 'condicional' ? 'Solicitar condicional' : 'Finalizar compra'),
        h('a', { class: 'btn ghost block', href: '#/', style: { marginTop: '8px' } }, 'Continuar comprando')))));
}

// Busca endereço pelo CEP (serviço público ViaCEP, chamado direto do navegador)
async function lookupCep(cep) {
  const c = String(cep).replace(/\D/g, '');
  if (c.length !== 8) return null;
  try { const r = await fetch(`https://viacep.com.br/ws/${c}/json/`); const d = await r.json(); return d.erro ? null : d; } catch { return null; }
}
function addressForm(onSaved) {
  const f = {}; const inp = (k, ph, attrs = {}) => (f[k] = h('input', { placeholder: ph, ...attrs }));
  const form = h('form', { class: 'card', style: { marginTop: '10px' } },
    h('div', { class: 'row' }, h('div', {}, h('label', {}, 'CEP'), inp('cep', '00000-000', { inputmode: 'numeric', maxlength: 9, onblur: async () => {
      const d = await lookupCep(f.cep.value); if (d) { f.street.value = d.logradouro || ''; f.district.value = d.bairro || ''; f.city.value = d.localidade || ''; f.state.value = d.uf || ''; f.number.focus(); }
    } })), h('div', {}, h('label', {}, 'Quem recebe'), inp('recipient', 'Nome', { value: S.me ? S.me.name : '' }))),
    h('div', { class: 'row3' }, h('div', {}, h('label', {}, 'Rua'), inp('street', 'Rua / Avenida')), h('div', {}, h('label', {}, 'Número'), inp('number', 'Nº')), h('div', {}, h('label', {}, 'Complemento'), inp('complement', 'Apto, bloco'))),
    h('div', { class: 'row3' }, h('div', {}, h('label', {}, 'Bairro'), inp('district', 'Bairro')), h('div', {}, h('label', {}, 'Cidade'), inp('city', 'Cidade')), h('div', {}, h('label', {}, 'UF'), inp('state', 'SP', { maxlength: 2 }))),
    h('label', {}, 'Ponto de referência'), inp('reference', 'Opcional'),
    h('button', { class: 'btn', style: { marginTop: '14px' } }, 'Salvar endereço'));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = Object.fromEntries(Object.entries(f).map(([k, el]) => [k, el.value]));
    try { const r = await API.post('/api/conta/enderecos', body); toast('Endereço salvo'); onSaved(r.id); } catch (err) { toast(err.message, 'err'); }
  });
  return form;
}

async function checkout() {
  if (!S.cart.length) { location.hash = '#/carrinho'; return; }
  if (!S.me) return needLogin('#/checkout');
  const type = S.loja.extras.condicional ? S.mode : 'venda';
  const st = { address_id: null, zone_id: null, slot_id: null, coupon_code: '', payment_method: S.loja.pagamento.pix ? 'pix' : 'cartao', installments: 1, gift: false, gift_message: '', notes: '' };
  let addresses = await API.get('/api/conta/enderecos');
  if (addresses[0]) st.address_id = addresses[0].id;
  const addrBox = h('div'); const zoneBox = h('div'); const slotBox = h('div'); const payBox = h('div'); const sumBox = h('div');
  const items = () => S.cart.map((c) => ({ variant_id: c.variant_id, qty: c.qty }));
  const body = () => ({ ...st, type, items: items(), coupon_code: st.coupon_code || undefined, gift_message: st.gift_message || undefined, notes: st.notes || undefined, payment_method: type === 'venda' ? st.payment_method : undefined });

  function drawAddr() {
    addrBox.replaceChildren(
      ...addresses.map((a) => h('label', { class: `opt ${st.address_id === a.id ? 'on' : ''}` }, h('input', { type: 'radio', name: 'addr', checked: st.address_id === a.id, onchange: () => { st.address_id = a.id; st.zone_id = null; drawAddr(); loadZones(); } }),
        h('div', {}, h('b', {}, a.label || a.recipient), h('div', { class: 'small muted' }, `${a.street}, ${a.number}${a.complement ? ' - ' + a.complement : ''} · ${a.district} · ${a.city}/${a.state}`)))),
      h('button', { class: 'link', onclick: () => addrBox.append(addressForm(async (newId) => { addresses = await API.get('/api/conta/enderecos'); st.address_id = newId; st.zone_id = null; drawAddr(); loadZones(); })) }, '+ Novo endereço'));
  }
  async function loadZones() {
    const a = addresses.find((x) => x.id === st.address_id);
    const r = await API.post('/api/entregas', a ? { city: a.city, district: a.district } : {});
    let zones = r.zones; if (type === 'condicional') zones = zones.filter((z) => z.kind !== 'encomenda');
    if (!zones.find((z) => z.id === st.zone_id)) { const pref = zones.find((z) => z.kind === 'cidade') || zones[0]; st.zone_id = pref ? pref.id : null; }
    zoneBox.replaceChildren(...zones.map((z) => h('label', { class: `opt ${st.zone_id === z.id ? 'on' : ''}` }, h('input', { type: 'radio', name: 'zone', checked: st.zone_id === z.id, onchange: () => { st.zone_id = z.id; loadZones(); } }),
      h('div', {}, h('b', {}, z.name), h('div', { class: 'small muted' }, z.eta_text), z.free_above_cents != null ? h('div', { class: 'small', style: { color: 'var(--ok)' } }, `Grátis acima de ${brl(z.free_above_cents)}`) : null),
      h('span', { class: 'opt-price' }, z.price_cents ? brl(z.price_cents) : 'Grátis'))));
    if (!zones.length) zoneBox.append(h('p', { class: 'muted' }, 'Nenhuma forma de entrega disponível para esse endereço.'));
    const zone = zones.find((z) => z.id === st.zone_id);
    slotBox.replaceChildren();
    if (zone && zone.kind === 'cidade' && r.slots.length) {
      if (!r.slots.find((s) => s.id === st.slot_id)) st.slot_id = r.slots[0].id;
      slotBox.append(h('h4', {}, 'Quando prefere receber?'), ...r.slots.map((s) => h('label', { class: `opt ${st.slot_id === s.id ? 'on' : ''}` }, h('input', { type: 'radio', name: 'slot', checked: st.slot_id === s.id, onchange: () => { st.slot_id = s.id; loadZones(); } }), h('div', {}, s.label), h('span', { class: 'opt-price' }, s.extra_cents ? '+' + brl(s.extra_cents) : ''))));
    } else st.slot_id = null;
    quote();
  }
  function drawPay(maxInst) {
    if (type === 'condicional') { payBox.replaceChildren(h('p', { class: 'muted' }, 'No condicional você não paga agora. A equipe confirma as peças e, depois da prova, você paga só o que ficar.')); return; }
    const pag = S.loja.pagamento;
    payBox.replaceChildren(
      pag.pix ? h('label', { class: `opt ${st.payment_method === 'pix' ? 'on' : ''}` }, h('input', { type: 'radio', name: 'pay', checked: st.payment_method === 'pix', onchange: () => { st.payment_method = 'pix'; quote(); } }), h('div', {}, h('b', {}, 'Pix'), h('div', { class: 'small muted' }, `Aprovação na hora${pag.pix_desconto_pct ? ` · ${pag.pix_desconto_pct}% de desconto` : ''}`))) : null,
      pag.cartao ? h('label', { class: `opt ${st.payment_method === 'cartao' ? 'on' : ''}` }, h('input', { type: 'radio', name: 'pay', checked: st.payment_method === 'cartao', onchange: () => { st.payment_method = 'cartao'; quote(); } }), h('div', {}, h('b', {}, 'Cartão de crédito'), h('div', { class: 'small muted' }, `Até ${maxInst || pag.parcelas}x sem juros`))) : null,
      st.payment_method === 'cartao' && maxInst > 1 ? h('select', { onchange: (e) => { st.installments = Number(e.target.value); } }, Array.from({ length: maxInst }, (_, i) => h('option', { value: i + 1, selected: st.installments === i + 1 ? true : null }, `${i + 1}x sem juros`))) : null,
      h('p', { class: 'small muted' }, '🔒 Os dados do cartão são digitados no ambiente seguro do Mercado Pago. Nós não vemos nem guardamos o número do seu cartão.'));
  }
  let lastQuote = null;
  async function quote() {
    try {
      const q = await API.post('/api/cotacao', body());
      if (q.precisa_entrega) return;
      lastQuote = q; drawPay(q.max_installments);
      sumBox.replaceChildren(
        h('div', { class: 'sum-line' }, h('span', {}, 'Subtotal'), h('span', {}, brl(q.subtotal_cents))),
        q.coupon_discount_cents ? h('div', { class: 'sum-line disc' }, h('span', {}, `Cupom ${q.cupom}`), h('span', {}, '−' + brl(q.coupon_discount_cents))) : null,
        q.pix_discount_cents ? h('div', { class: 'sum-line disc' }, h('span', {}, 'Desconto Pix'), h('span', {}, '−' + brl(q.pix_discount_cents))) : null,
        h('div', { class: 'sum-line' }, h('span', {}, 'Entrega'), h('span', {}, q.shipping_cents ? brl(q.shipping_cents) : 'Grátis')),
        q.gift_cents ? h('div', { class: 'sum-line' }, h('span', {}, 'Embrulho presente'), h('span', {}, brl(q.gift_cents))) : null,
        h('div', { class: 'sum-line total' }, h('span', {}, 'Total'), h('span', {}, brl(q.total_cents))),
        h('div', { class: 'small muted' }, `Previsão: ${q.eta_text}`));
    } catch (e) { sumBox.replaceChildren(h('p', { class: 'small', style: { color: 'var(--err)' } }, e.message)); lastQuote = null; }
  }
  const couponIn = h('input', { placeholder: 'Código do cupom', maxlength: 40, style: { textTransform: 'uppercase' } });
  const terms = h('input', { type: 'checkbox' });
  const ext = S.loja.extras;
  const giftMsg = h('textarea', { rows: 2, maxlength: 300, placeholder: 'Mensagem do cartão (opcional)', hidden: true, oninput: (e) => { st.gift_message = e.target.value; } });
  const placeBtn = h('button', { class: 'btn block', onclick: async () => {
    if (!terms.checked) return toast('Aceite os termos para continuar', 'err');
    if (!lastQuote) return toast('Revise a entrega e o endereço', 'err');
    placeBtn.disabled = true;
    try {
      const r = await API.post('/api/pedidos', body());
      S.cart = []; saveCart(); localStorage.setItem('sbm_mode', 'venda'); S.mode = 'venda';
      location.hash = `#/pedido/${r.code}`;
    } catch (e) { toast(e.message, 'err'); placeBtn.disabled = false; }
  } }, type === 'condicional' ? 'Solicitar condicional' : 'Fazer pedido');

  app.replaceChildren(h('div', { class: 'wrap' }, h('h1', {}, type === 'condicional' ? 'Solicitar condicional' : 'Finalizar compra'),
    h('div', { class: 'cart-layout' },
      h('div', { class: 'steps' },
        h('div', { class: 'step' }, h('h3', {}, 'Endereço'), addrBox),
        h('div', { class: 'step' }, h('h3', {}, 'Entrega'), zoneBox, slotBox),
        h('div', { class: 'step' }, h('h3', {}, 'Pagamento'), payBox),
        h('div', { class: 'step' }, h('h3', {}, 'Detalhes'),
          type === 'venda' ? h('div', { class: 'notify' }, couponIn, h('button', { class: 'btn small ghost', onclick: () => { st.coupon_code = couponIn.value.trim(); quote(); } }, 'Aplicar')) : null,
          ext.embrulho_cents != null ? h('label', { class: 'check', style: { marginTop: '14px' } }, h('input', { type: 'checkbox', onchange: (e) => { st.gift = e.target.checked; giftMsg.hidden = !st.gift; quote(); } }), `É presente? Embrulho especial + cartão (${brl(ext.embrulho_cents)})`) : null,
          giftMsg,
          h('label', {}, 'Observações para a entrega'), h('textarea', { rows: 2, maxlength: 300, oninput: (e) => { st.notes = e.target.value; } }))),
      h('div', { class: 'card summary' }, h('h3', {}, 'Resumo'),
        S.cart.map((c) => h('div', { class: 'sum-line small' }, h('span', {}, `${c.qty}× ${c.name} (${c.size})`), h('span', {}, brl(c.price_cents * c.qty)))),
        h('hr', { style: { border: 0, borderTop: '1px solid var(--line)' } }), sumBox,
        h('label', { class: 'check', style: { margin: '14px 0' } }, terms, h('span', {}, 'Li e aceito os ', h('a', { href: '#/pagina/termos', target: '_blank' }, 'Termos'), ', a ', h('a', { href: '#/pagina/trocas', target: '_blank' }, 'Política de Trocas'), ' e a ', h('a', { href: '#/pagina/privacidade', target: '_blank' }, 'Política de Privacidade'), '.')),
        placeBtn))));
  drawAddr(); drawPay(); await loadZones();
}

async function orderPage(code) {
  if (!S.me) return needLogin();
  const o = await API.get('/api/pedidos/' + encodeURIComponent(code));
  const payArea = h('div');
  if (o.status === 'aguardando_pagamento' && o.payment_method === 'pix') {
    const r = await API.post(`/api/pedidos/${encodeURIComponent(code)}/pagar`);
    payArea.append(h('div', { class: 'card' }, h('h3', {}, 'Pague com Pix'), h('p', { class: 'muted' }, 'Copie o código abaixo e cole no app do seu banco, em Pix › Copia e Cola. A confirmação é automática.'),
      r.qr_base64 ? h('img', { src: 'data:image/png;base64,' + r.qr_base64, alt: 'QR Code Pix', style: { width: '220px', margin: '10px auto' } }) : null,
      h('div', { class: 'pix-box' }, r.pix_code),
      h('button', { class: 'btn', style: { marginTop: '12px' }, onclick: async () => { await navigator.clipboard.writeText(r.pix_code); toast('Código Pix copiado!'); } }, 'Copiar código Pix'),
      r.simulado ? h('button', { class: 'btn ghost', style: { margin: '12px 0 0 8px' }, onclick: async () => { await API.post(`/api/pedidos/${encodeURIComponent(code)}/simular-pagamento`); toast('Pagamento simulado ✅'); route(); } }, 'Simular pagamento (demonstração)') : null));
    const poll = setInterval(async () => { if (!location.hash.includes(code)) return clearInterval(poll); const x = await API.get('/api/pedidos/' + encodeURIComponent(code)); if (x.status !== 'aguardando_pagamento') { clearInterval(poll); route(); } }, 5000);
  }
  if (o.status === 'aguardando_pagamento' && o.payment_method === 'cartao') {
    const box = h('div', { id: 'cardBrick' });
    payArea.append(h('div', { class: 'card' }, h('h3', {}, `Pagar com cartão (${o.installments}x)`), box));
    mountCard(o, box);
  }
  app.replaceChildren(h('div', { class: 'wrap', style: { maxWidth: '820px' } },
    h('div', { class: 'center' }, h('div', { style: { fontSize: '46px' } }, o.status === 'pago' || o.paid_at ? '🎉' : '💖'),
      h('h1', {}, o.paid_at ? 'Pagamento confirmado!' : o.type === 'condicional' ? 'Condicional solicitado!' : 'Pedido recebido!'),
      h('p', { class: 'muted' }, `Pedido ${o.code} · ${o.status_label}`)),
    payArea,
    h('div', { class: 'card', style: { marginTop: '18px' } }, h('h3', {}, 'Itens'),
      o.items.map((i) => h('div', { class: 'sum-line' }, h('span', {}, `${i.qty}× ${i.name} (${i.size})`), h('span', {}, brl(i.unit_cents * i.qty)))),
      o.discount_cents ? h('div', { class: 'sum-line disc' }, h('span', {}, 'Descontos'), h('span', {}, '−' + brl(o.discount_cents))) : null,
      h('div', { class: 'sum-line' }, h('span', {}, `Entrega · ${o.zone_name}${o.slot_label ? ' · ' + o.slot_label : ''}`), h('span', {}, o.shipping_cents ? brl(o.shipping_cents) : 'Grátis')),
      o.gift_cents ? h('div', { class: 'sum-line' }, h('span', {}, 'Embrulho presente'), h('span', {}, brl(o.gift_cents))) : null,
      h('div', { class: 'sum-line total' }, h('span', {}, 'Total'), h('span', {}, brl(o.total_cents))),
      h('p', { class: 'small muted' }, `Previsão: ${o.eta_text || '-'}`)),
    h('div', { class: 'card', style: { marginTop: '18px' } }, h('h3', {}, 'Acompanhamento'),
      h('ul', { class: 'timeline' }, o.events.map((e) => h('li', {}, h('b', {}, e.note || e.status), h('div', { class: 'small muted' }, fmtDate(e.created_at)))))),
    h('p', { class: 'center small muted', style: { marginTop: '18px' } }, 'Guarde este número. Ele também aparece em Minha conta › Pedidos. Dúvidas? ', h('a', { href: `https://wa.me/${S.loja.loja.whatsapp}?text=${encodeURIComponent('Olá! Sobre o pedido ' + o.code)}`, target: '_blank', rel: 'noopener' }, 'Fale no WhatsApp'))));
}

// Cartão: em produção usa o "Card Payment Brick" do Mercado Pago (tokenização no navegador).
async function mountCard(o, box) {
  if (S.loja.pagamento_simulado || !S.loja.mp_public_key) {
    box.append(h('p', { class: 'muted small' }, 'Modo demonstração: nenhum dado de cartão é pedido.'), h('button', { class: 'btn', onclick: async () => {
      try { const r = await API.post(`/api/pedidos/${encodeURIComponent(o.code)}/pagar`, { installments: o.installments }); toast(r.status === 'approved' ? 'Pagamento aprovado ✅' : 'Pagamento em análise'); route(); } catch (e) { toast(e.message, 'err'); }
    } }, 'Pagar (simulação)'));
    return;
  }
  await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://sdk.mercadopago.com/js/v2'; s.onload = res; s.onerror = rej; document.head.append(s); });
  const mp = new window.MercadoPago(S.loja.mp_public_key, { locale: 'pt-BR' });
  await mp.bricks().create('cardPayment', 'cardBrick', {
    initialization: { amount: o.total_cents / 100 },
    customization: { paymentMethods: { maxInstallments: o.installments } },
    callbacks: {
      onReady: () => {}, onError: () => toast('Erro no formulário do cartão', 'err'),
      onSubmit: async (d) => {
        const r = await API.post(`/api/pedidos/${encodeURIComponent(o.code)}/pagar`, { token: d.token, payment_method_id: d.payment_method_id, issuer_id: d.issuer_id, installments: d.installments });
        toast(r.status === 'approved' ? 'Pagamento aprovado ✅' : r.status === 'rejected' ? 'Pagamento recusado pelo banco' : 'Pagamento em análise');
        route();
      },
    },
  });
}

function authPage(volta) {
  if (S.me) { location.hash = volta; return; }
  const tabs = h('div', { class: 'tabs' }); const body = h('div');
  const show = (which) => {
    tabs.replaceChildren(h('button', { class: which === 'login' ? 'on' : '', onclick: () => show('login') }, 'Entrar'), h('button', { class: which === 'cad' ? 'on' : '', onclick: () => show('cad') }, 'Criar conta'));
    if (which === 'login') {
      const l = h('input', { autocomplete: 'username', placeholder: 'E-mail', maxlength: 120 }); const p = h('input', { type: 'password', autocomplete: 'current-password', maxlength: 128 });
      const f = h('form', {}, h('label', {}, 'E-mail'), l, h('label', {}, 'Senha'), p, h('button', { class: 'btn block', style: { marginTop: '16px' } }, 'Entrar'));
      f.addEventListener('submit', async (e) => { e.preventDefault(); try { const r = await API.post('/api/auth/login', { login: l.value, password: p.value }); S.me = r.usuario; if (S.me.role !== 'cliente') { location.href = '/admin.html'; return; } toast(`Olá, ${S.me.name.split(' ')[0]}!`); location.hash = volta; } catch (err) { toast(err.message, 'err'); } });
      body.replaceChildren(f);
    } else {
      const f = {}; const i = (k, attrs) => (f[k] = h('input', attrs));
      const mk = h('input', { type: 'checkbox' }); const tc = h('input', { type: 'checkbox' });
      const form = h('form', {},
        h('label', {}, 'Nome completo'), i('name', { autocomplete: 'name', maxlength: 80 }),
        h('label', {}, 'E-mail'), i('email', { type: 'email', autocomplete: 'email', maxlength: 120 }),
        h('label', {}, 'WhatsApp'), i('phone', { inputmode: 'tel', autocomplete: 'tel', placeholder: '(00) 00000-0000', maxlength: 16 }),
        h('div', { class: 'row' }, h('div', {}, h('label', {}, 'CPF (opcional, para nota fiscal)'), i('cpf', { inputmode: 'numeric', maxlength: 14 })), h('div', {}, h('label', {}, 'Aniversário (opcional)'), i('birthday', { type: 'date' }))),
        h('label', {}, 'Senha (mín. 8 caracteres, letras e números)'), i('password', { type: 'password', autocomplete: 'new-password', maxlength: 128 }),
        h('label', { class: 'check', style: { marginTop: '14px' } }, tc, h('span', {}, 'Li e aceito os ', h('a', { href: '#/pagina/termos', target: '_blank' }, 'Termos de Uso'), ' e a ', h('a', { href: '#/pagina/privacidade', target: '_blank' }, 'Política de Privacidade'), '.')),
        h('label', { class: 'check' }, mk, h('span', {}, 'Quero receber novidades e ofertas (pode cancelar quando quiser).')),
        h('button', { class: 'btn block', style: { marginTop: '16px' } }, 'Criar minha conta'));
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const r = await API.post('/api/auth/cadastro', { name: f.name.value, email: f.email.value, phone: f.phone.value, cpf: f.cpf.value, birthday: f.birthday.value, password: f.password.value, marketing: mk.checked, accept_terms: tc.checked });
          S.me = r.usuario; toast('Conta criada! Bem-vinda 💖'); location.hash = volta;
        } catch (err) { toast(err.message, 'err'); }
      });
      body.replaceChildren(form);
    }
  };
  show('login');
  app.replaceChildren(h('div', { class: 'wrap' }, h('div', { class: 'auth card' }, h('h2', { class: 'center' }, 'Minha conta'), tabs, body)));
}

async function account(tab) {
  if (!S.me) return needLogin(location.hash);
  const tabsDef = [['pedidos', 'Pedidos'], ['favoritos', 'Favoritos'], ['dados', 'Meus dados'], ['enderecos', 'Endereços'], ['privacidade', 'Privacidade']];
  const body = h('div');
  app.replaceChildren(h('div', { class: 'wrap', style: { maxWidth: '900px' } }, h('h1', {}, `Olá, ${S.me.name.split(' ')[0]}`),
    h('div', { class: 'tabs' }, tabsDef.map(([k, t]) => h('button', { class: tab === k ? 'on' : '', onclick: () => { location.hash = `#/conta/${k}`; } }, t)),
      h('button', { onclick: async () => { await API.post('/api/auth/logout'); S.me = null; API.csrf = null; location.hash = '#/'; } }, 'Sair')), body));
  if (tab === 'pedidos') {
    const list = await API.get('/api/conta/pedidos');
    body.replaceChildren(list.length ? h('div', {}, list.map((o) => h('a', { class: 'addr', href: `#/pedido/${o.code}`, style: { textDecoration: 'none' } },
      h('div', {}, h('b', {}, o.code), h('div', { class: 'small muted' }, `${fmtDate(o.created_at)} · ${o.items.map((i) => i.name).join(', ')}`)),
      h('div', { style: { textAlign: 'right' } }, h('div', {}, brl(o.total_cents)), h('span', { class: 'pill' }, o.status.replace(/_/g, ' ')))))) : h('div', { class: 'empty' }, 'Você ainda não fez pedidos.'));
  }
  if (tab === 'favoritos') {
    const list = await API.get('/api/conta/favoritos');
    body.replaceChildren(list.length ? grid(list) : h('div', { class: 'empty' }, h('div', { class: 'big' }, '♡'), 'Toque no coração das peças para salvar aqui.'));
  }
  if (tab === 'dados') {
    const d = await API.get('/api/conta');
    const n = h('input', { value: d.name, maxlength: 80 }); const p = h('input', { value: d.phone || '', maxlength: 16 }); const b = h('input', { type: 'date', value: d.birthday || '' }); const m = h('input', { type: 'checkbox', checked: !!d.marketing_consent });
    const a = h('input', { type: 'password', autocomplete: 'current-password' }); const nv = h('input', { type: 'password', autocomplete: 'new-password' });
    body.replaceChildren(h('div', { class: 'card' }, h('label', {}, 'Nome'), n, h('label', {}, 'WhatsApp'), p, h('label', {}, 'Aniversário'), b, h('p', { class: 'small muted' }, `E-mail: ${d.email}${d.cpf ? ' · CPF: ' + d.cpf : ''}`),
      h('label', { class: 'check' }, m, 'Quero receber novidades e ofertas'),
      h('button', { class: 'btn', style: { marginTop: '12px' }, onclick: async () => { try { await API.put('/api/conta', { name: n.value, phone: p.value, birthday: b.value, marketing: m.checked }); toast('Dados salvos'); } catch (e) { toast(e.message, 'err'); } } }, 'Salvar')),
    h('div', { class: 'card', style: { marginTop: '16px' } }, h('h3', {}, 'Trocar senha'), h('label', {}, 'Senha atual'), a, h('label', {}, 'Nova senha'), nv,
      h('button', { class: 'btn', style: { marginTop: '12px' }, onclick: async () => { try { await API.post('/api/auth/trocar-senha', { atual: a.value, nova: nv.value }); toast('Senha alterada'); a.value = nv.value = ''; } catch (e) { toast(e.message, 'err'); } } }, 'Trocar senha')));
  }
  if (tab === 'enderecos') {
    const draw = async () => {
      const list = await API.get('/api/conta/enderecos');
      body.replaceChildren(...list.map((a) => h('div', { class: 'addr' }, h('div', {}, h('b', {}, a.label || a.recipient), h('div', { class: 'small muted' }, `${a.street}, ${a.number} · ${a.district} · ${a.city}/${a.state} · CEP ${a.cep}`)),
        h('button', { class: 'link small', onclick: async () => { await API.del(`/api/conta/enderecos/${a.id}`); draw(); } }, 'Excluir'))), addressForm(draw));
    };
    await draw();
  }
  if (tab === 'privacidade') {
    const pw = h('input', { type: 'password', placeholder: 'Confirme sua senha' });
    body.replaceChildren(h('div', { class: 'card' }, h('h3', {}, 'Seus direitos (LGPD)'),
      h('p', { class: 'muted' }, 'Você pode baixar uma cópia de todos os seus dados ou excluir sua conta a qualquer momento. Pedidos já feitos são mantidos pelo prazo exigido em lei (fiscal e consumidor), sem vínculo com a sua conta.'),
      h('a', { class: 'btn ghost', href: '/api/conta/meus-dados', download: 'meus-dados.json' }, 'Baixar meus dados'),
      h('h3', { style: { marginTop: '26px' } }, 'Excluir minha conta'), pw,
      h('button', { class: 'btn danger', style: { marginTop: '10px' }, onclick: async () => {
        if (!confirm('Tem certeza? Essa ação não pode ser desfeita.')) return;
        try { await API.post('/api/conta/excluir-conta', { senha: pw.value }); S.me = null; toast('Conta excluída'); location.hash = '#/'; } catch (e) { toast(e.message, 'err'); }
      } }, 'Excluir conta definitivamente')));
  }
}

// ---------------- Páginas legais (geradas com os dados cadastrados no painel) ----------------
function legalPage(which) {
  const L = S.loja.loja; const G = S.loja.lgpd;
  const P = (t) => h('p', {}, t); const H = (t) => h('h2', {}, t); const UL = (arr) => h('ul', {}, arr.map((x) => h('li', {}, x)));
  const id = `${L.razao_social} — CNPJ ${L.cnpj} — ${L.endereco} — ${L.email} — WhatsApp ${L.whatsapp}`;
  const pages = {
    privacidade: ['Política de Privacidade', [
      P(`Esta política explica como a ${L.nome_fantasia} (${id}) trata seus dados pessoais, conforme a Lei Geral de Proteção de Dados (Lei 13.709/2018).`),
      H('Quais dados coletamos'), UL(['Cadastro: nome, e-mail, WhatsApp e, opcionalmente, CPF (para nota fiscal) e data de aniversário.', 'Entrega: endereço informado por você.', 'Compras: itens, valores, forma de pagamento e status.', 'Segurança: endereço IP, data e hora de acesso, guardados pelo prazo do Marco Civil da Internet.']),
      H('O que NÃO coletamos'), P('Não recebemos nem armazenamos o número do seu cartão. O pagamento é processado pelo Mercado Pago, em ambiente certificado.'),
      H('Para que usamos'), UL(['Processar e entregar seus pedidos (execução de contrato).', 'Cumprir obrigações legais e fiscais.', 'Atendimento pelo WhatsApp e pelo site.', 'Enviar novidades e ofertas, somente se você autorizar (consentimento, que pode ser retirado a qualquer momento).', 'Prevenir fraudes e proteger sua conta (legítimo interesse).']),
      H('Com quem compartilhamos'), UL(['Mercado Pago (pagamento).', 'Meta/WhatsApp (quando você conversa conosco por lá).', 'Entregadores, apenas nome, telefone e endereço necessários para a entrega.', 'Autoridades, quando exigido por lei.']),
      H('Seus direitos'), P('Você pode, a qualquer momento: confirmar e acessar seus dados, corrigir, baixar uma cópia (portabilidade), revogar consentimentos e pedir a exclusão — direto em Minha conta › Privacidade, ou pelo contato do encarregado abaixo.'),
      H('Segurança'), P('Senhas são guardadas com criptografia (hash) e nunca em texto. O site usa conexão segura (HTTPS), controle de acesso por perfil e registro de atividades administrativas.'),
      H('Cookies'), P('Usamos apenas um cookie essencial de sessão, necessário para manter você conectada. Não usamos cookies de publicidade.'),
      H('Encarregado de dados (DPO)'), P(`${G.encarregado_nome} — ${G.encarregado_email}`),
      P(`Última atualização: ${new Date().toLocaleDateString('pt-BR')}.`)]],
    termos: ['Termos de Uso e Condições de Compra', [
      P(`Fornecedor: ${id}.`),
      H('Preços e ofertas'), P('Os preços, o valor do frete e eventuais descontos aparecem de forma clara antes da confirmação do pedido. Ofertas valem enquanto durarem os estoques ou pelo prazo indicado.'),
      H('Pedido e confirmação'), P('Ao finalizar, você recebe imediatamente a confirmação com o número do pedido e o resumo da compra, que fica disponível em Minha conta para consulta e impressão.'),
      H('Pagamento'), P('Pix (confirmação automática) ou cartão de crédito via Mercado Pago. Pedidos com Pix não pago no prazo são cancelados automaticamente e as peças voltam ao estoque.'),
      H('Entrega'), P('Os prazos e horários (inclusive noite, sábados e feriados, quando disponíveis) são informados no checkout conforme o seu endereço.'),
      H('Condicional'), P('Serviço opcional de prova em casa, sujeito a aprovação da loja. A cliente paga apenas as peças que ficar, no prazo combinado, e devolve as demais em perfeito estado, com etiquetas.'),
      H('Atendimento'), P(`Dúvidas, cancelamentos e reclamações: WhatsApp ${L.whatsapp} ou ${L.email}. Respondemos em até 5 dias.`)]],
    trocas: ['Trocas e Devoluções', [
      H('Direito de arrependimento'), P('Em compras feitas pela internet ou WhatsApp, você pode desistir em até 7 dias corridos após o recebimento, sem precisar justificar (art. 49 do Código de Defesa do Consumidor). Devolvemos o valor integral, inclusive o frete.'),
      H('Troca por tamanho ou modelo'), P('Aceitamos trocas em até 30 dias, com a peça sem uso, lavagem ou ajustes e com etiqueta.'),
      H('Produto com defeito'), P('Até 90 dias para produtos duráveis, conforme o CDC. Entre em contato com fotos do defeito.'),
      H('Como solicitar'), P(`Pelo WhatsApp ${L.whatsapp} ou ${L.email}, informando o número do pedido.`)]],
  };
  const pg = pages[which];
  if (!pg) { app.replaceChildren(h('div', { class: 'wrap empty' }, 'Página não encontrada')); return; }
  app.replaceChildren(h('div', { class: 'wrap legal' }, h('h1', {}, pg[0]), pg[1]));
}

// ---------------- Layout fixo ----------------
function drawChrome() {
  const L = S.loja.loja;
  document.documentElement.style.setProperty('--brand', L.cor_principal);
  document.documentElement.style.setProperty('--gold', L.cor_destaque);
  $('#topbar').textContent = S.loja.vitrine.faixa_aviso;
  if (L.logo) $('#logo').replaceChildren(h('img', { src: '/uploads/' + encodeURIComponent(L.logo), alt: L.nome_fantasia, class: 'logo-img' }));
  $('#catnav').replaceChildren(h('a', { href: '#/novidades' }, 'Novidades'), ...S.cats.map((c) => h('a', { href: `#/c/${c.slug}` }, c.name)), h('a', { href: '#/promocao' }, 'Promoções'));
  $('#footer').replaceChildren(h('div', { class: 'foot-grid' },
    h('div', {}, h('h4', {}, L.nome_fantasia), h('p', {}, L.slogan), h('p', {}, L.horario)),
    h('div', {}, h('h4', {}, 'Ajuda'), h('a', { href: '#/pagina/trocas' }, 'Trocas e devoluções'), h('a', { href: '#/pagina/termos' }, 'Termos de uso'), h('a', { href: '#/pagina/privacidade' }, 'Privacidade (LGPD)')),
    h('div', {}, h('h4', {}, 'Minha conta'), h('a', { href: '#/conta/pedidos' }, 'Meus pedidos'), h('a', { href: '#/favoritos' }, 'Favoritos'), h('a', { href: '#/carrinho' }, 'Sacola')),
    h('div', {}, h('h4', {}, 'Contato'), h('a', { href: `https://wa.me/${L.whatsapp}`, target: '_blank', rel: 'noopener' }, 'WhatsApp'), h('a', { href: `mailto:${L.email}` }, L.email), h('a', { href: `https://instagram.com/${L.instagram.replace('@', '')}`, target: '_blank', rel: 'noopener' }, L.instagram))),
    h('div', { class: 'legal-line' }, `${L.razao_social} · CNPJ ${L.cnpj} · ${L.endereco} · Pagamentos processados com segurança pelo Mercado Pago.`));
  document.body.append(h('a', { class: 'wa-float', href: `https://wa.me/${L.whatsapp}`, target: '_blank', rel: 'noopener', 'aria-label': 'WhatsApp' }, '💬'));
  if (!localStorage.getItem('sbm_cookie')) {
    const c = $('#cookie'); c.hidden = false;
    c.replaceChildren(h('span', {}, 'Usamos apenas um cookie essencial para manter seu login e sua sacola. Saiba mais na ', h('a', { href: '#/pagina/privacidade' }, 'Política de Privacidade'), '.'),
      h('button', { class: 'btn small', onclick: () => { localStorage.setItem('sbm_cookie', '1'); c.hidden = true; } }, 'Entendi'));
  }
}

$('#searchForm').addEventListener('submit', (e) => { e.preventDefault(); const q = $('#searchInput').value.trim(); if (q) location.hash = `#/busca?q=${encodeURIComponent(q)}`; });
window.addEventListener('hashchange', route);

(async function start() {
  try {
    [S.loja, S.cats] = await Promise.all([API.get('/api/loja'), API.get('/api/categorias')]);
    await refreshMe();
    drawChrome(); saveCart(); route();
  } catch (e) { app.replaceChildren(h('div', { class: 'wrap empty' }, 'Não foi possível carregar a loja. Verifique sua conexão.')); }
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
})();
