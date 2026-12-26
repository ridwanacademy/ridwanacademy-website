// The academy's timer: a small free Cloudflare Worker named "ridwan-timer", run every five minutes (*/5 * * * *).
// It holds no key and no data. It only asks the website to send the class alerts that are due.
export default {
  async scheduled() {
    const B = 'https://ridwanacademy-website.pages.dev/api/remind', r = await fetch(B), {jobs = []} = await r.json();
    for (const j of jobs) await fetch(B + '?j=' + encodeURIComponent(j));
  }
};
