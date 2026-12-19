#!/bin/zsh
cd "${0:A:h}" || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
node server.mjs &
server=$!
trap 'kill "$server" 2>/dev/null' EXIT INT TERM
sleep 1
if kill -0 "$server" 2>/dev/null; then
  open "http://127.0.0.1:${PORT:-4173}"
  wait "$server"
fi
