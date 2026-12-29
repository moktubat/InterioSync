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
import mongoose from 'mongoose';
import { buildSeed } from '../src/constants/seed-data.js';
import { mongoModel } from '../src/lib/models.js';
import { provisionOwner, OWNER_EMAIL } from '../src/lib/owner.js';

const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/interiosync';
const fresh = process.argv.includes('--fresh');

console.log(`Connecting to ${uri} …`);
try {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000, dbName: process.env.MONGODB_DB || 'interiosync' });
} catch (err) {
  console.error('Could not connect to MongoDB:', err.message);
  process.exit(1);
}

const seed = buildSeed();
for (const [entity, docs] of Object.entries(seed)) {
  const Model = mongoModel(entity);
  if (fresh) await Model.deleteMany({});
  let inserted = 0;
  let kept = 0;
  for (const doc of docs) {
    const res = await Model.updateOne({ _id: doc._id }, { $setOnInsert: doc }, { upsert: true });
    if (res.upsertedCount || res.upsertedId) inserted += 1;
    else kept += 1;
  }
  console.log(`  ✓ ${entity}: ${inserted} inserted${kept ? `, ${kept} existing kept` : ''}${fresh ? ' (fresh reseed)' : ''}`);
}

const owner = await provisionOwner();
if (owner.created) console.log(`  ✓ owner account created: ${OWNER_EMAIL} (initial password from OWNER_INITIAL_PASSWORD or 'interio123' — change it after first sign-in)`);
else console.log(`  ✓ owner account already present: ${OWNER_EMAIL}${owner.updated ? ' (profile identity aligned to "Owner Interiosync")' : ''}`);

await mongoose.disconnect();
console.log('Done.');
process.exit(0);
