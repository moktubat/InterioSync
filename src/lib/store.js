import mongoose from "mongoose";
import { mongoModel } from "./models";
import { buildSeed } from "../constants/seed-data";

// Data layer with two modes:
//  - "mongo":  MongoDB is reachable (via MONGODB_URI) -> real persistence
//  - "memory": no URI / unreachable -> in-memory dummy data so the app
//              always runs out of the box ("demo mode")

let mode = null;
let connectPromise = null;

export async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    mode = "mongo";
    return mode;
  }

  if (connectPromise) {
    return connectPromise;
  }

  const uri = process.env.MONGODB_URI;

  if (!uri) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("MONGODB_URI is required in production.");
    }

    mode = "memory";
    return mode;
  }

  connectPromise = (async () => {
    try {
      await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 10000,
        dbName: process.env.MONGODB_DB || "interiosync",
      });

      await ensureIndexes();
      mode = "mongo";

      console.info("[InterioSync] Connected to MongoDB.");
      return mode;
    } catch (err) {
      mode = null;

      console.error("[InterioSync] MongoDB connection failed:", err.message);

      if (process.env.NODE_ENV === "production") {
        throw new Error("Database unavailable. Check MongoDB configuration.");
      }

      if (process.env.ALLOW_DEMO_MODE === "true") {
        mode = "memory";
        return mode;
      }

      throw err;
    } finally {
      connectPromise = null;
    }
  })();

  return connectPromise;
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

const memoryCollections = {};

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
