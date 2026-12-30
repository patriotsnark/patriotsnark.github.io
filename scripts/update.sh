#!/bin/bash
# Called by the workflow. Updates prices, saves them, and says whether the site should go out.
# The braces make bash read the whole file first, because the pull below can replace it.
{
set -e
git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
# Two uploads in a row start two runs. The second one must begin from what the first one saved.
git pull -q --ff-only || echo "::warning::Could not read the latest version, using the one from this run"
if ! python3 scripts/update_prices.py; then
  # A failed fetch never blocks a manual upload, the site goes out with the last saved prices.
  [ "$GITHUB_EVENT_NAME" = push ] || exit 1
fi
if ! git diff --quiet -- prices.json history.json; then
  git add prices.json history.json
  git commit -qm "Prices $(python3 -c "import json;p=json.load(open('prices.json'));print(p['day'],['open','close','close final'][p['stage']])")"
  saved=false
  for try in 1 2 3; do
    # If another run saved prices in the meantime, the ones fetched just now win.
    if git pull -q --rebase -X theirs && git push -q; then saved=true; break; fi
    git rebase --abort 2>/dev/null || true
    sleep "${PAUSE:-5}"
  done
  $saved || { echo "::error::Prices could not be saved"; exit 1; }
  go=true
elif [ "$GITHUB_EVENT_NAME" = schedule ]; then
  go=false
else
  go=true
fi
echo "Publish the site: $go"
echo "go=$go" >> "$GITHUB_OUTPUT"
exit 0
}
