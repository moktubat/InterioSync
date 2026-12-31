// One-time migration for databases created before the real-image update:
// rewrites stale "/images/*.svg" record paths to the new real image files
// (.png for avatars, .webp for project covers and the design gallery).
//
//  - Idempotent and safe to re-run: only fields that still hold a string
//    starting with "/images/" and ending in ".svg" are rewritten.
//  - Cloudinary URLs and anything else are left untouched.
//  - Covers the same collections the app reads avatars/covers from:
//    users, employees, clients, projects, designs.
//
// Usage (from the project root, with MONGODB_URI set in .env):
//   node scripts/fix-image-paths.js
import mongoose from "mongoose";
import { loadEnv, getUri, maskUri, describeMongoError } from "../src/lib/db.js";

loadEnv();

const JOBS = [
  ["users", "avatar", "png"], // signed-in accounts — feeds user card + topbar menu
  ["employees", "avatar", "png"], // team roster
  ["clients", "image", "png"], // client avatars
  ["projects", "coverImage", "webp"], // project covers
  ["designs", "image", "webp"], // 2D/3D design gallery
];

async function main() {
  const uri = getUri();
  if (!uri) {
    console.error("[InterioSync] MONGODB_URI is missing. Fix cancelled.");
    console.error("Copy .env.example to .env and set MONGODB_URI.");
    process.exit(1);
  }

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
  } catch (err) {
    console.error("[InterioSync] Could not reach MongoDB:", describeMongoError(err));
    process.exit(1);
  }

  console.log(`[InterioSync] Fixing stale .svg image paths in ${maskUri(uri)}`);
  let anyMatched = false;

  for (const [collection, field, ext] of JOBS) {
    const col = mongoose.connection.collection(collection);
    const filter = { [field]: { $regex: /^\/images\/.*\.svg$/ } };
    const update = [
      { $set: {
          [field]: {
            $cond: [
              { $and: [
                  { $eq: [{ $type: `$${field}` }, "string"] },
                  { $eq: [{ $indexOfBytes: [`$${field}`, "/images/"] }, 0] },
              ] },
              { $replaceAll: { input: `$${field}`, find: ".svg", replacement: `.${ext}` } },
              `$${field}`,
            ],
          },
      } },
    ];
    try {
      const res = await col.updateMany(filter, update);
      if (res.matchedCount > 0) anyMatched = true;
      console.log(`  ✓ ${collection}.${field} → .${ext}: ${res.matchedCount} matched, ${res.modifiedCount} updated`);
    } catch (err) {
      console.error(`  ✗ ${collection}.${field}: ${err.message}`);
      process.exitCode = 1;
    }
  }

  if (!anyMatched && process.exitCode !== 1) {
    console.log("[InterioSync] Nothing to fix — every record already points at the current files.");
  } else if (process.exitCode !== 1) {
    console.log("[InterioSync] Done. Refresh the app (Ctrl+Shift+R) — the user card and topbar menu read the avatar straight from the database.");
  }

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error("[InterioSync] Unexpected error:", err.message);
  process.exit(1);
});
