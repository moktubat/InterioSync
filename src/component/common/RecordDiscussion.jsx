'use client';

import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { UserContext } from './AppShell';
import { MAX_MESSAGE_CHARS } from '@/constants/messaging';
import Icon from '@/ui/Icon';
import { Empty } from '@/ui/Empty';
import { Modal } from '@/ui/Modal';
import { SeenTicks, fmtTime, dayLabel } from './MessageBits';

/*
 * Record discussion (Feature G): a staff-only comment thread attached to
 * one record (design / invoice / handover), backed by the messages
 * collection with kind 'record'. Same bubbles, ticks, composer and image
 * support as Messages; polls every 5 s while visible.
 *
 * Rendered as an inline panel; the parent toggles it from a comment icon.
 */
export default function RecordDiscussion({ entity, recordId, title }) {
  const user = useContext(UserContext);
  const meId = String(user?._id || '');
  const conversation = `record:${entity}:${recordId}`;

  const [messages, setMessages] = useState(null);
  const [people, setPeople] = useState([]);
  const [draft, setDraft] = useState('');
  const [pendingImage, setPendingImage] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [sending, setSending] = useState(false);
  const [editing, setEditing] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [error, setError] = useState('');
  const scrollRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/messages?conversation=${encodeURIComponent(conversation)}`);
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || 'Discussion unavailable');
        setMessages([]);
        return;
      }
      const data = await res.json();
      setMessages(data.messages || []);
      setPeople(data.people || []);
      const unseen = (data.messages || []).some(
        (m) => String(m.from) !== meId && !(m.seenBy || []).map(String).includes(meId),
      );
      if (unseen && !document.hidden) {
        await fetch('/api/messages/seen', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ conversation }),
        });
      }
    } catch { /* transient — next poll retries */ }
  }, [conversation, meId]);

  useEffect(() => {
    load();
    const t = setInterval(() => { if (!document.hidden) load(); }, 5000);
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages]);

  async function uploadImage(file) {
    if (!file) return;
    setError('');
    setUploading(true);
    try {
      const body = new FormData();
      body.append('file', file);
      const res = await fetch('/api/uploads', { method: 'POST', body });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Image upload failed');
      setPendingImage({ url: data.url });
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  }

  async function send() {
    const text = draft.trim();
    const image = pendingImage?.url || '';
    if ((!text && !image) || sending) return;
    setSending(true);
    setError('');
    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind: 'record', to: `${entity}:${recordId}`, text, image }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Comment could not be sent');
      setDraft('');
      setPendingImage(null);
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  async function saveEdit() {
    if (!editing?.text.trim()) return;
    try {
      const res = await fetch(`/api/messages/${editing._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: editing.text.trim() }),
      });
      if (!res.ok) throw new Error('Edit failed');
      setEditing(null);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function deleteMessage() {
    if (!confirmDelete) return;
    try {
      const res = await fetch(`/api/messages/${confirmDelete._id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Could not remove the comment');
      setConfirmDelete(null);
      load();
    } catch (err) {
      setConfirmDelete(null);
      setError(err.message);
    }
  }

  const nameOf = (id) => people.find((p) => p._id === String(id))?.name || 'Member';
  const avatarOf = (id) => people.find((p) => p._id === String(id))?.avatar || '/images/av-1.png';

  return (
    <div className="border-t border-line-soft bg-bg-inner">
      <div className="px-4 pt-3 text-xs font-semibold text-secondary">
        Discussion{title ? ` — ${title}` : ''}
      </div>
      <div ref={scrollRef} className="max-h-80 overflow-y-auto px-4 py-3">
        {messages === null ? (
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className={`h-10 rounded-lg bg-surface animate-pulse ${i % 2 ? 'ml-auto w-1/2' : 'w-1/2'}`} />
            ))}
          </div>
        ) : messages.length === 0 ? (
          <Empty icon="comment" title="No comments yet" message="Start the discussion on this record." />
        ) : (
          messages.map((m, i) => {
            const own = String(m.from) === meId;
            const showDay = !messages[i - 1] || dayLabel(messages[i - 1].at) !== dayLabel(m.at);
            const seen = (m.seenBy || []).map(String).some((id) => id !== String(m.from));
            return (
              <div key={m._id}>
                {showDay && (
                  <div className="text-center my-3">
                    <span className="text-xs font-medium text-muted bg-surface border border-line rounded-full px-3 py-1">
                      {dayLabel(m.at)}
                    </span>
                  </div>
                )}
                <div className={`flex items-end gap-2 mt-2 ${own ? 'justify-end' : 'justify-start'}`}>
                  {!own && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={avatarOf(m.from)} alt="" className="w-6 h-6 rounded-full shrink-0" />
                  )}
                  <div className={`min-w-0 flex flex-col ${own ? 'items-end' : 'items-start'}`}>
                    {!own && <span className="text-xs font-semibold text-secondary mb-1 ml-0.5">{nameOf(m.from)}</span>}
                    {editing?._id === m._id ? (
                      <div className="w-72 card p-2">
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
                        <div className={`${own ? 'bg-primary text-on-primary' : 'bg-surface border border-line'} rounded-lg px-3 py-2 max-w-full`}>
                          {m.image && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={m.image}
                              alt="Shared image"
                              className={`max-h-48 w-auto max-w-full rounded-md border ${own ? 'border-on-primary/25' : 'border-line'} ${m.text ? 'mb-1.5' : ''}`}
                            />
                          )}
                          {m.text && <p className="text-sm leading-5 whitespace-pre-wrap break-words">{m.text}</p>}
                          <div className={`flex items-center justify-end gap-1.5 mt-0.5 ${own ? 'text-on-primary/60' : 'text-muted'}`}>
                            {m.editedAt && <span className="text-[11px]">edited</span>}
                            <span className="text-[11px] tabular-nums">{fmtTime(m.at)}</span>
                            {own && <SeenTicks seen={seen} />}
                          </div>
                        </div>
                        {own && (
                          <span className="absolute -top-1.5 right-0 -translate-y-full hidden group-hover:flex items-center gap-0.5 bg-surface border border-line rounded-md shadow-dropdown p-0.5">
                            <button className="icon-btn w-7 h-7" title="Edit comment" aria-label="Edit comment" onClick={() => setEditing({ _id: m._id, text: m.text || '' })}>
                              <Icon name="pencil" size={14} />
                            </button>
                            <button className="icon-btn w-7 h-7 hover:text-danger" title="Remove for everyone" aria-label="Remove for everyone" onClick={() => setConfirmDelete(m)}>
                              <Icon name="trash" size={14} />
                            </button>
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="border-t border-line bg-surface px-3 py-2.5">
        {error && (
          <div className="mb-2 flex items-start justify-between gap-2 rounded-md bg-danger-soft text-danger px-3 py-2 text-xs">
            <span>{error}</span>
            <button className="icon-btn w-5 h-5" onClick={() => setError('')} aria-label="Dismiss">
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
            placeholder="Add a comment…"
            aria-label="Add a comment"
            value={draft}
            maxLength={MAX_MESSAGE_CHARS}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
            }}
          />
          <button
            className="btn btn-primary shrink-0 w-9 p-0 justify-center"
            onClick={send}
            disabled={sending || (!draft.trim() && !pendingImage)}
            title="Send comment"
            aria-label="Send comment"
          >
            <Icon name="send" size={17} />
          </button>
        </div>
      </div>

      <Modal
        open={!!confirmDelete}
        title="Remove for everyone?"
        subtitle="The comment will be deleted from the discussion and from the database. This cannot be undone."
        onClose={() => setConfirmDelete(null)}
        footer={
          <div className="flex justify-end gap-2">
            <button className="btn btn-secondary" onClick={() => setConfirmDelete(null)}>Cancel</button>
            <button className="btn btn-danger" onClick={deleteMessage}>Remove</button>
          </div>
        }
      >
        {confirmDelete && (
          <p className="text-sm text-secondary break-words">
            {confirmDelete.text ? `“${confirmDelete.text}”` : 'The attached image and caption will be removed.'}
          </p>
        )}
      </Modal>
    </div>
  );
}
