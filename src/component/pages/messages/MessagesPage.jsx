'use client';

import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { UserContext } from '@/component/common/AppShell';
import { ROLE_LIST } from '@/constants/roles';
import { MAX_MESSAGE_CHARS } from '@/constants/messaging';
import Icon from '@/ui/Icon';
import { Empty } from '@/ui/Empty';
import { Modal } from '@/ui/Modal';

/*
 * Studio messaging: fixed team channels + role-based direct messages.
 * Text and one image per message (image via the existing /api/uploads).
 * Near real-time: the conversation and thread list poll every 2.5 s while
 * the page is visible; the API returns the recent window so edits, deletions
 * and read receipts propagate to everyone viewing.
 * Sent/seen ticks, inline edit (full revision history kept server-side) and
 * remove-for-everyone (hard delete from the database) for your own messages.
 */

const POLL_MS = 2500;
const BURST_GAP_MS = 4 * 60 * 1000;

const fmtTime = (iso) =>
  new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

function dayLabel(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return '';
  const now = new Date();
  const startOfDay = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = (startOfDay(now) - startOfDay(d)) / 86400000;
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function previewOf(last, meId) {
  if (!last) return 'No messages yet';
  const prefix = String(last.from) === String(meId) ? 'You: ' : '';
  const body = last.image && !last.text ? 'Photo' : last.text;
  return prefix + (body || '');
}

// Two overlapping checks — the classic read-receipt mark. Lime on the dark
// forest bubble: the one place "seen" deserves attention.
function SeenTicks({ seen }) {
  return (
    <span
      className={`inline-flex items-center ${seen ? 'text-accent' : 'text-on-primary/55'}`}
      title={seen ? 'Seen' : 'Sent'}
      aria-label={seen ? 'Seen' : 'Sent'}
    >
      <Icon name="check" size={13} strokeWidth={2.2} />
      {seen && <Icon name="check" size={13} strokeWidth={2.2} className="-ml-1.5" />}
    </span>
  );
}

export default function MessagesPage() {
  const user = useContext(UserContext);
  const meId = String(user?._id || '');

  const [threads, setThreads] = useState(null);
  const [people, setPeople] = useState([]); // id → name map for room senders
  const [active, setActive] = useState(null); // selected thread object
  const [messages, setMessages] = useState(null); // null = loading
  const [draft, setDraft] = useState('');
  const [pendingImage, setPendingImage] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [sending, setSending] = useState(false);
  const [editing, setEditing] = useState(null); // { _id, text }
  const [confirmDelete, setConfirmDelete] = useState(null); // message object
  const [lightbox, setLightbox] = useState(null);
  const [actionError, setActionError] = useState('');

  const scrollRef = useRef(null);
  const nearBottomRef = useRef(true);
  const activeKeyRef = useRef(null);

  const activeKey = active?.key || null;

  /* ---------- data loading ---------- */

  const loadThreads = useCallback(async () => {
    try {
      const res = await fetch('/api/messages?threads=1');
      if (!res.ok) return;
      const data = await res.json();
      setThreads(data.threads || []);
      setPeople(data.people || []);
    } catch { /* transient network error — next poll retries */ }
  }, []);

  const loadMessages = useCallback(async (key) => {
    if (!key) return;
    try {
      const res = await fetch(`/api/messages?conversation=${encodeURIComponent(key)}`);
      if (!res.ok) return;
      const data = await res.json();
      if (activeKeyRef.current !== key) return; // switched away meanwhile
      setMessages(data.messages || []);
      // Read receipts: mark the conversation seen when new messages arrived.
      const unseen = (data.messages || []).some(
        (m) => String(m.from) !== meId && !(m.seenBy || []).map(String).includes(meId),
      );
      if (unseen && !document.hidden) {
        await fetch('/api/messages/seen', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ conversation: key }),
        });
        loadThreads();
      }
    } catch { /* transient — next poll retries */ }
  }, [meId, loadThreads]);

  useEffect(() => {
    loadThreads();
  }, [loadThreads]);

  // Near real-time: poll while visible, pause in background tabs.
  useEffect(() => {
    const t = setInterval(() => {
      if (document.hidden) return;
      loadThreads();
      if (activeKeyRef.current) loadMessages(activeKeyRef.current);
    }, POLL_MS);
    return () => clearInterval(t);
  }, [loadThreads, loadMessages]);

  // Poll immediately when coming back to the tab.
  useEffect(() => {
    function onVisible() {
      if (!document.hidden) {
        loadThreads();
        if (activeKeyRef.current) loadMessages(activeKeyRef.current);
      }
    }
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [loadThreads, loadMessages]);

  function openThread(thread) {
    setActionError('');
    setEditing(null);
    setActive(thread);
    activeKeyRef.current = thread.key;
    setMessages(null);
    nearBottomRef.current = true;
    loadMessages(thread.key);
  }

  function closeThread() {
    setActive(null);
    activeKeyRef.current = null;
    setMessages(null);
    setEditing(null);
    setActionError('');
  }

  /* ---------- scroll position ---------- */

  function onScroll() {
    const el = scrollRef.current;
    if (!el) return;
    nearBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  }

  useEffect(() => {
    const el = scrollRef.current;
    if (el && nearBottomRef.current) el.scrollTop = el.scrollHeight;
  }, [messages]);

  /* ---------- actions ---------- */

  async function uploadImage(file) {
    if (!file) return;
    setActionError('');
    setUploading(true);
    try {
      const body = new FormData();
      body.append('file', file);
      const res = await fetch('/api/uploads', { method: 'POST', body });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Image upload failed');
      setPendingImage({ url: data.url, publicId: data.publicId });
    } catch (err) {
      setActionError(err.message);
    } finally {
      setUploading(false);
    }
  }

  async function send() {
    const key = activeKeyRef.current;
    if (!key || sending) return;
    const text = draft.trim();
    const image = pendingImage?.url || '';
    if (!text && !image) return;

    const [kind, id] = key.split(':');
    const temp = {
      _id: 'tmp_' + Math.random().toString(36).slice(2),
      from: meId, kind, to: id,
      text: text || undefined, image: image || undefined,
      seenBy: [meId], edits: [], at: new Date().toISOString(), pending: true,
    };
    setMessages((prev) => (prev ? [...prev, temp] : [temp]));
    setDraft('');
    setPendingImage(null);
    setSending(true);
    nearBottomRef.current = true;

    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind, to: id, text, image }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Message could not be sent');
      const saved = data;
      setMessages((prev) => (prev || []).map((m) => (m._id === temp._id ? saved : m)));
      loadThreads();
    } catch (err) {
      // Put the text and image back so nothing the user typed is lost.
      setMessages((prev) => (prev || []).filter((m) => m._id !== temp._id));
      setDraft(text);
      if (image) setPendingImage({ url: image });
      setActionError(err.message);
    } finally {
      setSending(false);
    }
  }

  async function saveEdit() {
    if (!editing) return;
    const text = editing.text.trim();
    if (!text) return;
    try {
      const res = await fetch(`/api/messages/${editing._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Edit failed');
      setMessages((prev) => (prev || []).map((m) => (m._id === data._id ? data : m)));
      setEditing(null);
      loadThreads();
    } catch (err) {
      setActionError(err.message);
    }
  }

  async function deleteMessage() {
    const message = confirmDelete;
    if (!message) return;
    try {
      const res = await fetch(`/api/messages/${message._id}`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not remove the message');
      setMessages((prev) => (prev || []).filter((m) => m._id !== message._id));
      setConfirmDelete(null);
      loadThreads();
    } catch (err) {
      setConfirmDelete(null);
      setActionError(err.message);
    }
  }

  /* ---------- derived ---------- */

  const roleInfo = useMemo(
    () => ROLE_LIST.find((r) => r.id === active?.role),
    [active],
  );

  const roomThreads = (threads || []).filter((t) => t.kind === 'room');
  const dmThreads = (threads || []).filter((t) => t.kind === 'dm');
  const totalUnread = (threads || []).reduce((n, t) => n + (t.unread || 0), 0);

  function ThreadRow({ t }) {
    const isActive = t.key === activeKey;
    return (
      <button
        onClick={() => openThread(t)}
        aria-current={isActive ? 'true' : undefined}
        className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-md text-left transition-colors ${
          isActive ? 'bg-primary-100' : 'hover:bg-bg-hover'
        }`}
      >
        {t.kind === 'room' ? (
          <span className="w-9 h-9 rounded-lg icon-tile flex items-center justify-center shrink-0">
            <Icon name={t.icon} size={18} />
          </span>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={t.avatar || '/images/av-1.svg'} alt="" className="w-9 h-9 rounded-full shrink-0" />
        )}
        <span className="min-w-0 flex-1">
          <span className={`block text-sm truncate leading-5 ${isActive ? 'font-semibold text-primary-800' : 'font-medium text-ink'}`}>
            {t.name}
          </span>
          <span className={`block text-xs truncate leading-4 ${t.unread ? 'text-secondary font-medium' : 'text-muted'}`}>
            {previewOf(t.last, meId)}
          </span>
        </span>
        <span className="shrink-0 flex flex-col items-end gap-1">
          {t.last && <span className="text-[11px] text-muted leading-none">{fmtTime(t.last.at)}</span>}
          {t.unread > 0 && (
            <span className="min-w-5 h-5 px-1.5 rounded-full bg-accent text-on-accent text-xs font-semibold inline-flex items-center justify-center">
              {t.unread}
            </span>
          )}
        </span>
      </button>
    );
  }

  function MessageRow({ m, prev, peerAvatar, peerName }) {
    const own = String(m.from) === meId;
    const sameBurst =
      prev && String(prev.from) === String(m.from) &&
      new Date(m.at) - new Date(prev.at) < BURST_GAP_MS &&
      dayLabel(m.at) === dayLabel(prev.at);

    const seenByOthers = (m.seenBy || []).map(String).filter((id) => id !== String(m.from));
    const seen = !m.pending && seenByOthers.length > 0;

    const bubbleBase = own
      ? 'bg-primary text-on-primary rounded-lg'
      : 'bg-surface border border-line rounded-lg';
    const bubble = `${bubbleBase} px-3 py-2 max-w-full sm:max-w-[78%]`;

    return (
      <div className={`flex items-end gap-2 ${own ? 'justify-end' : 'justify-start'} ${sameBurst ? 'mt-0.5' : 'mt-3'}`}>
        {!own && (
          sameBurst
            ? <span className="w-6 shrink-0" aria-hidden="true" />
            : <img src={peerAvatar || '/images/av-1.svg'} alt="" className="w-6 h-6 rounded-full shrink-0" />
        )}

        <div className={`min-w-0 flex flex-col ${own ? 'items-end' : 'items-start'}`}>
          {!own && !sameBurst && (
            <span className="text-xs font-semibold text-secondary mb-1 ml-0.5">{peerName}</span>
          )}

          {editing?._id === m._id ? (
            <div className="w-full sm:w-96 card p-2">
              <textarea
                className="input w-full resize-none"
                rows={2}
                maxLength={MAX_MESSAGE_CHARS}
                value={editing.text}
                autoFocus
                onChange={(e) => setEditing({ ...editing, text: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); saveEdit(); }
                  if (e.key === 'Escape') setEditing(null);
                }}
              />
              <div className="flex justify-end gap-1.5 mt-1.5">
                <button className="btn btn-secondary btn-sm" onClick={() => setEditing(null)}>Cancel</button>
                <button className="btn btn-primary btn-sm" onClick={saveEdit}>Save</button>
              </div>
            </div>
          ) : (
            <div className="group relative">
              <div className={bubble}>
                {m.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={m.image}
                    alt="Shared image"
                    className={`max-h-56 w-auto max-w-full rounded-md border cursor-zoom-in ${own ? 'border-on-primary/25' : 'border-line'} ${m.text ? 'mb-1.5' : ''}`}
                    onClick={() => setLightbox(m.image)}
                  />
                )}
                {m.text && <p className="text-sm leading-5 whitespace-pre-wrap break-words">{m.text}</p>}
                <div className={`flex items-center justify-end gap-1.5 mt-0.5 ${own ? 'text-on-primary/60' : 'text-muted'}`}>
                  {m.editedAt && <span className="text-[11px]">edited</span>}
                  <span className="text-[11px] tabular-nums">{fmtTime(m.at)}</span>
                  {own && <SeenTicks seen={seen} />}
                </div>
              </div>

              {/* Own messages: edit / remove for everyone */}
              {own && !m.pending && editing?._id !== m._id && (
                <span className="absolute -top-1.5 right-0 -translate-y-full hidden group-hover:flex items-center gap-0.5 bg-surface border border-line rounded-md shadow-dropdown p-0.5">
                  <button
                    className="icon-btn w-7 h-7"
                    title="Edit message"
                    aria-label="Edit message"
                    onClick={() => setEditing({ _id: m._id, text: m.text || '' })}
                  >
                    <Icon name="pencil" size={14} />
                  </button>
                  <button
                    className="icon-btn w-7 h-7 hover:text-danger"
                    title="Remove for everyone"
                    aria-label="Remove for everyone"
                    onClick={() => setConfirmDelete(m)}
                  >
                    <Icon name="trash" size={14} />
                  </button>
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  const peerUser = active?.kind === 'dm' ? active : null;

  return (
    <div className="h-[calc(100dvh-6rem)] md:h-[calc(100dvh-7rem)]">
      <div className="card overflow-hidden flex h-full">
        {/* Thread list */}
        <div className={`${activeKey ? 'hidden md:flex' : 'flex'} flex-col w-full md:w-72 xl:w-80 shrink-0 border-r border-line bg-surface`}>
          <div className="px-4 h-14 flex items-center gap-2 border-b border-line shrink-0">
            <h2 className="text-md font-semibold text-ink">Messages</h2>
            {totalUnread > 0 && (
              <span className="min-w-5 h-5 px-1.5 rounded-full bg-accent text-on-accent text-xs font-semibold inline-flex items-center justify-center">
                {totalUnread}
              </span>
            )}
          </div>
          <div className="flex-1 overflow-y-auto px-2 py-2">
            {threads === null ? (
              <div className="p-3 space-y-2">
                {[...Array(5)].map((_, i) => <div key={i} className="h-11 rounded-md bg-bg-inner animate-pulse" />)}
              </div>
            ) : (
              <>
                <div className="text-xs font-semibold text-muted px-3 pt-2 pb-1">Team channels</div>
                <div className="space-y-0.5">
                  {roomThreads.map((t) => <ThreadRow key={t.key} t={t} />)}
                </div>
                <div className="text-xs font-semibold text-muted px-3 pt-4 pb-1">Direct messages</div>
                <div className="space-y-0.5 pb-2">
                  {dmThreads.map((t) => <ThreadRow key={t.key} t={t} />)}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Conversation */}
        <div className={`${activeKey ? 'flex' : 'hidden md:flex'} flex-1 flex-col min-w-0 bg-bg-inner`}>
          {!activeKey ? (
            <div className="flex-1 flex items-center justify-center p-4">
              <Empty
                icon="chat"
                title="Select a conversation"
                message="Pick a team channel or a colleague on the left to start messaging."
              />
            </div>
          ) : (
            <>
              {/* Conversation header */}
              <div className="h-14 shrink-0 bg-surface border-b border-line flex items-center gap-2.5 px-3 md:px-4">
                <button className="icon-btn md:hidden -ml-1" onClick={closeThread} aria-label="Back to conversations">
                  <Icon name="arrow-left" size={18} />
                </button>
                {active.kind === 'room' ? (
                  <span className="w-8 h-8 rounded-lg icon-tile flex items-center justify-center shrink-0">
                    <Icon name={active.icon} size={16} />
                  </span>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={active.avatar || '/images/av-1.svg'} alt="" className="w-8 h-8 rounded-full shrink-0" />
                )}
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-ink truncate leading-5">{active.name}</div>
                  <div className="text-xs text-muted truncate leading-4">
                    {active.kind === 'room' ? active.desc : roleInfo?.name}
                  </div>
                </div>
                {active.kind === 'room' && (
                  <span className="badge bg-primary-100 text-primary-800 ml-auto shrink-0">
                    <Icon name="users" size={14} />
                    Channel
                  </span>
                )}
              </div>

              {/* Message list */}
              <div ref={scrollRef} onScroll={onScroll} className="flex-1 overflow-y-auto px-3 md:px-5 py-4">
                {messages === null ? (
                  <div className="space-y-3">
                    {[...Array(4)].map((_, i) => (
                      <div key={i} className={`h-10 rounded-lg bg-surface/80 animate-pulse ${i % 2 ? 'ml-auto w-1/2' : 'w-1/2'}`} />
                    ))}
                  </div>
                ) : messages.length === 0 ? (
                  <Empty
                    icon="chat"
                    title="No messages yet"
                    message={active.kind === 'room' ? `Say hello in ${active.name}.` : `Send the first message to ${active.name}.`}
                  />
                ) : (
                  messages.map((m, i) => {
                    const prev = messages[i - 1];
                    const showDay = !prev || dayLabel(prev.at) !== dayLabel(m.at);
                    return (
                      <div key={m._id}>
                        {showDay && (
                          <div className="text-center my-3">
                            <span className="text-xs font-medium text-muted bg-surface border border-line rounded-full px-3 py-1">
                              {dayLabel(m.at)}
                            </span>
                          </div>
                        )}
                        <MessageRow
                          m={m}
                          prev={showDay ? null : prev}
                          peerAvatar={peerUser?.avatar}
                          peerName={active.kind === 'room'
                            ? people.find((p) => p._id === String(m.from))?.name || 'Member'
                            : active.name}
                        />
                      </div>
                    );
                  })
                )}
              </div>

              {/* Composer */}
              <div className="shrink-0 border-t border-line bg-surface px-3 md:px-4 py-3">
                {actionError && (
                  <div className="mb-2 flex items-start justify-between gap-2 rounded-md bg-danger-soft text-danger px-3 py-2 text-xs">
                    <span>{actionError}</span>
                    <button className="icon-btn w-5 h-5" onClick={() => setActionError('')} aria-label="Dismiss">
                      <Icon name="x" size={12} />
                    </button>
                  </div>
                )}
                {pendingImage && (
                  <div className="mb-2 flex items-center gap-2 p-1.5 pr-2 rounded-md border border-line bg-bg-inner w-fit">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={pendingImage.url} alt="" className="h-10 w-10 rounded object-cover border border-line" />
                    <span className="text-xs text-secondary">Image ready</span>
                    <button className="icon-btn w-6 h-6" onClick={() => setPendingImage(null)} aria-label="Remove image">
                      <Icon name="x" size={14} />
                    </button>
                  </div>
                )}
                <div className="flex items-end gap-2">
                  <label className={`icon-btn shrink-0 ${uploading ? 'opacity-55 pointer-events-none' : ''}`} title="Attach an image">
                    <Icon name="image" size={18} />
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      aria-label="Attach an image"
                      disabled={uploading}
                      onChange={(e) => { uploadImage(e.target.files?.[0]); e.target.value = ''; }}
                    />
                  </label>
                  <textarea
                    className="input flex-1 resize-none py-2 min-h-9 max-h-28"
                    rows={1}
                    placeholder={`Message ${active.name}…`}
                    aria-label={`Message ${active.name}`}
                    value={draft}
                    maxLength={MAX_MESSAGE_CHARS}
                    autoFocus
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
                    }}
                    onInput={(e) => {
                      e.target.style.height = 'auto';
                      e.target.style.height = Math.min(e.target.scrollHeight, 112) + 'px';
                    }}
                  />
                  <button
                    className="btn btn-primary shrink-0 w-9 p-0 justify-center"
                    onClick={send}
                    disabled={sending || (!draft.trim() && !pendingImage)}
                    title="Send message"
                    aria-label="Send message"
                  >
                    <Icon name="send" size={17} />
                  </button>
                </div>
                <div className="mt-1.5 text-[11px] text-muted">
                  Enter to send · Shift+Enter for a new line · text and images only
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Remove-for-everyone confirmation */}
      <Modal
        open={!!confirmDelete}
        title="Remove for everyone?"
        subtitle="The message will be deleted from the conversation and from the database. This cannot be undone."
        onClose={() => setConfirmDelete(null)}
        footer={
          <div className="flex justify-end gap-2">
            <button className="btn btn-secondary" onClick={() => setConfirmDelete(null)}>Cancel</button>
            <button className="btn btn-danger" onClick={deleteMessage}>
              Remove
            </button>
          </div>
        }
      >
        {confirmDelete && (
          <p className="text-sm text-secondary break-words">
            {confirmDelete.text ? `“${confirmDelete.text}”` : 'The attached image and caption will be removed.'}
          </p>
        )}
      </Modal>

      {/* Image lightbox */}
      <Modal open={!!lightbox} title="Image" onClose={() => setLightbox(null)} wide>
        {lightbox && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={lightbox} alt="Shared image" className="w-full rounded-md border border-line" />
        )}
      </Modal>
    </div>
  );
}
