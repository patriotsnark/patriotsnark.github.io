"""Fetch IDX bank share prices and monthly history, then write prices.json and history.json.

Standard library only. Source: Yahoo Finance chart data.

Timetable, Monday to Friday: 09:10 opening prices, 16:10 closing prices. Runs at 09:25 and
16:25 repeat them, to catch a slow source and trades reported up to 16:15. The script reads
when the Jakarta Composite last traded, so weekends, exchange holidays and repeated runs
change nothing.

Exit code 0: files written, or nothing new. Exit code 1: too few quotes came back, files left untouched.
"""
import datetime as dt
import json
import os
import pathlib
import sys
import time
import urllib.request

ROOT = pathlib.Path(os.environ.get("SITE_ROOT", pathlib.Path(__file__).resolve().parent.parent))
TICKERS = ("BBCA BBRI BMRI BBNI BNGA PNBN BRIS BTPN BNLI NISP BDMN BBTN MEGA BNII BJBR MAYA BJTM SDRA "
           "BTPS ARTO BBKP BBHI BBYB BBSI AGRO SUPA BSIM NOBU BANK").split()
HOSTS = os.environ.get("QUOTE_HOSTS", "https://query1.finance.yahoo.com https://query2.finance.yahoo.com").split()
WIB = dt.timezone(dt.timedelta(hours=7))
MIN_QUOTES = 20          # fewer than this and the run counts as failed
MAX_JUMP = 0.5           # a move above 50% since the last file is a split or a bad tick, not a day's trade
MONTHS = 61
CLOSE = dt.time(15, 45)  # an index tick at or after this belongs to the closing session
ENOUGH = dt.time(16, 5)  # from here on the clock says the closing auction is over
SETTLE = dt.time(16, 20) # and from here on late reported trades are in too, so the figures are final


def fetch(ticker, market=".JK"):
    now = int(time.time())
    start = now - int(5.4 * 365.25 * 86400)
    error = None
    for attempt in range(3):
        for host in HOSTS:
            url = f"{host}/v8/finance/chart/{ticker}{market}?interval=1mo&period1={start}&period2={now}"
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


def stage(day, last, now):
    """0 opening, 1 closing price, 2 closing price that is final."""
    if now.date() > day:
        return 2
    if last < CLOSE or now.time() < ENOUGH:
        return 0
    return 2 if now.time() >= SETTLE else 1


def expected(now):
    """What a run at the fixed times should find. None at any other time."""
    if now.weekday() < 5 and dt.time(9, 5) <= now.time() < dt.time(9, 20):
        return now.date(), 0
    if now.weekday() < 5 and ENOUGH <= now.time() < SETTLE:
        return now.date(), 1
    return None


def clock():
    return dt.datetime.fromtimestamp(float(os.environ.get("NOW", time.time())), WIB)


def main():
    old = load("prices.json")
    for wait in range(6):  # the source can lag a little, so give it up to four minutes
        try:
            tick = dt.datetime.fromtimestamp(fetch("%5EJKSE", "")["meta"]["regularMarketTime"], WIB)
        except RuntimeError as e:
            print(f"::error::{e}. Keeping the previous prices.")
            return 1
        now = clock()
        found, want = (tick.date(), stage(tick.date(), tick.time(), now)), expected(now)
        if not want or found >= want or wait == 5:
            break
        time.sleep(float(os.environ.get("PAUSE", 48)))
    if old.get("day"):
        have = (dt.date.fromisoformat(old["day"]), old["stage"])
        if found <= have:
            print(f"Nothing new. Last trade on the exchange: {tick:%Y-%m-%d %H:%M} WIB.")
            return 0

    old_rows = old.get("rows", {})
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
    out = {"source": "Yahoo Finance", "day": found[0].isoformat(), "stage": found[1], "fetched": int(now.timestamp()), "rows": rows}
    (ROOT / "prices.json").write_text(json.dumps(out, separators=(",", ":")) + "\n")
    (ROOT / "history.json").write_text("{\n" + ",\n".join(f'"{k}":{json.dumps(v, separators=(",", ":"))}' for k, v in history.items()) + "\n}\n")
    print(f"Updated {good} of {len(TICKERS)} shares.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
