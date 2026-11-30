# App Android e iOS

## Fase 1 — já funciona (PWA): instalar direto do site
O site já é um **aplicativo instalável** (manifest + service worker + ícones).

**Android (Chrome):** abrir o site › menu ⋮ › **Instalar app** (ou "Adicionar à tela inicial"). Abre em tela cheia, com ícone próprio, igual a um app.
**iPhone (Safari):** botão Compartilhar › **Adicionar à Tela de Início**.

Serve para mostrar para a dona como fica no celular antes de publicar em loja de apps. Precisa do site em HTTPS (no computador local funciona em `localhost`).

## Fase 1.5 — Gerar o APK sem instalar nada (PWABuilder)
1. Publique o site (ex.: Render, ver README › "Publicar a demonstração").
2. Entre em pwabuilder.com, cole o endereço do site e clique em **Package for stores › Android**.
3. Baixe o .zip, extraia e instale o `.apk` no celular (permita "instalar apps de fontes desconhecidas").

## Fase 2 — Google Play (Android)
Empacotar o mesmo site como app da Play Store com **Trusted Web Activity** (ferramenta oficial do Google, Bubblewrap):

```bash
npm i -g @bubblewrap/cli
bubblewrap init --manifest https://SEU-DOMINIO/manifest.webmanifest
bubblewrap build          # gera o .apk (para testar) e o .aab (para a Play Store)
```
- Publicar `/.well-known/assetlinks.json` no domínio (o Bubblewrap gera o conteúdo) para o app abrir sem barra de navegador.
- Conta de desenvolvedor Google Play (taxa única).
- Toda atualização do site já aparece no app, sem publicar versão nova.

## Fase 3 — App Store (iOS)
A Apple exige um app com algo além do site. Caminho: **Capacitor** (`npx cap add ios`) empacotando o mesmo front, com notificações push de status do pedido como recurso nativo. Requer Mac com Xcode e conta Apple Developer (anual).

## Recomendação
Comece pela Fase 1 (zero custo) e pelo Android (Fase 2), que é a maioria das clientes. iOS depois, se houver demanda.
