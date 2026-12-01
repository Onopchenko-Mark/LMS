#!/usr/bin/env bash
# Backs up the Atlas database (MONGO_URI_PROD in .env.prod) into /srv/lms/backups as a gzipped
# mongodump archive and keeps the newest 7. deploy.sh runs it nightly from the deploy user's
# crontab; it also works by hand:
#
#   bash /srv/lms/deploy/backup.sh
#
# mongodump runs in a pinned mongo image, so nothing is installed on the server. The URI goes
# from .env.prod straight into the container's environment, never into the host's argument
# lists; mongodump's own messages show it with the user and password redacted.
set -euo pipefail

cd "$(dirname "$0")/.."
image=mongo:8.0.38@sha256:479e85ced54ffb8a40dade1dcde2da2a9ae858515b9415e9cc54bfb8f0575d01
file=backups/lms-$(date -u +%Y%m%dT%H%M%SZ).archive.gz
umask 077
# Written under a temporary name, so a failed run never leaves a file that looks like a good backup
trap 'rm -f backups/*.partial' EXIT

grep -q '^MONGO_URI_PROD=.' .env.prod || { echo "MONGO_URI_PROD is not set in $PWD/.env.prod" >&2; exit 1; }
docker run --rm --env-file <(grep '^MONGO_URI_PROD=' .env.prod) "$image" \
  sh -c 'exec mongodump --uri="$MONGO_URI_PROD" --gzip --archive' >"$file.partial"
mv "$file.partial" "$file"

# The names sort by time, newest first
find backups -maxdepth 1 -name 'lms-*.archive.gz' | sort -r | tail -n +8 | xargs -r rm -f --
echo "Backed up to $PWD/$file"
