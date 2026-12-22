/* Where the page looks for prices.
   "prices.json" is refreshed by GitHub about every 10 minutes during IDX hours.
   For fresher prices, set up extras/worker.js and put its address here,
   for example "https://patriotsnark-prices.yourname.workers.dev". */
window.PS_CONFIG = {
  feed: "prices.json",
  pollSeconds: 60
};
