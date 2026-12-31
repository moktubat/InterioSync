import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { getSession } from "@/lib/session";
import { getCollection } from "@/lib/store";
import {
  canMessage,
  roomsForRole,
  isRoomMember,
  TEAM_ROOMS,
  conversationKeyOf,
  MAX_MESSAGE_CHARS,
} from "@/constants/messaging";
import { checkRateLimit } from "@/lib/rate-limit";
import { recordAccess, recordLink } from "@/lib/record-access";
import { notifyUsers } from "@/lib/notifications";

/*
 * Studio messaging · direct messages (role-based access, see
 * constants/messaging.js) and fixed team channels. Text and one image only.
 * Dedicated routes: NOT reachable through the generic entity API.
 *
 * GET  ?threads=1                 → thread list (directory + last message + unread)
 * GET  ?conversation=dm:<userId>  → messages of a direct conversation (oldest→newest)
 * GET  ?conversation=room:<key>   → messages of a team channel
 * GET  ?conversation=record:<entity>:<id> → staff-only record discussion
 * POST { kind, to, text, image }  → send (kind: dm | room | record)
 *
 * Edits, deletes and read receipts live in ./[id]/route.js and ./seen/route.js.
 * Real-time is near-real-time: the client polls; the full recent window is
 * returned so edits and deletions propagate to everyone viewing.
 */

const HISTORY_LIMIT = 300;

// Mongoose documents → plain objects (a spread copies mongoose internals).
const plain = (items) =>
  (items || []).map((i) => (i && typeof i.toObject === "function" ? i.toObject() : i));

const byAt = (a, b) =>
  String(a.at || "").localeCompare(String(b.at || "")) ||
  String(a._id).localeCompare(String(b._id));

function publicUser(u) {
  if (!u) return null;
  return { _id: String(u._id), name: u.name, role: u.role, avatar: u.avatar || "" };
}

async function dmMessages(col, meId, peerId) {
  const [sent, inbox] = await Promise.all([
    col.find({ kind: "dm", from: String(meId), to: String(peerId) }),
    col.find({ kind: "dm", from: String(peerId), to: String(meId) }),
  ]);
  return [...plain(sent), ...plain(inbox)];
}

function hasSeen(message, meId) {
  return (message.seenBy || []).map(String).includes(String(meId));
}

export async function GET(req) {
  const me = await getSession();
  if (!me) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  if (me.role === "client") {
    return NextResponse.json({ error: "Messaging is not available for client accounts" }, { status: 403 });
  }

  const col = await getCollection("messages");
  const url = new URL(req.url);
  const conversation = url.searchParams.get("conversation");

  // Thread list: every conversation this role is allowed to have, with the
  // last message and unread count · the full left pane in one response.
  if (url.searchParams.get("threads")) {
    const users = plain(await (await getCollection("users")).find({}));
    const directory = users
      .filter((u) => String(u._id) !== String(me._id) && canMessage(me.role, u.role))
      .map(publicUser);
    const userById = new Map(users.map((u) => [String(u._id), u]));

    const myRooms = roomsForRole(me.role);
    // All thread lookups in parallel (was 2 + one-per-room sequential
    // round-trips on every 2.5 s poll).
    const [sent, received, ...roomBatches] = await Promise.all([
      col.find({ from: String(me._id) }),
      col.find({ to: String(me._id) }),
      ...myRooms.map((room) => col.find({ kind: "room", to: room.key })),
    ]);
    const mine = [...plain(sent), ...plain(received)];
    const roomMsgs = roomBatches.flatMap((batch) => plain(batch));

    const byKey = new Map();
    const acc = (key, msg) => {
      const slot = byKey.get(key) || { last: null, unread: 0 };
      if (!slot.last || byAt(msg, slot.last) > 0) slot.last = msg;
      if (String(msg.from) !== String(me._id) && !hasSeen(msg, me._id)) slot.unread += 1;
      byKey.set(key, slot);
    };
    mine.filter((m) => m.kind === "dm").forEach((m) => acc(conversationKeyOf(m, me._id), m));
    roomMsgs.forEach((m) => acc(`room:${m.to}`, m));

    const threads = [
      ...myRooms.map((room) => {
        const slot = byKey.get(`room:${room.key}`);
        return {
          key: `room:${room.key}`, kind: "room", id: room.key,
          name: room.name, desc: room.desc, icon: room.icon,
          last: slot ? { text: slot.last.text || "", image: slot.last.image || "", at: slot.last.at, from: slot.last.from } : null,
          unread: slot ? slot.unread : 0,
        };
      }),
      ...directory.map((u) => {
        const slot = byKey.get(`dm:${u._id}`);
        return {
          key: `dm:${u._id}`, kind: "dm", id: u._id,
          name: userById.get(u._id)?.name || u.name, role: u.role, avatar: u.avatar,
          last: slot ? { text: slot.last.text || "", image: slot.last.image || "", at: slot.last.at, from: slot.last.from } : null,
          unread: slot ? slot.unread : 0,
        };
      }),
    ];
    return NextResponse.json({
      threads,
      // id → name for every studio account, so team-channel messages can be
      // attributed even when the sender isn't in this role's DM directory.
      people: users.filter((u) => u.role !== 'client').map((u) => ({ _id: String(u._id), name: u.name, avatar: u.avatar || '' })),
    });
  }

  if (!conversation) {
    return NextResponse.json({ error: "Provide threads=1 or conversation=" }, { status: 400 });
  }

  const [kind, id, recordId] = conversation.split(":");
  if (kind === "record") {
    const access = await recordAccess(me, id, recordId);
    if (access.error) return NextResponse.json({ error: access.error }, { status: access.status });
    const messages = plain(await col.find({ kind: "record", to: `${id}:${recordId}` }))
      .sort(byAt)
      .slice(-HISTORY_LIMIT);
    const usersCol = await getCollection("users");
    const people = plain(await usersCol.find({}))
      .filter((u) => u.role !== "client")
      .map(publicUser);
    return NextResponse.json({ messages, record: { entity: id, id: recordId }, people });
  }
  if (kind === "dm") {
    const usersCol = await getCollection("users");
    const peer = await usersCol.findById(id);
    if (!peer) return NextResponse.json({ error: "User not found" }, { status: 404 });
    if (!canMessage(me.role, peer.role)) {
      return NextResponse.json({ error: "Messaging this role is not available for your role" }, { status: 403 });
    }
    const messages = (await dmMessages(col, me._id, id)).sort(byAt).slice(-HISTORY_LIMIT);
    return NextResponse.json({ messages, peer: publicUser(peer) });
  }

  if (kind === "room") {
    if (!isRoomMember(id, me.role)) {
      return NextResponse.json({ error: "You are not a member of this channel" }, { status: 403 });
    }
    const room = TEAM_ROOMS.find((r) => r.key === id);
    const messages = plain(await col.find({ kind: "room", to: id })).sort(byAt).slice(-HISTORY_LIMIT);
    return NextResponse.json({ messages, room: room ? { key: room.key, name: room.name, desc: room.desc, icon: room.icon } : null });
  }

  return NextResponse.json({ error: "Unknown conversation type" }, { status: 400 });
}

export async function POST(req) {
  const me = await getSession();
  if (!me) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  if (me.role === "client") {
    return NextResponse.json({ error: "Messaging is not available for client accounts" }, { status: 403 });
  }

  const limit = checkRateLimit(`msg:${me._id}`, { limit: 30, windowMs: 60 * 1000 });
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Sending too fast · try again in ${limit.retryAfterSec}s.` },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } },
    );
  }

  const body = await req.json().catch(() => ({}));
  const kind = ["dm", "room", "record"].includes(body.kind) ? body.kind : null;
  const to = typeof body.to === "string" ? body.to.trim() : "";
  if (!kind || !to) {
    return NextResponse.json({ error: "kind (dm|room|record) and to are required" }, { status: 400 });
  }

  // Only plain text and one image URL. Nothing else is accepted or stored.
  let text = typeof body.text === "string" ? body.text.trim() : "";
  if (text.length > MAX_MESSAGE_CHARS) {
    return NextResponse.json({ error: `Message must be ${MAX_MESSAGE_CHARS} characters or fewer` }, { status: 400 });
  }
  let image = typeof body.image === "string" ? body.image.trim() : "";
  if (image && !/^(https?:\/\/|\/)/.test(image)) {
    return NextResponse.json({ error: "Image must be a URL" }, { status: 400 });
  }
  if (image.length > 2048) {
    return NextResponse.json({ error: "Image URL is too long" }, { status: 400 });
  }
  if (!text && !image) {
    return NextResponse.json({ error: "Write a message or attach an image" }, { status: 400 });
  }

  let recordInfo = null;
  if (kind === "dm") {
    const usersCol = await getCollection("users");
    const peer = await usersCol.findById(to);
    if (!peer) return NextResponse.json({ error: "User not found" }, { status: 404 });
    if (!canMessage(me.role, peer.role)) {
      return NextResponse.json({ error: "Messaging this role is not available for your role" }, { status: 403 });
    }
  } else if (kind === "record") {
    const [entity, recordId] = to.split(":");
    const access = await recordAccess(me, entity, recordId);
    if (access.error) return NextResponse.json({ error: access.error }, { status: access.status });
    recordInfo = { entity, record: access.record };
  } else if (!isRoomMember(to, me.role)) {
    return NextResponse.json({ error: "You are not a member of this channel" }, { status: 403 });
  }

  const now = new Date().toISOString();
  const doc = {
    _id: "msg_" + crypto.randomBytes(10).toString("hex"),
    from: String(me._id),
    kind,
    to,
    seenBy: [String(me._id)], // the sender has obviously read their own message
    edits: [],
    at: now,
  };
  if (text) doc.text = text;
  if (image) doc.image = image;

  const col = await getCollection("messages");
  const created = await col.create(doc);

  // Notification events (Feature A): DM → the peer; room → every other
  // member; record thread → every other participant who has posted.
  try {
    const preview = text || "Sent a photo";
    if (kind === "dm") {
      await notifyUsers([to], {
        type: "message",
        title: `Message from ${me.name}`,
        body: preview,
        link: "/messages",
        exceptId: me._id,
      });
    } else if (kind === "room") {
      const usersCol = await getCollection("users");
      const members = plain(await usersCol.find({})).filter(
        (u) => u.role !== "client" && isRoomMember(to, u.role),
      );
      await notifyUsers(members.map((u) => u._id), {
        type: "message",
        title: `Message from ${me.name}`,
        body: preview,
        link: "/messages",
        exceptId: me._id,
      });
    } else if (kind === "record" && recordInfo) {
      const thread = plain(await col.find({ kind: "record", to }));
      const participants = [...new Set(thread.map((m) => String(m.from)))];
      await notifyUsers(participants, {
        type: "message",
        title: `${me.name} commented on a record`,
        body: preview,
        link: recordLink(recordInfo.entity, recordInfo.record),
        exceptId: me._id,
      });
    }
  } catch (err) {
    console.error("[messages] notification failed:", err.message);
  }

  return NextResponse.json(plain([created])[0], { status: 201 });
}
