/*
 * Step-by-step connectivity diagnosis for MongoDB Atlas.
 * Runs the SAME checks the driver does, one layer at a time, and prints the
 * exact layer that breaks:
 *   1. env/URI      — is MONGODB_URI set? (credentials masked)
 *   2. DNS SRV/TXT  — does the cluster hostname resolve? (mongodb+srv only)
 *   3. TCP 27017    — is the port reachable?
 *   4. TLS          — does the handshake complete? (verification ENABLED)
 *   5. Auth         — driver-level connect with your real credentials
 *
 * Usage: npm run diagnose
 *
 * Known failure signature: TLS step fails with
 *   "tlsv1 alert internal error ... SSL alert number 80"
 * -> the server itself aborts the handshake BEFORE authentication, which
 *    means your public IP is not in Atlas -> Security -> Network Access.
 */
import net from "node:net";
import tls from "node:tls";
import dns from "node:dns/promises";
import { loadEnv, getUri, getDbName, maskUri, connectMongo, describeMongoError } from "../src/lib/db.js";

loadEnv();

function step(n, label) {
  console.log(`\n── [${n}/5] ${label}`);
}

function tcpTest(host, port, timeout = 8000) {
  return new Promise((resolve) => {
    const sock = net.connect({ host, port });
    const t = setTimeout(() => { sock.destroy(); resolve({ ok: false, error: "timeout" }); }, timeout);
    sock.on("connect", () => { clearTimeout(t); sock.destroy(); resolve({ ok: true }); });
    sock.on("error", (e) => { clearTimeout(t); resolve({ ok: false, error: e.message }); });
  });
}

function tlsTest(host, port, timeout = 10000) {
  return new Promise((resolve) => {
    const sock = tls.connect({ host, port, servername: host }); // verification ON
    const t = setTimeout(() => { sock.destroy(); resolve({ ok: false, error: "timeout" }); }, timeout);
    sock.on("secureConnect", () => {
      clearTimeout(t);
      resolve({ ok: true, protocol: sock.getProtocol(), authorized: sock.authorized });
      sock.destroy();
    });
    sock.on("error", (e) => { clearTimeout(t); resolve({ ok: false, error: e.message }); });
  });
}

let hosts = [];
let uri = getUri();

step(1, "Environment / connection string");
if (!uri) {
  console.log("   ✗ MONGODB_URI is not set. Copy .env.example to .env and fill it in.");
  process.exit(1);
}
console.log(`   ✓ MONGODB_URI present: ${maskUri(uri)}`);
console.log(`   ✓ MONGODB_DB: ${getDbName()}`);

const isSrv = uri.startsWith("mongodb+srv://");
let srvHost = null;
try {
  const u = new URL(uri.replace("mongodb+srv://", "https://").replace("mongodb://", "https://"));
  srvHost = u.host;
} catch {
  console.log("   ✗ Could not parse MONGODB_URI — check its format.");
  process.exit(1);
}

step(2, "DNS (SRV/TXT records)");
if (isSrv) {
  try {
    const srv = await dns.resolveSrv(`_mongodb._tcp.${srvHost}`);
    hosts = srv.map((r) => r.name);
    console.log(`   ✓ SRV resolved: ${srv.length} shard host(s)`);
    try {
      const txt = await dns.resolveTxt(srvHost);
      console.log(`   ✓ TXT: ${txt.map((t) => t.join("")).join(" | ")}`);
    } catch {
      console.log("   ⚠ no TXT record (replicaSet not advertised) — driver may still work");
    }
  } catch (e) {
    console.log(`   ✗ SRV lookup failed: ${e.message}`);
    console.log("     → check the cluster hostname in Atlas → Connect, and your DNS resolver.");
    process.exit(1);
  }
} else {
  hosts = [srvHost];
  console.log(`   (non-SRV URI) host: ${srvHost}`);
}

step(3, "TCP connectivity to :27017");
let tcpOk = false;
for (const h of hosts) {
  const r = await tcpTest(h, 27017);
  console.log(`   ${r.ok ? "✓" : "✗"} ${h}:27017 ${r.ok ? "" : "(" + r.error + ")"}`);
  tcpOk ||= r.ok;
}
if (!tcpOk) {
  console.log("\n   CONCLUSION: TCP is blocked → firewall/VPN/ISP, or the cluster is paused");
  console.log("   in Atlas. Nothing in the app code is wrong.");
  process.exit(1);
}

step(4, "TLS handshake (certificate verification ENABLED)");
let alert80 = false;
for (const h of hosts) {
  const r = await tlsTest(h, 27017);
  if (r.ok) {
    console.log(`   ✓ ${h} — TLS ${r.protocol}, certificate ${r.authorized ? "verified" : "NOT verified"}`);
  } else {
    const d = describeMongoError({ message: r.error });
    if (d.code === "TLS_REJECTED") alert80 = true;
    console.log(`   ✗ ${h} — ${r.error.slice(0, 120)}`);
  }
}
if (alert80) {
  console.log("\n   CONCLUSION: Atlas itself aborts the TLS handshake (alert 80) BEFORE");
  console.log("   authentication. Your client reaches the cluster, but the cluster refuses");
  console.log("   your source IP. This is an Atlas-side configuration issue, NOT code, NOT");
  console.log("   certificates, NOT Node.js/OpenSSL.");
  console.log("\n   FIX (Atlas web UI):");
  console.log("     Security → Network Access → ADD IP ENTRY:");
  console.log("       - add your current public IPv4 (see https://www.whatismyip.com), or");
  console.log("       - add 0.0.0.0/0 temporarily to confirm, then narrow it again.");
  console.log("   Wait ~1 minute for the entry to propagate, then run: npm run seed");
  console.log("\n   If the IP IS already allowlisted: a VPN/proxy/antivirus is intercepting");
  console.log("   TLS — disable it or add an exclusion, then retest.");
  process.exit(1);
}

step(5, "Full driver connection (with credentials)");
try {
  const conn = await connectMongo();
  console.log(`   ✓ connected to db "${conn.name}" — everything up to MongoDB itself works.`);
  await mongoose_disconnect_safe();
  console.log("\n   ALL CHECKS PASSED. Run: npm run seed");
  process.exit(0);
} catch (err) {
  const d = describeMongoError(err);
  console.log(`   ✗ ${d.code}: ${d.message}`);
  console.log(`     HINT: ${d.hint}`);
  process.exit(1);
}

async function mongoose_disconnect_safe() {
  const mongoose = (await import("mongoose")).default;
  await mongoose.disconnect().catch(() => {});
}
