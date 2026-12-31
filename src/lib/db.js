/*
 * Centralized MongoDB connection utility.
 *
 * Every entry point (Next.js routes, seed script, owner script, test scripts)
 * goes through connectMongo() so that:
 *   - env vars are loaded consistently (via @next/env, same as Next.js uses)
 *   - only ONE connection is created per process (single-flight promise,
 *     cached on globalThis so Next.js dev hot-reload doesn't duplicate it)
 *   - connection timeouts are applied and errors are classified with an
 *     actionable hint instead of a raw SSL/network stack trace
 *
 * TLS certificate verification is ALWAYS left enabled (no tlsAllowInvalid*
 * options are ever set) — MongoDB Atlas uses valid certificates.
 */
import mongoose from "mongoose";
import nextEnv from "@next/env";

// Load .env/.env.local the same way Next.js does. Idempotent: Next.js has
// already loaded these when running inside the app, and scripts call this
// before touching process.env.
export function loadEnv() {
  try {
    nextEnv.loadEnvConfig(process.cwd());
  } catch {
    // e.g. edge runtime or unusual cwd — caller's env applies as-is
  }
}

export const DEFAULT_DB_NAME = "interiosync";

// Single-flight connection state, shared across Next.js module reloads.
const state = (globalThis.__interiosyncMongo ||= { promise: null });

export function getUri() {
  loadEnv();
  return process.env.MONGODB_URI || "";
}

export function getDbName() {
  return process.env.MONGODB_DB || DEFAULT_DB_NAME;
}

// Masks credentials in a connection string so logs never leak secrets.
export function maskUri(uri) {
  try {
    const u = new URL(uri.replace("mongodb+srv://", "https://").replace("mongodb://", "https://"));
    const userinfo = u.username ? `${u.username}:***@` : "";
    return `${uri.startsWith("mongodb+srv://") ? "mongodb+srv://" : "mongodb://"}${userinfo}${u.host}${u.pathname}${u.search}`;
  } catch {
    return "<unparseable MONGODB_URI>";
  }
}

/*
 * Classifies a connection error into { code, message, hint }.
 * Evidence base: MongoDB Atlas terminates the TCP handshake for clients whose
 * IP is NOT in the Network Access allowlist (or when a TLS-intercepting
 * middlebox sits in between) by sending a TLS alert 80 ("tlsv1 alert internal
 * error") DURING the handshake — before authentication is even attempted.
 */
// Deeply collects message strings from an error graph: cause chains,
// ServerSelectionError.reason.errors (a Map of per-server errors), arrays…
function collectErrorStrings(obj, out = [], depth = 0) {
  if (depth > 5 || out.length > 60) return out;
  if (typeof obj === "string") {
    out.push(obj);
    return out;
  }
  if (obj && typeof obj === "object") {
    if (obj instanceof Map) {
      for (const v of obj.values()) collectErrorStrings(v, out, depth + 1);
      return out;
    }
    if (Array.isArray(obj)) {
      for (const v of obj) collectErrorStrings(v, out, depth + 1);
      return out;
    }
    if (obj instanceof Error) {
      out.push(obj.message || "");
      if (obj.cause) collectErrorStrings(obj.cause, out, depth + 1);
      return out;
    }
    for (const v of Object.values(obj)) collectErrorStrings(v, out, depth + 1);
  }
  return out;
}

export function describeMongoError(err) {
  const raw = collectErrorStrings(err).join(" | ");

  if (/alert number 80|tlsv1 alert internal error/i.test(raw)) {
    return {
      code: "TLS_REJECTED",
      message: "The server aborted the TLS handshake (tlsv1 alert internal error, alert 80).",
      hint:
        "This alert is sent BY MongoDB Atlas during the handshake, BEFORE authentication, " +
        "which almost always means your current public IP is NOT in the Atlas Network " +
        "Access allowlist (or a TLS-intercepting VPN/proxy/antivirus is mangling the " +
        "handshake). Fix: Atlas web UI → Security → Network Access → ADD IP ENTRY → " +
        "add your current public IP (or 0.0.0.0/0 temporarily to confirm), then retry. " +
        "Check https://www.whatismyip.com for your current public IPv4 address.",
    };
  }
  if (/ENOTFOUND|getaddrinfo/i.test(raw)) {
    return {
      code: "DNS",
      message: "DNS resolution failed.",
      hint:
        "The cluster hostname could not be resolved. Check the MONGODB_URI hostname, " +
        "your DNS server, and that the Atlas cluster still exists: " +
        "Resolve-DnsName _mongodb._tcp.<cluster-host> -Type SRV",
    };
  }
  if (/ETIMEDOUT|ECONNREFUSED|ECONNRESET|EHOSTUNREACH|ENETUNREACH/i.test(raw)) {
    return {
      code: "NETWORK",
      message: "TCP connection to the cluster failed or timed out.",
      hint:
        "Outbound TCP 27017 is blocked, or the cluster is paused/removed in Atlas, or " +
        "your IP is not in Atlas Network Access. Test with: " +
        "Test-NetConnection <shard-host> -Port 27017",
    };
  }
  if (/authentication|auth failed|bad auth|unauthorized|sasl/i.test(raw)) {
    return {
      code: "AUTH",
      message: "TLS is fine, but Atlas rejected the credentials.",
      hint:
        "Fix Database Access in Atlas (user name/password, or reset the password). " +
        "The connection string itself and TLS are working.",
    };
  }
  if (/server selection timed out/i.test(raw)) {
    return {
      code: "TIMEOUT",
      message: "No cluster node became selectable in time.",
      hint:
        "Usually the IP allowlist again (Atlas silently drops pre-auth connections), " +
        "or a firewall on outbound port 27017, or the cluster is paused.",
    };
  }
  return {
    code: "UNKNOWN",
    message: err?.message || "Unknown connection error.",
    hint: "Compare against https://www.mongodb.com/docs/atlas/troubleshooting-connection/",
  };
}

function logDiagnosis(err) {
  const d = describeMongoError(err);
  console.error(`\n[InterioSync] MongoDB connection failed — ${d.code}: ${d.message}`);
  console.error(`[InterioSync] HINT: ${d.hint}`);
  if (d.code === "TLS_REJECTED" || d.code === "TIMEOUT" || d.code === "NETWORK") {
    console.error("[InterioSync] (TLS certificate verification stays enabled; this is an IP/network configuration issue, not a certificate issue.)");
  }
}

export function connectOptions(overrides = {}) {
  return {
    dbName: getDbName(),
    serverSelectionTimeoutMS: Number(process.env.MONGODB_TIMEOUT_MS) || 15000,
    connectTimeoutMS: 20000,
    socketTimeoutMS: 45000,
    // Windows + Happy Eyeballs (autoSelectFamily) has caused flaky handshakes
    // with Atlas frontends; disable it so the driver uses plain sequential
    // connect like the Node docs recommend for servers.
    autoSelectFamily: false,
    // TLS certificate verification is NOT modified anywhere: Atlas certs are
    // public-CA signed and verifying them is required.
    ...overrides,
  };
}

/*
 * Connects (once) and resolves with the mongoose connection.
 * - uri missing            -> throws a clear error (callers decide fallback)
 * - connection failure     -> logs a classified diagnosis, then rethrows
 */
export async function connectMongo(options = {}) {
  const uri = getUri();
  if (!uri) {
    throw new Error("MONGODB_URI is not set (copy .env.example to .env and fill it in).");
  }

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!state.promise) {
    state.promise = mongoose
      .connect(uri, connectOptions(options))
      .then((conn) => {
        // Quiet by default: connection details are infrastructure noise in
        // a customer-facing product log. Opt in with INTERIOSYNC_DEBUG=true
        // (still never prints the host or credentials).
        if (process.env.INTERIOSYNC_DEBUG === "true") {
          console.info("[InterioSync] Database connected.");
        }
        return conn;
      })
      .catch((err) => {
        state.promise = null; // allow a later retry
        logDiagnosis(err);
        throw err;
      });
  }

  return state.promise;
}

// For scripts: connect, run, disconnect.
export async function withMongo(run, options = {}) {
  const conn = await connectMongo(options);
  try {
    return await run(conn);
  } finally {
    await mongoose.disconnect().catch(() => {});
    state.promise = null;
  }
}
