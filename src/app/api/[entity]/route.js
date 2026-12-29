import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { getCollection } from "@/lib/store";
import { ENTITIES, canView, canEdit } from "@/constants/permissions";
import { validateEntityInput } from "@/lib/validation";

const SKIP_KEYS = new Set(["q", "sort", "limit"]);

export async function GET(req, { params }) {
  const user = await getSession();
  if (!user)
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const { entity } = await params;
  const def = ENTITIES[entity];
  if (!def)
    return NextResponse.json({ error: "Unknown entity" }, { status: 404 });
  if (def.module && !canView(user.role, def.module)) {
    return NextResponse.json({ error: "No access" }, { status: 403 });
  }

  const col = await getCollection(entity);
  const url = new URL(req.url);
  const filter = {};
  url.searchParams.forEach((v, k) => {
    if (!SKIP_KEYS.has(k)) filter[k] = v;
  });

  let items = await col.find(filter);
  // Mongoose documents → plain objects first: destructuring/spreading a
  // document copies mongoose internals ($__, _doc) instead of the schema
  // fields — which would leak the users' credential hashes below.
  // Memory-mode items are already plain objects.
  items = items.map((i) =>
    i && typeof i.toObject === "function" ? i.toObject() : i,
  );
  // Users are readable for avatar/role display, but never expose credentials.
  if (entity === "users") {
    items = items.map(
      ({
        password,
        passwordResetTokenHash,
        passwordResetExpires,
        refreshTokenHash,
        refreshTokenExpires,
        ...safe
      }) => safe,
    );
  }
  const q = url.searchParams.get("q");
  if (q) {
    const s = q.toLowerCase();
    items = items.filter((i) => JSON.stringify(i).toLowerCase().includes(s));
  }
  return NextResponse.json(items);
}

export async function POST(req, { params }) {
  const user = await getSession();
  if (!user)
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const { entity } = await params;
  const def = ENTITIES[entity];
  if (!def)
    return NextResponse.json({ error: "Unknown entity" }, { status: 404 });
  if (!def.module || !canEdit(user.role, def.module)) {
    return NextResponse.json(
      { error: "Your role cannot create this record" },
      { status: 403 },
    );
  }

  const body = await req.json().catch(() => ({}));
  delete body.password; // passwords only ever change via the auth flows

  // Schema validation — type checks + required fields, unknown keys pass through
  const parsed = validateEntityInput(entity, body);
  if (parsed.error)
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  const clean = parsed.data;

  clean._id = crypto.randomUUID();
  const col = await getCollection(entity);
  const item = await col.create(clean);
  return NextResponse.json(item, { status: 201 });
}
