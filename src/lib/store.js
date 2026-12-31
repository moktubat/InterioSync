import mongoose from "mongoose";
import { mongoModel } from "./models";
import { buildSeed } from "../constants/seed-data";
import { connectMongo } from "./db";

// Data layer with two modes:
//  - "mongo":  MongoDB is reachable (via MONGODB_URI) -> real persistence
//  - "memory": ONLY as an explicit development convenience:
//      * dev (NODE_ENV !== "production") with MONGODB_URI unset — demo mode
//        so the app runs out of the box; or
//      * dev with ALLOW_DEMO_MODE="true" — deliberate opt-in fallback.
//  In production (npm run start / NODE_ENV=production) a MongoDB failure is
//  ALWAYS thrown — the app never silently serves in-memory data instead of
//  the real database (no silent data loss).

let mode = null;

export async function connectDB() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("MONGODB_URI is required in production.");
    }

    mode = "memory";
    return mode;
  }

  if (mode === "mongo" && mongoose.connection.readyState === 1) {
    return mode;
  }

  try {
    await connectMongo(); // central util: timeouts, single connection, diagnostics
    await ensureIndexes();
    mode = "mongo";
    return mode;
  } catch (err) {
    mode = null;

    // Production: never fall back to in-memory demo data.
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        `Database unavailable — refusing to start on in-memory demo data. (${err.message})`,
      );
    }

    // Dev: demo fallback only as an explicit opt-in.
    if (process.env.ALLOW_DEMO_MODE === "true") {
      console.warn(
        "[InterioSync] ALLOW_DEMO_MODE=true → continuing with in-memory demo data. " +
          "Changes are NOT persisted and are lost on restart.",
      );
      mode = "memory";
      return mode;
    }

    throw err;
  }
}

export function getMode() {
  return mode || "disconnected";
}

// Lookup indexes for auth flows (idempotent, best-effort — never blocks startup).
async function ensureIndexes() {
  try {
    await mongoose.connection.collection("users").createIndex({ email: 1 });
  } catch (err) {
    console.warn("[InterioSync] index creation skipped:", err.message);
  }
}

class MemoryCollection {
  constructor(items = []) {
    this.items = items.map((x) => ({ ...x }));
    this.seq = items.length + 1;
  }
  matches(item, filter = {}) {
    return Object.entries(filter).every(
      ([k, v]) => String(item[k]) === String(v),
    );
  }
  async find(filter = {}) {
    return this.items
      .filter((i) => this.matches(i, filter))
      .map((i) => ({ ...i }));
  }
  async findOne(filter = {}) {
    const found = this.items.find((i) => this.matches(i, filter));
    return found ? { ...found } : null;
  }
  async findById(id) {
    return this.findOne({ _id: id });
  }
  async create(data) {
    const item = { ...data, _id: data._id || "m" + this.seq++ };
    this.items.push(item);
    return { ...item };
  }
  async findByIdAndUpdate(id, update) {
    const idx = this.items.findIndex((i) => String(i._id) === String(id));
    if (idx === -1) return null;
    const { _id, ...rest } = update || {};
    this.items[idx] = { ...this.items[idx], ...rest };
    return { ...this.items[idx] };
  }
  async findByIdAndDelete(id) {
    const idx = this.items.findIndex((i) => String(i._id) === String(id));
    if (idx === -1) return null;
    const [old] = this.items.splice(idx, 1);
    return { ...old };
  }
}

// Demo-mode collections live on globalThis so every route bundle shares
// one in-memory dataset (Next may load this module once per route in
// dev; without this, a record created via one route is invisible to
// another — e.g. a notification written by /api/messages would not show
// up in /api/notifications).
const memoryCollections =
  globalThis.__interiosyncMemoryCollections ||
  (globalThis.__interiosyncMemoryCollections = {});

async function memoryCollection(entity) {
  if (!memoryCollections[entity]) {
    const seed = buildSeed();
    memoryCollections[entity] = new MemoryCollection(seed[entity] || []);
  }
  return memoryCollections[entity];
}

// Returns a collection-like object with find/findOne/findById/create/
// findByIdAndUpdate/findByIdAndDelete, backed by MongoDB or memory.
export async function getCollection(entity) {
  await connectDB();
  if (getMode() === "mongo") return mongoModel(entity);
  return memoryCollection(entity);
}
