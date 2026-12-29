// Provisions the main owner account — idempotent, safe to run repeatedly.
//  - creates owner@interiosync.app ("Owner Interiosync") if missing
//    (password: OWNER_INITIAL_PASSWORD env, default 'interio123', bcrypt-hashed)
//  - if it exists, only aligns display name + role; never touches the password
//
// Usage: npm run owner
import nextEnv from '@next/env';

const { loadEnvConfig } = nextEnv;
loadEnvConfig(process.cwd());

import mongoose from 'mongoose';
import { provisionOwner, OWNER_EMAIL, OWNER_NAME } from '../src/lib/owner.js';

const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/interiosync';
console.log(`Connecting to ${uri} …`);
await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000, dbName: process.env.MONGODB_DB || 'interiosync' });

const result = await provisionOwner();
if (result.created) {
  console.log(`✓ Owner account created: ${OWNER_EMAIL} (${OWNER_NAME})`);
  console.log('  Initial password: OWNER_INITIAL_PASSWORD env var, or "interio123" — change it after first sign-in.');
} else if (result.updated) {
  console.log(`✓ Owner account exists — profile identity aligned: ${OWNER_EMAIL} (${OWNER_NAME}). Password untouched.`);
} else {
  console.log(`✓ Owner account already up to date: ${OWNER_EMAIL} (${OWNER_NAME})`);
}

await mongoose.disconnect();
process.exit(0);
