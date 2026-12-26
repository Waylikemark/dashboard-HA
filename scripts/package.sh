#!/usr/bin/env bash
# Makes calm_dashboard.zip, what the Marketplace installs: the integration, the built dashboard in "www" and the right version number.
# Run "npm run build" first. The version in the manifest of the repo is always 0.0.0; package.json is the only place where it is set.
set -euo pipefail
cd "$(dirname "$0")/.."
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
cp -r custom_components/calm_dashboard/. "$out"
rm -rf "$out/__pycache__" "$out/www"
mkdir "$out/www"
cp dist/calm-dashboard* "$out/www"
node -e '
  const fs = require("node:fs"), file = process.argv[1] + "/manifest.json", manifest = JSON.parse(fs.readFileSync(file));
  manifest.version = JSON.parse(fs.readFileSync("package.json")).version;
  fs.writeFileSync(file, JSON.stringify(manifest, null, 2) + "\n");
' "$out"
rm -f calm_dashboard.zip
(cd "$out" && zip -qr - .) > calm_dashboard.zip
unzip -l calm_dashboard.zip
