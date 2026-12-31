import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { getCollection } from "@/lib/store";
import { isRoomMember } from "@/constants/messaging";
import { recordAccess } from "@/lib/record-access";

/*
 * Read receipts: the signed-in user marks a conversation as seen.
 * Only messages from other people are marked (own messages are already in
 * their seenBy). The update is stored per message in the database, so the
 * sender's client picks the ticks up on its next poll.
 * POST { conversation: "dm:<userId>" | "room:<key>" } → { ok, seen }
 */

const plain = (items) =>
  (items || []).map((i) => (i && typeof i.toObject === "function" ? i.toObject() : i));

export async function POST(req) {
  const me = await getSession();
  if (!me) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  if (me.role === "client") {
    return NextResponse.json({ error: "Messaging is not available for client accounts" }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const conversation = typeof body.conversation === "string" ? body.conversation : "";
  const [kind, id, recordId] = conversation.split(":");
  if (!id) return NextResponse.json({ error: "conversation is required" }, { status: 400 });

  const col = await getCollection("messages");
  let candidates = [];

  if (kind === "dm") {
    // Both directions, then keep only the peer's messages I haven't seen yet.
    const [sent, inbox] = await Promise.all([
      col.find({ kind: "dm", from: String(me._id), to: String(id) }),
      col.find({ kind: "dm", from: String(id), to: String(me._id) }),
    ]);
    candidates = [...plain(sent), ...plain(inbox)];
  } else if (kind === "record") {
    const access = await recordAccess(me, id, recordId);
    if (access.error) return NextResponse.json({ error: access.error }, { status: access.status });
    candidates = plain(await col.find({ kind: "record", to: `${id}:${recordId}` }));
  } else if (kind === "room") {
    if (!isRoomMember(id, me.role)) {
      return NextResponse.json({ error: "You are not a member of this channel" }, { status: 403 });
    }
    candidates = plain(await col.find({ kind: "room", to: id }));
  } else {
    return NextResponse.json({ error: "Unknown conversation type" }, { status: 400 });
  }

  const meId = String(me._id);
  let seen = 0;
  for (const m of candidates) {
    if (String(m.from) === meId) continue; // own messages are already seen
    const viewers = (m.seenBy || []).map(String);
    if (viewers.includes(meId)) continue;
    await col.findByIdAndUpdate(m._id, { seenBy: [...viewers, meId] });
    seen += 1;
  }
  return NextResponse.json({ ok: true, seen });
}
