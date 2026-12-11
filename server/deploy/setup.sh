#!/usr/bin/env bash
# Setup sekali di VPS Ubuntu 24.04 (jalankan sebagai root):  bash setup.sh evanthe.my.id
set -euo pipefail
DOMAIN="${1:?pakai: bash setup.sh <domain>}"
apt-get update
apt-get install -y git curl debian-keyring debian-archive-keyring apt-transport-https ufw
# Node 22
curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
apt-get install -y nodejs
# Caddy
curl -1sLf https://dl.cloudsmith.io/public/caddy/stable/gpg.key | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt > /etc/apt/sources.list.d/caddy-stable.list
apt-get update && apt-get install -y caddy
# kode website + server
id evanthe >/dev/null 2>&1 || useradd --system --home /srv/evanthe --shell /usr/sbin/nologin evanthe
[ -d /srv/evanthe/.git ] || git clone https://github.com/ZiellMainn/tutorial-mc-ziell /srv/evanthe
chown -R evanthe:evanthe /srv/evanthe
mkdir -p /var/lib/evanthe-pay && chown evanthe:evanthe /var/lib/evanthe-pay
[ -f /etc/evanthe-pay.env ] || { cp /srv/evanthe/server/.env.example /etc/evanthe-pay.env; sed -i "s#https://evanthe.my.id#https://$DOMAIN#" /etc/evanthe-pay.env; chmod 600 /etc/evanthe-pay.env; }
sed "s/evanthe.my.id/$DOMAIN/g" /srv/evanthe/server/deploy/Caddyfile > /etc/caddy/Caddyfile
cp /srv/evanthe/server/deploy/evanthe-pay.service /etc/systemd/system/
# update otomatis dari GitHub tiap 5 menit
cp /srv/evanthe/server/deploy/evanthe-update.sh /usr/local/bin/evanthe-update && chmod +x /usr/local/bin/evanthe-update
echo "*/5 * * * * root /usr/local/bin/evanthe-update >/dev/null 2>&1" > /etc/cron.d/evanthe-update
ufw allow OpenSSH && ufw allow 80 && ufw allow 443 && ufw --force enable
systemctl daemon-reload && systemctl enable --now evanthe-pay && systemctl reload caddy
echo "Selesai. Isi /etc/evanthe-pay.env (IPAYMU_VA, IPAYMU_KEY, PANEL_KEY) lalu: systemctl restart evanthe-pay"
echo "IP outbound server ini (untuk form iPaymu): $(curl -4 -s https://api.ipify.org)"
