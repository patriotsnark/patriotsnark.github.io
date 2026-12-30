#!/bin/bash
# Called by the workflow. Updates prices, saves them, and says whether the site should go out.
set -e
if ! python3 scripts/update_prices.py; then
  # A failed fetch never blocks a manual upload, the site goes out with the last saved prices.
  [ "$GITHUB_EVENT_NAME" = push ] || exit 1
fi
if ! git diff --quiet -- prices.json history.json; then
  git config user.name "github-actions[bot]"
  git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
  git add prices.json history.json
  git commit -qm "Prices $(python3 -c "import json;p=json.load(open('prices.json'));print(p['day'],['open','close','close final'][p['stage']])")"
  git pull -q --rebase
  git push -q
  go=true
elif [ "$GITHUB_EVENT_NAME" = schedule ]; then
  go=false
else
  go=true
fi
echo "Publish the site: $go"
echo "go=$go" >> "$GITHUB_OUTPUT"
