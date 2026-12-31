'use client';

import { useContext, useState } from 'react';
import EntityTable from '@/component/common/EntityTable';
import { UserContext } from '@/component/common/AppShell';
import Modal from '@/ui/Modal';
import Icon from '@/ui/Icon';
import { PROJECT_TYPE_ICONS } from '@/constants/icon-map';

const columns = [
  { key: 'name', label: 'Client' },
  { key: 'type', label: 'Type' },
  { key: 'phone', label: 'Phone', render: (x) => <span className="whitespace-nowrap tabular-nums">{x.phone || '—'}</span> },
  { key: 'email', label: 'Email' },
  { key: 'location', label: 'Location' },
  { key: 'status', label: 'Status', type: 'badge' },
];

// NOTE: `render` belongs to columns only — field definitions never render.
const fields = [
  { key: 'name', label: 'Client name', required: true },
  { key: 'type', label: 'Type', type: 'select', options: ['Residential', 'Commercial', 'Renovation'] },
  { key: 'phone', label: 'Phone' },
  { key: 'email', label: 'Email' },
  { key: 'location', label: 'Location' },
  { key: 'status', label: 'Status', type: 'select', options: ['lead', 'active', 'closed'] },
  { key: 'image', label: 'Client photo / logo', type: 'image', imageOptions: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `/images/av-c${n}.png`) },
  { key: 'notes', label: 'Notes', type: 'textarea' },
];

/*
 * Create-login dialog (Feature F): owner/HR only. Creates a read-only
 * client account linked to this client record — they see only their own
 * projects, designs, invoices and handover status.
 */
function CreateLoginDialog({ client, onClose }) {
  const [email, setEmail] = useState(client.email || '');
  const [password, setPassword] = useState('');
  const [useDemoPassword, setUseDemoPassword] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`/api/clients/${client._id}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, useDemoPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not create the login');
      setDone(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open
      title={`Create login for ${client.name}`}
      subtitle="A read-only client account: their own projects, designs, invoices and handover — nothing else."
      onClose={onClose}
      footer={
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn btn-secondary">
            {done ? 'Close' : 'Cancel'}
          </button>
          {!done && (
            <button type="button" onClick={submit} disabled={busy} className="btn btn-primary min-w-[110px]">
              {busy ? 'Creating…' : 'Create login'}
            </button>
          )}
        </div>
      }
    >
      {done ? (
        <div className="flex items-start gap-2.5 rounded-md bg-success-soft text-success px-3.5 py-3 text-sm">
          <Icon name="check" size={18} className="mt-0.5 shrink-0" />
          <span>
            Login created for <strong>{email}</strong>. Share the password with the client through a
            safe channel — they can change it after signing in.
          </span>
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <label className="label" htmlFor="client-login-email">Email</label>
            <input
              id="client-login-email"
              className="input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="off"
            />
          </div>
          <div>
            <label className="label" htmlFor="client-login-password">Password</label>
            <input
              id="client-login-password"
              className="input"
              type="password"
              value={password}
              disabled={useDemoPassword}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              placeholder="At least 8 characters"
            />
          </div>
          <label className="flex items-center gap-2.5 text-sm text-secondary cursor-pointer">
            <input
              type="checkbox"
              checked={useDemoPassword}
              onChange={(e) => setUseDemoPassword(e.target.checked)}
              className="h-4 w-4 accent-primary-800"
            />
            Use the demo password instead (for demos only)
          </label>
          {error && (
            <div role="alert" className="flex items-start gap-2 rounded-md bg-danger-soft text-danger px-3 py-2.5 text-sm">
              <Icon name="x" size={16} className="mt-0.5 shrink-0" />
              {error}
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

export default function ClientsPage() {
  const user = useContext(UserContext);
  const [loginFor, setLoginFor] = useState(null);
  const canCreateLogin = ['owner', 'hr_admin'].includes(user?.role);

  return (
    <>
      <EntityTable
        entity="clients"
        module="clients"
        title="Clients"
        subtitle="Everyone the studio serves — leads, active and closed clients."
        columns={columns}
        fields={fields}
        rowIcon={(c) => PROJECT_TYPE_ICONS[c.type]}
        addLabel="client"
        rowActions={canCreateLogin ? (c) => (
          <button
            onClick={() => setLoginFor(c)}
            className="icon-btn hover:text-primary-800"
            title="Create client login"
            aria-label={`Create login for ${c.name}`}
          >
            <Icon name="user-plus" size={16} />
          </button>
        ) : undefined}
      />
      {loginFor && <CreateLoginDialog client={loginFor} onClose={() => setLoginFor(null)} />}
    </>
  );
}
