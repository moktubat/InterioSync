import { redirect } from 'next/navigation';
import { getSession } from '@/lib/session';
import { getCollection } from '@/lib/store';
import { canView } from '@/constants/permissions';
import { plain } from '@/lib/notifications';
import { PrintShell, PartyBlock, AccessDenied } from '@/component/print/PrintDocument';
import Badge from '@/ui/Badge';
import { fmtMoney, fmtDate } from '@/utils/format';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Proposal — InterioSync' };

export default async function PrintProposalPage({ params }) {
  const user = await getSession();
  if (!user) redirect('/login');
  if (user.role === 'client' || !canView(user.role, 'proposals')) return <AccessDenied />;

  const { id } = await params;
  const proposal = plain([await (await getCollection('proposals')).findById(id)])[0];
  if (!proposal) return <AccessDenied />;

  const project = proposal.project
    ? plain([await (await getCollection('projects')).findById(proposal.project)])[0]
    : null;
  const client = project?.client
    ? plain([await (await getCollection('clients')).findById(project.client)])[0]
    : null;

  return (
    <PrintShell title="Proposal" subtitle={proposal.version ? `Version ${proposal.version}` : ''}>
      <h2 className="text-xl font-bold text-ink leading-snug">{proposal.title}</h2>
      <div className="mt-2"><Badge value={proposal.status} /></div>

      <div className="flex flex-wrap justify-between gap-6 my-8">
        <PartyBlock label="Prepared for" lines={[client?.name, client?.location, client?.email]} />
        <PartyBlock label="Project" lines={[project?.name, project?.location, project?.description]} />
        <PartyBlock label="Date" lines={[fmtDate(proposal.date)]} />
      </div>

      <div className="rounded-md bg-bg-inner border border-line-soft px-5 py-4 flex items-baseline justify-between">
        <span className="text-sm font-semibold text-secondary">Proposal amount</span>
        <span className="text-2xl font-bold text-ink tabular-nums">{fmtMoney(proposal.amount)}</span>
      </div>

      {proposal.notes && (
        <div className="mt-8">
          <div className="text-xs font-semibold text-muted uppercase tracking-wide">Notes</div>
          <p className="text-sm text-secondary mt-1.5 whitespace-pre-wrap">{proposal.notes}</p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-10 mt-16">
        <div>
          <div className="border-b border-line-strong h-10" />
          <div className="text-xs text-muted mt-2">Client signature &amp; date</div>
        </div>
        <div>
          <div className="border-b border-line-strong h-10" />
          <div className="text-xs text-muted mt-2">For InterioSync — signature &amp; date</div>
        </div>
      </div>
    </PrintShell>
  );
}
