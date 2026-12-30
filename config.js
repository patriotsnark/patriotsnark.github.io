/* Where the page looks for prices.
   "prices.json" is refreshed by GitHub about every 10 minutes during IDX hours.
   For fresher prices, set up extras/worker.js and put its address here,
   for example "https://patriotsnark-prices.yourname.workers.dev". */
window.PS_CONFIG = {
  feed: "prices.json",
  pollSeconds: 60,
  formKey: "60e6baa0-fa34-47f7-9cfc-e7a31b220e0c"   /* Web3Forms access key for the contact form. It is public, not a password */
};
