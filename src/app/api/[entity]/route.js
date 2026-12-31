import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { getCollection } from "@/lib/store";
import { ENTITIES, canView, canEdit } from "@/constants/permissions";
import { validateEntityInput } from "@/lib/validation";
import { notifyUsers, notifyProjectManager, resolveAssignee, allUsers, plain } from "@/lib/notifications";
import { isClient, CLIENT_ENTITIES, clientProjectIds, scopeClientItems } from "@/lib/client-scope";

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
  // Client role (Feature F): only their scoped entities exist at all.
  if (isClient(user) && !CLIENT_ENTITIES.has(entity)) {
    return NextResponse.json({ error: "No access" }, { status: 403 });
  }

  const col = await getCollection(entity);
  const url = new URL(req.url);
  const filter = {};
  url.searchParams.forEach((v, k) => {
    if (!SKIP_KEYS.has(k)) filter[k] = v;
  });

  let items;
  if (isClient(user)) {
    // Scope first, then let query params narrow within the scope — a
    // client-supplied ?project=… can never widen what they may see.
    const projectIds = await clientProjectIds(user);
    items = scopeClientItems(entity, plain(await col.find({})), user, projectIds);
    items = items.filter((i) =>
      Object.entries(filter).every(([k, v]) => String(i[k]) === String(v)),
    );
  } else {
    items = plain(await col.find(filter));
  }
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

  // Tasks (Feature B): assignee must be an existing staff user; the
  // creator/timestamp are stamped server-side, never trusted from input.
  if (entity === "tasks") {
    clean.createdBy = String(user._id);
    clean.createdAt = new Date().toISOString();
    clean.status = clean.status || "pending";
    clean.priority = clean.priority || "medium";
    if (clean.assignee) {
      const users = await allUsers();
      const assignee = users.find((u) => String(u._id) === String(clean.assignee));
      if (!assignee || assignee.role === "client") {
        return NextResponse.json(
          { error: "Assignee must be a staff member" },
          { status: 400 },
        );
      }
    }
  }

  clean._id = crypto.randomUUID();
  const col = await getCollection(entity);
  const item = plain([await col.create(clean)])[0];

  // --- Notification events (Feature A master table) ---
  try {
    if (entity === "tasks" && item.assignee) {
      await notifyUsers([item.assignee], {
        type: "task",
        title: "New task assigned to you",
        body: item.title || "",
        link: item.projectId ? `/projects/${item.projectId}` : "/dashboard",
        exceptId: user._id,
      });
    } else if (entity === "tickets" && item.assignee) {
      const assignee = resolveAssignee(await allUsers(), item.assignee);
      if (assignee) {
        await notifyUsers([assignee._id], {
          type: "ticket",
          title: "Service ticket assigned to you",
          body: item.title || "",
          link: "/service",
          exceptId: user._id,
        });
      }
    } else if (entity === "sitelogs" && item.project) {
      const projects = await getCollection("projects");
      const project = plain([await projects.findById(item.project)])[0];
      await notifyProjectManager(
        project,
        {
          type: "sitelog",
          title: "New site log posted",
          body: item.summary || "",
          link: "/construction",
        },
        user._id,
      );
    } else if (entity === "designs" && item.status === "review" && item.project) {
      const projects = await getCollection("projects");
      const project = plain([await projects.findById(item.project)])[0];
      await notifyProjectManager(
        project,
        {
          type: "design",
          title: "Design ready for review",
          body: item.title || "",
          link: "/designs",
        },
        user._id,
      );
    }
  } catch (err) {
    console.error("[entity] notification failed:", err.message);
  }

  return NextResponse.json(item, { status: 201 });
}
