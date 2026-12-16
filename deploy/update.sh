#!/usr/bin/env sh
# Updates Ember to the latest images. Run on the server: ./update.sh
# Pass --build to build the images on this machine instead of pulling them.
set -eu
cd "$(dirname "$0")"

git pull --ff-only

if [ "${1:-}" = "--build" ]; then
  docker compose build --pull
else
  docker compose pull
fi

docker compose up -d --remove-orphans
docker image prune -f
docker compose ps
