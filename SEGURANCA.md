# Segurança e conformidade legal

## O que já está implementado (e testado em `npm test`)

| Risco | Proteção |
|---|---|
| Senhas vazadas | Hash **scrypt** com salt; senha nunca é guardada em texto. Política de senha forte (12+ para equipe) e bloqueio de senhas comuns |
| Adivinhar senha | Limite por IP + bloqueio da conta por 15 min após 5 erros; resposta igual para "usuário não existe" e "senha errada" |
| Sessão roubada | Cookie `HttpOnly`, `Secure`, `SameSite`, prefixo `__Host-` em produção; token guardado só como hash; troca de senha derruba os outros aparelhos; sessão de equipe expira em 8h |
| CSRF (site falso fazendo ações em seu nome) | Token CSRF por sessão + checagem de Origem |
| XSS (script malicioso) | Front nunca usa `innerHTML` com dados; CSP rígida sem scripts inline; `nosniff` |
| SQL Injection | 100% consultas parametrizadas; busca com escape de curingas |
| Acesso indevido (IDOR) | Cliente só vê os próprios pedidos/endereços; testes cobrem isso |
| Permissões | Servidor confere cada rota: Dev, Dona, Funcionário. Funcionário **não** vê clientes nem pedidos. Dona não altera conta do Dev |
| Senha temporária | Primeiro acesso obriga criar senha pessoal; painel bloqueado até trocar |
| Fraude no preço | Preço, frete, cupom e total são **sempre recalculados no servidor** |
| Estoque negativo / venda dupla | Transação no banco com checagem `stock >= qty` |
| Upload malicioso | Só JPG/PNG/WEBP verificados pelo conteúdo real, máx. 4 MB, nome aleatório, servidos sem execução |
| Pagamento falso | Webhook com assinatura HMAC + consulta à API do Mercado Pago + checagem de valor + idempotência |
| Mensagem falsa no WhatsApp | Assinatura `X-Hub-Signature-256` conferida |
| Cartão de crédito | Nunca passa pelo servidor (tokenização Mercado Pago) |
| Clickjacking | `frame-ancestors 'none'` |
| Erros que revelam o sistema | Mensagens genéricas; detalhes só no log do servidor |
| Rastreabilidade | Auditoria de logins, alterações e consultas a dados de clientes |
| Abuso/robôs | Limites por IP em login, cadastro, checkout e API |

## LGPD (Lei 13.709/2018)
- Política de privacidade gerada com os dados da loja, base legal de cada uso, compartilhamentos e direitos.
- Consentimento separado para marketing (desmarcado por padrão).
- Cliente baixa todos os dados (portabilidade) e exclui a conta sozinha; pedidos ficam anonimizados por obrigação fiscal.
- Coleta mínima: CPF é opcional.
- Só cookie essencial (sem rastreadores de publicidade).
- Encarregado de dados (DPO) configurável e exibido.
- Fontes hospedadas no próprio site (não envia IP das clientes ao Google).

## Código de Defesa do Consumidor e Decreto 7.962/2013 (e-commerce)
- Razão social, CNPJ, endereço e contatos no rodapé (preencher no painel).
- Preço total com frete e descontos antes de confirmar.
- Confirmação imediata com número do pedido e resumo consultável.
- Direito de arrependimento de 7 dias (art. 49 CDC) na política de trocas.
- Canal de atendimento (WhatsApp/e-mail) para dúvidas, cancelamento e reclamações.

## Marco Civil da Internet
- Registros de acesso (IP, data, hora) guardados por 12 meses na auditoria (a lei exige no mínimo 6).

## O que AINDA depende de vocês antes de ir ao ar
1. **HTTPS** no domínio (obrigatório; o sistema não sobe sem).
2. Preencher **CNPJ, razão social, endereço** e **encarregado de dados** no painel.
3. **Revisão por advogado** dos textos de Termos, Privacidade e Trocas (deixei prontos e baseados na lei, mas não substituem um profissional) e um **contrato** entre você e a loja (escopo, hospedagem de 5 anos, responsabilidades, quem é controlador e operador dos dados).
4. **Backups automáticos fora do servidor** (`npm run backup` diário).
5. Manter o servidor atualizado e rodar `npm audit` mensalmente.
6. Recomendado: autenticação em dois fatores para o painel e um teste de invasão profissional quando o volume crescer.

Nenhum sistema é "à prova de processo", mas com esses pontos a loja cumpre o que a lei exige e segue as boas práticas de segurança (OWASP Top 10).
