#!/usr/bin/env bash
# Tarik perubahan terbaru dari GitHub; restart server pembayaran kalau kodenya berubah.
set -e
cd /srv/evanthe
before=$(git rev-parse HEAD)
sudo -u evanthe git pull -q --ff-only
after=$(git rev-parse HEAD)
if [ "$before" != "$after" ] && git diff --name-only "$before" "$after" | grep -qE '^(server/|assets/catalog.js)'; then
  systemctl restart evanthe-pay
fi
