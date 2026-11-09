#!/usr/bin/env bash
# Recompila @felipechandiadev/ui desde kai-ui-web, lo empaqueta en web-admin/vendor
# y actualiza la dependencia. Uso: scripts/vendor-ui.sh [ruta-a-kai-ui-web]
set -euo pipefail

WEB_ADMIN="$(cd "$(dirname "$0")/.." && pwd)"
KAI="${1:-$WEB_ADMIN/../../kai-ui/kai-ui-web}"
VENDOR="$WEB_ADMIN/vendor"

if [ ! -f "$KAI/package.json" ]; then
  echo "No encuentro kai-ui-web en: $KAI" >&2
  exit 1
fi

VERSION="$(node -p "require('$KAI/package.json').version")"
echo "Compilando kai-ui-web $VERSION"
(cd "$KAI" && npm run build)

mkdir -p "$VENDOR"
rm -f "$VENDOR"/felipechandiadev-ui-*.tgz
(cd "$KAI" && npm pack --pack-destination "$VENDOR" >/dev/null)

cd "$WEB_ADMIN"
npm install --no-audit --no-fund "@felipechandiadev/ui@file:vendor/felipechandiadev-ui-$VERSION.tgz"
echo "Listo: vendor/felipechandiadev-ui-$VERSION.tgz. Revisa el diff y haz commit."
