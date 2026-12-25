#!/bin/sh
# Vom 4.1. bis 20.1.2027 das Roulette-Icon ausliefern. Läuft nur beim Veröffentlichen (static.yml), das Repo bleibt unverändert.
tag=${1:-$(TZ=Europe/Berlin date +%Y%m%d)}
[ "$tag" -ge 20270104 ] && [ "$tag" -le 20270120 ] || exit 0
sed -i 's/"icon-192\.png"/"icon-casino-192.png"/; s/"icon-512\.png"/"icon-casino-512.png"/; s/"icon-maskable-512\.png"/"icon-casino-maskable-512.png"/' manifest.webmanifest
sed -i 's/href="apple-touch-icon\.png"/href="apple-touch-icon-casino.png"/' index.html
echo "Casino-Icon aktiv ($tag)"
