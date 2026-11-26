#!/bin/bash
# Mac: dê dois cliques. Se o Mac bloquear: clique com o botão direito > Abrir.
cd "$(dirname "$0")"
command -v node >/dev/null || { echo "Instale o Node.js LTS em https://nodejs.org e abra de novo."; open https://nodejs.org; read; exit; }
[ -f node_modules/.instalado-v2 ] || { rm -rf node_modules; npm install --no-audit --no-fund && touch node_modules/.instalado-v2; }
[ -f data/loja.db ] || { node scripts/setup.js --demo | tee SENHAS.txt; }
(sleep 3; open http://localhost:3000; open http://localhost:3000/admin.html) &
node server.js
