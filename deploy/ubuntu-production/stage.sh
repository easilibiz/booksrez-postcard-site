#!/usr/bin/env bash
set -euo pipefail
umask 027

release=$(git rev-parse --short=12 HEAD)
release_dir=/srv/booksrez-go/releases/$release
service_file=$PWD/deploy/ubuntu-production/booksrez-go.service
getent passwd booksrezgo >/dev/null || useradd --system --user-group --home-dir /nonexistent --shell /usr/sbin/nologin booksrezgo
install -d -m 0755 /srv/booksrez-go/releases
install -d -m 0700 /etc/booksrez-go

export NEXT_TELEMETRY_DISABLED=1
corepack pnpm@10.15.0 install --frozen-lockfile
corepack pnpm@10.15.0 build
install -d -m 0755 "$release_dir/.next" "$release_dir/scripts" "$release_dir/db"
cp -a .next/standalone/. "$release_dir/"
cp -a .next/static "$release_dir/.next/"
cp -a public "$release_dir/"
install -m 0644 deploy/ubuntu-preview-v1.0.1/booksrez-customer-intro-review.mp4 "$release_dir/public/"
install -m 0644 scripts/migrate.mjs "$release_dir/scripts/"
install -m 0644 db/schema.sql "$release_dir/db/"
chmod -R a+rX "$release_dir"

if [ ! -e /etc/booksrez-go/production.env ]; then
  db_password=$(openssl rand -hex 32)
  import_secret=$(openssl rand -hex 32)
  events_secret=$(openssl rand -hex 32)
  runuser -u postgres -- psql -v ON_ERROR_STOP=1 --quiet <<SQL
CREATE ROLE booksrezgo LOGIN PASSWORD '$db_password';
CREATE DATABASE booksrezgo OWNER booksrezgo;
SQL
  (umask 077; cat > /etc/booksrez-go/production.env <<EOF
DATABASE_URL=postgresql://booksrezgo:$db_password@127.0.0.1:5432/booksrezgo
CAMPAIGN_IMPORT_SECRET=$import_secret
CAMPAIGN_EVENTS_SECRET=$events_secret
EOF
  )
fi

set -a
# This file is readable by root only; systemd supplies it to the app process.
source /etc/booksrez-go/production.env
set +a
cd "$release_dir"
node scripts/migrate.mjs
install -m 0644 "$service_file" /etc/systemd/system/booksrez-go.service
ln -sfn "$release_dir" /srv/booksrez-go/current
systemctl daemon-reload
systemctl enable booksrez-go
systemctl restart booksrez-go
for attempt in {1..30}; do
  if curl -fsS http://127.0.0.1:47833/api/health; then exit 0; fi
  sleep 1
done
systemctl status booksrez-go --no-pager
exit 1
