#!/bin/bash
cd "$(dirname "$0")"
command -v node >/dev/null || { echo "Falta Node.js: instálalo desde https://nodejs.org y vuelve a abrir este archivo."; open https://nodejs.org; read -r; exit 1; }
[ -d node_modules ] || npm install --omit=dev
(sleep 2; open http://localhost:3000) &
echo "No cierres esta ventana mientras juegan. Para apagar: Ctrl+C"
node server.js
