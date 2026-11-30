# Atendente virtual do WhatsApp — plano de atendimento

## Ideia central
O atendente **é uma vendedora**, não uma mensagem automática. Ele usa o **mesmo banco** do site: só oferece o que tem em estoque, aplica os mesmos preços, cupons e fretes, reserva a peça na hora e confirma o Pix sozinho.

## Fluxo da conversa

```
Cliente manda "oi"
   │
   ▼
Saudação + aviso de horário (se a loja estiver fechada: "mas eu continuo aqui pra te ajudar a comprar")
   │
   ├── 1 Ver catálogo ──► categorias com estoque ──► peças (até 10) ──► detalhes + link das fotos
   │                                                                     │
   │                                                       tamanhos disponíveis ("últimas 2")
   │                                                                     │
   │                                                     ✅ Adicionado à sacola
   │                                          ┌──────────────┼───────────────┐
   │                                Continuar comprando   Finalizar       Esvaziar
   │                                                          │
   │                       Forma de entrega (retirada / cidade / encomenda) com preço e prazo
   │                                                          │
   │                         Endereço em 3 perguntas (rua+nº → bairro → cidade)
   │                         Se a cidade não é atendida, volta e oferece outra opção
   │                                                          │
   │                 Horário (comercial / noite / sábado / domingo-feriado, com taxa extra)
   │                                                          │
   │                                     Cupom? (código ou 0)
   │                                                          │
   │                         Resumo com descontos, frete e total ► Confirmar
   │                                                          │
   │                         Pedido criado + estoque reservado + Pix copia e cola
   │                                                          │
   │                     Pagamento cai (webhook) ► "✅ Pagamento confirmado! Pedido SB-XXXX…"
   │
   ├── 2 Meus pedidos ──► últimos 5 pedidos do número com status
   ├── 3 Condicional  ──► mesmo catálogo, até N peças, sem pagamento agora; equipe aprova
   └── 4 Falar com atendente ──► bot PAUSA e avisa a equipe
```

**Atalhos que funcionam em qualquer momento:** `menu`, `carrinho`, `cancelar`, `atendente`.
**Texto livre:** se a cliente escreve "vestido azul", o atendente procura pelo nome nas peças com estoque.

## Solicitações para você e para a dona
Cada evento abaixo vira um **aviso no painel** (Início › Avisos) e uma **mensagem no WhatsApp** de quem estiver em *Configurações › Quem recebe as solicitações*:

| Evento | Exemplo de aviso |
|---|---|
| Pedido novo | 🔔 Pedido novo SB-7KQ2M9P (whatsapp) — Joana · R$ 198,30 · Entrega na cidade · Noite |
| Pagamento confirmado | 🔔 💰 Pagamento confirmado SB-7KQ2M9P — separar para Entrega na cidade (Noite) |
| Condicional solicitada | 🔔 Condicional solicitada SB-… — 4 peças |
| Cliente pediu atendente | 🔔 Cliente pediu atendente — 5514… — carrinho atual |
| Valor pago diferente / pagamento em pedido cancelado | 🔔 alerta para conferir |
| Estoque baixo | aviso no painel |

Isso cobre as entregas fora do horário: o pedido da noite chega no seu WhatsApp já com endereço e horário escolhido.

## Quando uma pessoa assume
Em **Painel › Atendente › Conversas reais**, clique em *Assumir conversa*: o bot fica em silêncio para esse número e vocês respondem pelo painel. *Devolver ao atendente virtual* reativa.

## Ativar no WhatsApp oficial (Meta)
Usamos a **WhatsApp Cloud API oficial**. Bibliotecas não oficiais (que "leem" o WhatsApp Web) podem fazer o número ser **banido** — não use.

1. Crie um app em developers.facebook.com › WhatsApp, adicione o número da loja (ele deixa de funcionar no app comum do celular; muitas lojas usam um número novo para o atendente).
2. Copie: token permanente (`WA_TOKEN`), Phone Number ID (`WA_PHONE_NUMBER_ID`), App Secret (`WA_APP_SECRET`) e invente um `WA_VERIFY_TOKEN`.
3. Webhook: `https://SEU-DOMINIO/api/webhooks/whatsapp`, campo `messages`.
4. **Mensagens para a equipe** fora da janela de 24h exigem um *template* aprovado pela Meta. Crie um template "aviso_pedido" ou mantenha a equipe conversando com o número para manter a janela aberta. Os avisos sempre ficam no painel de qualquer forma.
5. A Meta cobra por conversa iniciada pela empresa; respostas a clientes dentro de 24h têm regras próprias — confira a tabela atual da Meta.

## Testar sem WhatsApp
**Painel › Atendente WhatsApp › Testar atendente** tem um celular simulado. Ótimo para mostrar para a dona em reunião.

## Evoluções possíveis
- Respostas com IA (Claude) para perguntas abertas ("serve para casamento de dia?"), mantendo o fluxo de compra pelos números.
- Enviar fotos das peças direto no chat.
- Lembrete automático de carrinho abandonado (exige template aprovado).
