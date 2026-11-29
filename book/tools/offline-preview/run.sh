#!/usr/bin/env bash
# Offline PREVIEW build for sandboxes that cannot run "npm install" (no network).
#
# It runs the real build/build.js, but with stand-ins for mermaid and highlight.js, so:
#   - diagrams appear as dashed boxes that show the Mermaid SOURCE (nothing is rendered or syntax-checked)
#   - code highlighting is simplified
# Everything else is real: layout, numbering, TOC, header index, page-split checks.
# Output PDFs are renamed PREVIEW-*-NO-DIAGRAMS.pdf so they cannot be mistaken for the real book.
#
# Usage:  bash tools/offline-preview/run.sh
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
BOOK="$(cd "$HERE/../.." && pwd)"

if [ -d "$BOOK/node_modules/mermaid" ] && [ -d "$BOOK/node_modules/highlight.js" ]; then
  echo "Real dependencies are installed. Run 'npm run build' instead of this preview script." >&2
  exit 1
fi

# Find a playwright-core that is already installed on the machine (path differs between sandboxes).
PW="${PLAYWRIGHT_NODE_MODULES:-}"
if [ -z "$PW" ]; then
  for d in /inner_container/opt/toolchains/.nvm/versions/node/*/lib/node_modules/@playwright/mcp/node_modules \
           "$(npm root -g 2>/dev/null)/@playwright/mcp/node_modules" "$(npm root -g 2>/dev/null)"; do
    if [ -d "$d/playwright-core" ] || [ -d "$d/playwright" ]; then PW="$d"; break; fi
  done
fi
[ -n "$PW" ] || { echo "No playwright found. Set PLAYWRIGHT_NODE_MODULES to a node_modules folder containing playwright-core." >&2; exit 1; }
[ -z "${PLAYWRIGHT_BROWSERS_PATH:-}" ] && [ -d /inner_container/opt/playwright ] && export PLAYWRIGHT_BROWSERS_PATH=/inner_container/opt/playwright

cd "$BOOK"
NODE_PATH="$HERE/stubs:$PW" node build/build.js "$@"

# Rename so stub-built files are never confused with real output.
cd output
for f in Chapter-*.pdf Frontend-System-Design-Book.pdf; do
  [ -f "$f" ] || continue
  case "$f" in
    Frontend-System-Design-Book.pdf) mv -f "$f" "PREVIEW-Frontend-System-Design-Book-NO-DIAGRAMS.pdf" ;;
    *) mv -f "$f" "PREVIEW-${f%.pdf}-NO-DIAGRAMS.pdf" ;;
  esac
done
[ -n "${KEEP_BUILD:-}" ] || rm -rf "$BOOK/.build"   # KEEP_BUILD=1 keeps .build/ for tools/verify-toc.py
echo
echo "Preview files (diagrams NOT rendered):"
ls -1 "$BOOK/output" | grep PREVIEW || true
