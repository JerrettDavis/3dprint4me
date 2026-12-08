// One-command check that machine4.me is live and correctly configured.
//   node scripts/verify-machine4-live.mjs            # checks machine4.me
//   node scripts/verify-machine4-live.mjs example.me # checks another domain
// Exits 0 only when every check passes. Read-only: it never changes DNS or deployments.
import { Resolver } from "node:dns/promises";
import https from "node:https";

// Ask public resolvers, not the local one: a stale local cache (after a nameserver change) reports
// old records for hours and makes a finished setup look broken.
const dns = new Resolver();
dns.setServers(["1.1.1.1", "8.8.8.8"]);

// HTTPS GET that resolves the host through the public resolver, for the same stale-cache reason.
function get(host, path = "/") {
  return new Promise((resolve, reject) => {
    const lookup = (name, opts, cb) => dns.resolve4(name).then(a => (opts && opts.all ? cb(null, a.map(address => ({ address, family: 4 }))) : cb(null, a[0], 4)), cb);
    const req = https.request({ host, path, method: "GET", lookup, timeout: 15000 }, res => {
      let body = "";
      res.on("data", c => { if (body.length < 200000) body += c; });
      res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, location: res.headers.location, body }));
    });
    req.on("timeout", () => req.destroy(new Error("timed out")));
    req.on("error", reject);
    req.end();
  });
}

const domain = process.argv[2] || "machine4.me";
// Vercel's recommended apex records for this project (from its domain config, 2026-12-07).
const VERCEL_A = new Set(["216.198.79.1", "64.29.17.1", "76.76.21.21"]);
const VERCEL_CNAME = /vercel-dns(-\d+)?\.com\.?$/;

const results = [];
const check = async (name, fn) => {
  try {
    const detail = await fn();
    results.push({ name, ok: true, detail });
  } catch (error) {
    results.push({ name, ok: false, detail: error.message });
  }
};
const fail = message => { throw new Error(message); };

await check("nameservers are Cloudflare", async () => {
  const ns = await dns.resolveNs(domain);
  if (!ns.length || !ns.every(n => /\.ns\.cloudflare\.com\.?$/i.test(n))) fail(`got ${ns.join(", ") || "none"}`);
  return ns.join(", ");
});

await check("apex A record points at Vercel", async () => {
  const a = await dns.resolve4(domain);
  if (!a.some(ip => VERCEL_A.has(ip))) fail(`got ${a.join(", ")}; expected one of ${[...VERCEL_A].join(", ")}`);
  return a.join(", ");
});

await check("www CNAME points at Vercel", async () => {
  const c = await dns.resolveCname(`www.${domain}`);
  if (!c.some(v => VERCEL_CNAME.test(v))) fail(`got ${c.join(", ")}`);
  return c.join(", ");
});

await check("MX records exist (mail can arrive)", async () => {
  const mx = await dns.resolveMx(domain);
  if (!mx.length) fail("no MX records");
  return mx.map(m => m.exchange).join(", ");
});

await check("SPF record exists", async () => {
  const txt = (await dns.resolveTxt(domain)).map(r => r.join(""));
  const spf = txt.find(t => t.startsWith("v=spf1"));
  if (!spf) fail("no v=spf1 TXT record");
  return spf;
});

for (const host of [domain, `www.${domain}`]) {
  await check(host === domain ? `https://${host} returns 200` : `https://${host} serves the site or redirects to ${domain}`, async () => {
    const res = await get(host);
    const toApex = [301, 308].includes(res.status) && String(res.location ?? "").replace(/\/$/, "") === `https://${domain}`;
    if (host === domain ? res.status !== 200 : !(res.status === 200 || toApex)) fail(`status ${res.status}${res.location ? ` -> ${res.location}` : ""}`);
    return toApex ? `${res.status} -> ${res.location}` : "200";
  });
}

await check("security headers present", async () => {
  const res = await get(domain);
  const missing = ["strict-transport-security", "content-security-policy", "x-content-type-options", "x-frame-options"].filter(h => !res.headers[h]);
  if (missing.length) fail(`missing ${missing.join(", ")}`);
  return "HSTS, CSP, nosniff, frame options";
});

await check("page is machine4.me, not a parking page", async () => {
  const { body } = await get(domain);
  if (!/Laser, CNC and PCB fabrication/.test(body)) fail("expected landing page copy not found");
  return "landing page copy found";
});

let failed = 0;
for (const r of results) {
  if (!r.ok) failed++;
  console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name}${r.detail ? `  (${r.detail})` : ""}`);
}
console.log(failed ? `\n${failed} of ${results.length} checks failed for ${domain}.` : `\nAll ${results.length} checks passed for ${domain}.`);
process.exit(failed ? 1 : 0);
