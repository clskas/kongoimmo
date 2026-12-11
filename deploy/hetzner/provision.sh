#!/usr/bin/env bash
# Préparation d'un serveur Hetzner Cloud neuf (Ubuntu 24.04) pour KongoImmo.
# À lancer UNE fois, en root :  bash provision.sh <utilisateur-deploy> "<clé-ssh-publique>"
#
# Fait : mises à jour auto, utilisateur deploy (sudo + docker), SSH par clé uniquement,
# pare-feu UFW (22/80/443), fail2ban, swap 2 Go, Docker Engine + compose plugin,
# dossier /opt/kongoimmo.
set -euo pipefail

DEPLOY_USER="${1:?Usage: provision.sh <user> \"<ssh-public-key>\"}"
SSH_KEY="${2:?Clé SSH publique requise}"
APP_DIR="/opt/kongoimmo"

[[ $EUID -eq 0 ]] || { echo "Lancer en root"; exit 1; }

echo "==> Paquets de base"
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get upgrade -y
apt-get install -y ca-certificates curl git ufw fail2ban unattended-upgrades rsync jq
dpkg-reconfigure -f noninteractive unattended-upgrades

echo "==> Fuseau horaire (Kinshasa)"
timedatectl set-timezone Africa/Kinshasa || true

echo "==> Swap 2 Go (utile sur CX22 / CAX11)"
if ! grep -q /swapfile <<<"$(swapon --show)"; then
  fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
  sysctl -w vm.swappiness=10 && echo 'vm.swappiness=10' > /etc/sysctl.d/99-swappiness.conf
fi

echo "==> Docker Engine"
if ! command -v docker >/dev/null; then
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
  chmod a+r /etc/apt/keyrings/docker.asc
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" \
    > /etc/apt/sources.list.d/docker.list
  apt-get update -y
  apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
fi
cat > /etc/docker/daemon.json <<'JSON'
{ "log-driver": "json-file", "log-opts": { "max-size": "20m", "max-file": "5" }, "live-restore": true }
JSON
systemctl restart docker

echo "==> Utilisateur $DEPLOY_USER"
id "$DEPLOY_USER" >/dev/null 2>&1 || adduser --disabled-password --gecos "" "$DEPLOY_USER"
usermod -aG sudo,docker "$DEPLOY_USER"
install -d -m 700 -o "$DEPLOY_USER" -g "$DEPLOY_USER" "/home/$DEPLOY_USER/.ssh"
grep -qF "$SSH_KEY" "/home/$DEPLOY_USER/.ssh/authorized_keys" 2>/dev/null || echo "$SSH_KEY" >> "/home/$DEPLOY_USER/.ssh/authorized_keys"
chown "$DEPLOY_USER:$DEPLOY_USER" "/home/$DEPLOY_USER/.ssh/authorized_keys"
chmod 600 "/home/$DEPLOY_USER/.ssh/authorized_keys"

echo "==> SSH : clé uniquement, pas de root"
cat > /etc/ssh/sshd_config.d/99-kongoimmo.conf <<'SSHD'
PermitRootLogin no
PasswordAuthentication no
KbdInteractiveAuthentication no
MaxAuthTries 3
SSHD
systemctl reload ssh || systemctl reload sshd

echo "==> Pare-feu UFW"
ufw default deny incoming
ufw default allow outgoing
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw allow 443/udp
ufw --force enable
# NB : Docker contourne UFW pour les ports publiés. Le compose Hetzner ne publie
# que 80/443 (Caddy) ; l'API n'écoute que sur 127.0.0.1. Ajouter aussi le
# Firewall Hetzner Cloud (console) avec les mêmes règles.

echo "==> fail2ban (SSH)"
cat > /etc/fail2ban/jail.d/sshd.local <<'F2B'
[sshd]
enabled = true
maxretry = 5
bantime = 1h
F2B
systemctl enable --now fail2ban

echo "==> Dossier application"
install -d -o "$DEPLOY_USER" -g "$DEPLOY_USER" "$APP_DIR"

cat <<MSG

✅ Serveur prêt.
Étapes suivantes (en tant que $DEPLOY_USER) :
  git clone <url-du-repo> $APP_DIR
  cd $APP_DIR && cp deploy/hetzner/.env.example .env && nano .env
  sudo cp deploy/hetzner/kongoimmo-backup.cron /etc/cron.d/kongoimmo-backup
Voir docs/DEPLOY-HETZNER.md
MSG
