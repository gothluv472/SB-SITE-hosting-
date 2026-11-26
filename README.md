# Silvia Braga Modas — Loja online, App, Painel e Atendente WhatsApp

Sistema completo de vendas:

| Parte | O que faz | Onde |
|---|---|---|
| **Loja (site + app)** | Catálogo, sacola, cadastro, endereço, cupom, frete por região, entrega à noite/sábado/feriado, Pix, cartão, embrulho de presente, condicional, favoritos, "avise-me", guia de medidas | `/` |
| **App Android/iOS** | O mesmo site instalado como aplicativo (PWA). Ver `docs/APP_ANDROID_IOS.md` | "Instalar app" no celular |
| **Painel** | Login **ADM Dev** (você) e **Sr.Braga** (dona) + funcionários. Pedidos, produtos/estoque, fotos, clientes, cupons, entregas, atendente, acessos, textos, auditoria | `/admin.html` |
| **Atendente WhatsApp** | Vende sozinho 24h usando o mesmo estoque e preços. Avisa você e a dona a cada solicitação | `docs/AGENTE_WHATSAPP.md` |
| **Banco de dados** | SQLite (um arquivo). Dados de clientes e compras só aparecem para Dev e Dona | `data/loja.db` |

## Rodar no seu computador (demonstração)

Precisa do Node.js 22.13 ou mais novo (a versão LTS atual). Não precisa instalar mais nada: o banco de dados já vem dentro do Node.

```bash
npm install
npm run demo        # cria logins "dev" e "sr.braga" (senhas aparecem no terminal) + produtos de exemplo
npm start           # abre em http://localhost:3000
npm test            # roda os 14 testes de segurança e de vendas
```

- Loja: http://localhost:3000
- Painel: http://localhost:3000/admin.html (no primeiro login o sistema obriga a criar uma senha pessoal)
- No modo demonstração os pagamentos são **simulados**: aparece um botão "Simular pagamento" e, no WhatsApp de teste, basta digitar `paguei`.

## Publicar a demonstração (grátis, para mostrar no celular)
1. Suba esta pasta para um repositório **privado** no GitHub.
2. Em render.com › New › **Blueprint**, escolha o repositório (ele lê o `render.yaml`).
3. Ele vai pedir `SENHA_DEV` e `SENHA_DONA`: digite senhas fortes (12+ caracteres, letras e números).
4. Em ~5 minutos sai um endereço `https://silvia-braga-modas.onrender.com`. Abra no celular › menu › **Instalar app**.
5. No plano grátis o site "dorme" após 15 min sem uso: **abra o link 2 minutos antes da reunião**. Pedidos de teste somem quando ele reinicia (ótimo para demo, não serve para a loja real).

## Colocar no ar (produção)

1. **Servidor**: qualquer VPS Linux com Node 22.13+ (ou Render/Railway com disco persistente). O banco é um arquivo, então o disco **precisa ser persistente**.
2. **Domínio + HTTPS** obrigatório (Let's Encrypt grátis via Caddy ou Nginx, ou Cloudflare). O sistema se recusa a iniciar em produção sem `https://`.
3. Copie `.env.example` para `.env` e preencha (`APP_SECRET`, `PUBLIC_URL`, chaves do Mercado Pago e do WhatsApp).
4. `npm ci --omit=dev && npm run setup && npm start` (use `pm2` ou `systemd` para manter rodando).
5. **Backup diário**: agende `npm run backup` (cron) e copie `data/backups` para fora do servidor.
6. No painel › Configurações › **Dados da loja**, preencha razão social, CNPJ e endereço (obrigatórios por lei no rodapé) e o encarregado de dados (LGPD).
7. Em Entregas, confira cidades, preços e horários (já vem com Herculândia e cidades vizinhas).
8. Em Configurações › Dados da loja envie o **logo** e em Vitrine a **foto de capa** (fachada/faixa da loja).

> **Hospedagem de 5 anos inclusa no preço:** some domínio + servidor + backup externo × 60 meses e coloque no contrato o que está incluso (hospedagem, SSL, backups, atualizações de segurança) e o que não está (taxas do Mercado Pago e da Meta, que são cobradas da loja).

## Pagamentos (Mercado Pago)
- Crie uma conta de vendedor, pegue **Access Token** e **Public Key** em *Suas integrações*.
- Configure o webhook para `https://SEU-DOMINIO/api/webhooks/pagamento` e copie a **assinatura secreta** para `MP_WEBHOOK_SECRET`.
- `PAYMENT_PROVIDER=mercadopago`.
- O cartão é digitado no formulário seguro do próprio Mercado Pago (Card Payment Brick). **O site nunca recebe nem guarda número de cartão.**
- Antes de abrir para clientes, faça uma compra real de valor baixo e confira na documentação oficial do Mercado Pago se os nomes dos campos não mudaram.

## Estrutura
```
server.js                 servidor, cabeçalhos de segurança, rotas
src/config.js             variáveis do .env
src/db.js                 tabelas do banco + configurações padrão (textos, frases do dia, bot)
src/security.js           senhas, sessão, CSRF, permissões, auditoria
src/util.js               validação de dados
src/services/orders.js    preço, cupom, frete, estoque, status (site e WhatsApp usam o mesmo)
src/services/payments.js  Pix e cartão (simulado ou Mercado Pago)
src/services/whatsappBot.js  atendente virtual
src/services/notify.js    avisos para a equipe (painel + WhatsApp)
src/routes/*.js           API: auth, conta, loja, painel, webhooks
public/                   loja (index.html), painel (admin.html), app (manifest + sw.js)
scripts/setup.js          cria logins e dados de exemplo
scripts/backup.js         cópia de segurança
tests/                    testes automáticos
docs/                     guias
```

## Onde mudar o quê
| Quero mudar… | Onde |
|---|---|
| Produtos, fotos, preços, estoque | Painel › Produtos |
| Textos da vitrine, cores, dados da loja | Painel › Configurações |
| Frases do dia da Sr.Braga | Painel › Configurações › Frases do dia |
| Falas do atendente | Painel › Configurações › Atendente virtual |
| Quem recebe aviso de pedido no WhatsApp | Painel › Configurações › Quem recebe as solicitações |
| Preço/prazo de entrega e horários extras | Painel › Entregas |
| Quem acessa o painel | Painel › Acessos |
| Textos legais (privacidade, trocas, termos) | `public/js/store.js` › `legalPage()` |
| Visual (cores, fontes, espaçamentos) | `public/css/` |
