// Verifies the MongoDB connection using the central utility.
// Usage: node scripts/test-mongodb.js   (reads .env via src/lib/db.js)
import mongoose from "mongoose";
import { loadEnv, getUri, maskUri, connectMongo, describeMongoError } from "../src/lib/db.js";

loadEnv();

if (!getUri()) {
  console.error("MONGODB_URI is missing from .env");
  process.exit(1);
}

try {
  console.log("Testing MongoDB Atlas connection...");
  const conn = await connectMongo();

  console.log("MongoDB connected successfully!");
  console.log("Database:", conn.name);
  console.log("Host:", conn.host);
  console.log("URI was:", maskUri(getUri()));
  process.exit(0);
} catch (error) {
  // Diagnosis already printed by the central utility.
  console.error("MongoDB connection failed:", describeMongoError(error).code);
  process.exit(1);
} finally {
  await mongoose.disconnect().catch(() => {});
}
