"""Fetch IDX bank share prices and monthly history, then write prices.json and history.json.

Standard library only. Source: Yahoo Finance chart data, about 10 minutes behind IDX.
Exit code 0: files written. Exit code 1: too few quotes came back, files left untouched.
"""
import datetime as dt
import json
import os
import pathlib
import sys
import time
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
TICKERS = ("BBCA BBRI BMRI BBNI BNGA PNBN BRIS BTPN BNLI NISP BDMN BBTN MEGA BNII BJBR MAYA BJTM SDRA "
           "BTPS ARTO BBKP BBHI BBYB BBSI AGRO SUPA BSIM NOBU BANK").split()
HOSTS = os.environ.get("QUOTE_HOSTS", "https://query1.finance.yahoo.com https://query2.finance.yahoo.com").split()
WIB = dt.timezone(dt.timedelta(hours=7))
MIN_QUOTES = 20          # fewer than this and the run counts as failed
MAX_JUMP = 0.5           # a move above 50% since the last file is a split or a bad tick, not a day's trade
MONTHS = 61


def fetch(ticker):
    now = int(time.time())
    start = now - int(5.4 * 365.25 * 86400)
    error = None
    for attempt in range(3):
        for host in HOSTS:
            url = f"{host}/v8/finance/chart/{ticker}.JK?interval=1mo&period1={start}&period2={now}"
            try:
                req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0", "Accept": "application/json"})
                with urllib.request.urlopen(req, timeout=20) as r:
                    return json.load(r)["chart"]["result"][0]
            except Exception as e:  # network errors, 429s and odd payloads are all worth another try
                error = e
        time.sleep(2 * (attempt + 1))
    raise RuntimeError(f"{ticker}: {error}")


def parse(result):
    meta = result["meta"]
    price = float(meta["regularMarketPrice"])
    if not price > 0:
        raise ValueError("no price")
    change = meta.get("regularMarketChangePercent")
    row = {"p": round(price, 2), "cp": None if change is None else round(change, 2), "t": int(meta["regularMarketTime"])}
    closes = result["indicators"]["quote"][0]["close"]
    adjusted = result["indicators"]["adjclose"][0]["adjclose"]
    months = {}  # the running month appears twice, so the later value wins
    for stamp, c, a in zip(result["timestamp"], closes, adjusted):
        if c and a:
            months[dt.datetime.fromtimestamp(stamp, WIB).strftime("%Y-%m")] = [round(c, 2), round(a, 2)]
    return row, [[m, *months[m]] for m in sorted(months)][-MONTHS:]


def load(name):
    try:
        return json.loads((ROOT / name).read_text())
    except (OSError, ValueError):
        return {}


def main():
    old_rows = load("prices.json").get("rows", {})
    rows, history = dict(old_rows), load("history.json")
    good, problems = 0, []
    for ticker in TICKERS:
        try:
            row, months = parse(fetch(ticker))
            before = old_rows.get(ticker, {}).get("p")
            if before and abs(row["p"] / before - 1) > MAX_JUMP:
                raise ValueError(f"moved from {before} to {row['p']}, check for a split")
            rows[ticker] = row
            if len(months) > 1:
                history[ticker] = months
            good += 1
        except Exception as e:
            problems.append(f"{ticker}: {e}")
        time.sleep(0.2)
    for p in problems:
        print("::warning::" + p)
    if good < MIN_QUOTES:
        print(f"::error::Only {good} of {len(TICKERS)} quotes arrived. Keeping the previous prices.")
        return 1
    out = {"source": "Yahoo Finance", "fetched": int(time.time()), "rows": rows}
    (ROOT / "prices.json").write_text(json.dumps(out, separators=(",", ":")) + "\n")
    (ROOT / "history.json").write_text("{\n" + ",\n".join(f'"{k}":{json.dumps(v, separators=(",", ":"))}' for k, v in history.items()) + "\n}\n")
    print(f"Updated {good} of {len(TICKERS)} shares.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
