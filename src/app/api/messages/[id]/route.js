import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { getCollection } from "@/lib/store";
import { MAX_MESSAGE_CHARS } from "@/constants/messaging";

/*
 * Edit and delete for everyone.
 *  PATCH  { text }  · sender only. The previous text is pushed onto `edits`
 *                     (with a timestamp), so every revision stays in the
 *                     database and `editedAt` marks the message as edited.
 *  DELETE           · sender only. The document is removed from the database
 *                     entirely: gone for every participant, not a soft delete.
 */

const plain = (items) =>
  (items || []).map((i) => (i && typeof i.toObject === "function" ? i.toObject() : i));

export async function PATCH(req, { params }) {
  const me = await getSession();
  if (!me) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  if (me.role === "client") {
    return NextResponse.json({ error: "Messaging is not available for client accounts" }, { status: 403 });
  }
  const { id } = await params;

  const body = await req.json().catch(() => ({}));
  const text = typeof body.text === "string" ? body.text.trim() : "";
  if (!text) return NextResponse.json({ error: "Message cannot be empty" }, { status: 400 });
  if (text.length > MAX_MESSAGE_CHARS) {
    return NextResponse.json({ error: `Message must be ${MAX_MESSAGE_CHARS} characters or fewer` }, { status: 400 });
  }

  const col = await getCollection("messages");
  const message = (await plain([await col.findById(id)]))[0];
  if (!message) return NextResponse.json({ error: "Message not found" }, { status: 404 });
  if (String(message.from) !== String(me._id)) {
    return NextResponse.json({ error: "Only the sender can edit this message" }, { status: 403 });
  }
  if (message.text === text) return NextResponse.json(message); // nothing to change

  const now = new Date().toISOString();
  const history = [
    ...(message.edits || []),
    { text: message.text || "", at: now }, // keep every previous version, oldest first
  ];
  await col.findByIdAndUpdate(id, { text, editedAt: now, edits: history });
  // findByIdAndUpdate returns the pre-update document in mongoose, so re-read
  // to hand back the edited message (works the same in both store modes).
  const fresh = (await plain([await col.findById(id)]))[0];
  return NextResponse.json(fresh);
}

export async function DELETE(req, { params }) {
  const me = await getSession();
  if (!me) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  if (me.role === "client") {
    return NextResponse.json({ error: "Messaging is not available for client accounts" }, { status: 403 });
  }
  const { id } = await params;

  const col = await getCollection("messages");
  const message = (await plain([await col.findById(id)]))[0];
  if (!message) return NextResponse.json({ error: "Message not found" }, { status: 404 });
  if (String(message.from) !== String(me._id)) {
    return NextResponse.json({ error: "Only the sender can remove this message" }, { status: 403 });
  }

  await col.findByIdAndDelete(id); // hard delete · removed for everyone, from the database
  return NextResponse.json({ ok: true });
}
