// Seeds MongoDB with the demo dataset — IDEMPOTENT.
//  - inserts only missing demo docs (matched by stable _id via $setOnInsert)
//  - NEVER overwrites or deletes existing records, so production edits survive
//  - safe to run any number of times
// Pass `--fresh` to wipe collections and reseed from scratch (dev only!).
//
// Usage:
//   cp .env.example .env   (set MONGODB_URI)
//   npm run seed           idempotent insert of missing demo data
//   npm run seed -- --fresh   full reseed (wipes existing records)
//
// Connection handling goes through the central utility (src/lib/db.js) so the
// seed script and the Next.js app always behave identically, with TLS
// certificate verification left enabled and clear error classification
// (e.g. TLS alert 80 -> Atlas Network Access allowlist problem).
import { loadEnv, getUri, connectMongo, describeMongoError } from "../src/lib/db.js";
import mongoose from "mongoose";
import { buildSeed } from "../src/constants/seed-data.js";
import { mongoModel } from "../src/lib/models.js";
import { provisionOwner, OWNER_EMAIL } from "../src/lib/owner.js";

loadEnv();

const uri = getUri();

if (!uri) {
  console.error("MONGODB_URI is missing. Seeding cancelled.");
  console.error("Copy .env.example to .env and set MONGODB_URI (Atlas → Connect → Drivers).");
  process.exit(1);
}

const fresh = process.argv.includes("--fresh");

try {
  await connectMongo({ serverSelectionTimeoutMS: 20000, connectTimeoutMS: 20000 });
} catch (err) {
  // Diagnosis was already printed by the central utility; exit non-zero.
  const d = describeMongoError(err);
  process.exit(d.code === "TLS_REJECTED" ? 80 : 1);
}

console.log("Seeding demo data (idempotent — existing records are kept)…");

const seed = buildSeed();
for (const [entity, docs] of Object.entries(seed)) {
  const Model = mongoModel(entity);
  if (fresh) await Model.deleteMany({});
  // One bulk round-trip per collection (was one sequential updateOne per
  // document). $setOnInsert only: existing records are never overwritten.
  const res = await Model.bulkWrite(
    docs.map((doc) => ({
      updateOne: {
        filter: { _id: doc._id },
        update: { $setOnInsert: doc },
        upsert: true,
      },
    })),
    { ordered: false },
  );
  const inserted = res.upsertedCount || 0;
  const kept = docs.length - inserted;
  console.log(
    `  ✓ ${entity}: ${inserted} inserted${kept ? `, ${kept} existing kept` : ""}${fresh ? " (fresh reseed)" : ""}`,
  );
}

// Safe backfill: demo site logs seeded before photos existed get their
// image filled in ONLY where the field is still empty. A photo the user
// uploaded themselves is never touched, and nothing else is modified.
if (!fresh) {
  const SiteLog = mongoModel("sitelogs");
  let filled = 0;
  for (const log of seed.sitelogs.filter((l) => l.image)) {
    const res = await SiteLog.updateOne(
      { _id: log._id, $or: [{ image: { $exists: false } }, { image: "" }, { image: null }] },
      { $set: { image: log.image } },
    );
    filled += res.modifiedCount || 0;
  }
  if (filled) console.log(`  ✓ sitelogs: ${filled} demo photo(s) backfilled`);
}

const owner = await provisionOwner();
if (owner.created)
  console.log(
    `  ✓ owner account created: ${OWNER_EMAIL} (initial password from OWNER_INITIAL_PASSWORD or 'interio123' — change it after first sign-in)`,
  );
else
  console.log(
    `  ✓ owner account already present: ${OWNER_EMAIL}${owner.updated ? ' (profile identity aligned to "Owner Interiosync")' : ""}`,
  );

await mongoose.disconnect();
console.log("Done.");
process.exit(0);
