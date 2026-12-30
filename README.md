# PatriotSnark

A comparison of 41 Indonesian banks, in English and Indonesian. Plain HTML, CSS and JavaScript with no build tools.

## Put it online

1. Create a **public** repository at https://github.com/new and leave it empty.
2. On the empty repository page choose **uploading an existing file**. Drag in everything inside this folder, including the hidden `.github` folder. On a Mac, press `Cmd + Shift + .` in Finder to see it. Commit to the `main` branch.
3. Open **Settings > Pages** and set **Source** to **GitHub Actions**.
4. Open **Actions > Site and prices > Run workflow**.

The site appears at `https://YOUR-NAME.github.io/YOUR-REPOSITORY/` about a minute later. If the first automatic run failed, that is because step 3 was not done yet. Step 4 fixes it.

## Prices

Prices come from Yahoo Finance, Monday to Friday at 09:10 and 16:10 WIB, with a repeat run at 09:25 and 16:25. cron-job.org starts the workflow at those times, because GitHub's own schedule often runs hours late and is kept only as a safety net. Weekends and exchange holidays change nothing. Each reader's page checks for new prices every minute and recalculates P/E, P/B, dividend yield, returns and scores.

- **Fresher prices:** create a free Cloudflare Worker, paste in `extras/worker.js`, and put its address in `config.js`. Prices are then about 10 to 12 minutes old whenever someone has the page open.
- **Stock split:** a price that jumps more than 50% is held back and flagged in the Actions log, because the earnings per share in `data.js` must be adjusted first.
- **Paused schedule:** GitHub can switch off schedules in repositories that go quiet for 60 days. The closing run saves prices every trading day, which keeps the repository active. If it ever stops, press **Enable workflow** in the Actions tab.
- Yahoo's feed is unofficial and can change without notice. If it fails, the site keeps the last good prices and shows their time.

## Who can edit

Only you and people you add under **Settings > Collaborators**. Others can read or copy a public repository, but cannot change yours.

## Files

| File | What it holds |
|---|---|
| `index.html` | Page frame and styles |
| `app.js` | Pages, charts, scoring |
| `data.js` | Bank profiles, accounts and ratios, one bank per line. Update after each quarter's results |
| `prices.json`, `history.json` | Written by the price job |
| `config.js` | Where prices come from, and the public Web3Forms key for the contact form |
| `logos/` | Drop in official logo files named by bank code, such as `BBCA.png` |
| `scripts/`, `.github/workflows/` | The price job and the publishing job |

## Sources

OJK publication reports (cfs.ojk.go.id), StockAnalysis, IDX, Yahoo Finance. Scores are a screening tool, not investment advice.
