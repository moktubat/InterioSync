// Verifies that the raw MongoDB driver (bypassing Mongoose) can connect.
// If THIS fails while test-mongodb.js succeeds, the problem is driver- or
// option-specific; if both fail the same way, it is Atlas/network config.
// Usage: node scripts/test-native.js   (reads .env via src/lib/db.js)
import mongoose from "mongoose";
import { MongoClient } from "mongodb";
import { loadEnv, getUri, maskUri, describeMongoError, connectOptions } from "../src/lib/db.js";

loadEnv();

async function test() {
  const uri = getUri();

  if (!uri) {
    console.error("MONGODB_URI is missing from .env");
    return 1;
  }

  // Mirror the central options (timeouts, autoSelectFamily off, TLS untouched).
  const opts = connectOptions({ serverSelectionTimeoutMS: 15000, connectTimeoutMS: 10000 });
  const client = new MongoClient(uri, opts);

  try {
    console.log("Testing native MongoDB driver...");
    await client.connect();
    console.log("CONNECTED SUCCESSFULLY!");
    const result = await client.db("admin").command({ ping: 1 });
    console.log("Ping result:", result);
    console.log("URI was:", maskUri(uri));
    return 0;
  } catch (error) {
    const d = describeMongoError(error);
    console.error(`Connection failed — ${d.code}: ${d.message}`);
    console.error(`HINT: ${d.hint}`);
    return 1;
  } finally {
    await client.close().catch(() => {});
    await mongoose.disconnect().catch(() => {});
  }
}

process.exit(await test());
