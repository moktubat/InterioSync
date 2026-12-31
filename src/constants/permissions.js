// Modules, the role -> module permission matrix, and the entity whitelist.

export const MODULES = [
  { key: 'dashboard', label: 'Dashboard', path: '/dashboard', icon: 'layout' },
  { key: 'messages', label: 'Messages', path: '/messages', icon: 'chat' },
  { key: 'calendar', label: 'Calendar', path: '/calendar', icon: 'calendar' },
  { key: 'tasks', label: 'Tasks', path: '/tasks', icon: 'tasks' },
  { key: 'projects', label: 'Projects', path: '/projects', icon: 'projects' },
  { key: 'proposals', label: 'Proposals', path: '/proposals', icon: 'proposal' },
  { key: 'designs', label: '2D / 3D Designs', path: '/designs', icon: 'design' },
  { key: 'boq', label: 'BOQ', path: '/boq', icon: 'calculator' },
  { key: 'procurement', label: 'Procurement', path: '/procurement', icon: 'truck' },
  { key: 'construction', label: 'Construction', path: '/construction', icon: 'hard-hat' },
  { key: 'handover', label: 'Handover', path: '/handover', icon: 'key' },
  { key: 'service', label: 'After-sales', path: '/service', icon: 'wrench' },
  { key: 'finance', label: 'Finance', path: '/finance', icon: 'wallet' },
  { key: 'clients', label: 'Clients', path: '/clients', icon: 'client' },
  { key: 'vendors', label: 'Vendors', path: '/vendors', icon: 'store' },
  { key: 'team', label: 'Team', path: '/team', icon: 'users' },
  { key: 'resources', label: 'Resources', path: '/resources', icon: 'folder' },
];

// 'edit' = view + create/update/delete, 'view' = read only.
// Roles missing a module cannot see it at all.
export const ROLE_ACCESS = {
  owner: { all: 'edit' },
  project_manager: {
    access: {
      projects: 'edit', proposals: 'edit', designs: 'edit', boq: 'edit',
      procurement: 'edit', construction: 'edit', handover: 'edit', service: 'edit',
      finance: 'view', clients: 'edit', vendors: 'edit', team: 'view', resources: 'edit',
    },
  },
  sales: { access: { projects: 'edit', proposals: 'edit', clients: 'edit', resources: 'view' } },
  designer: { access: { projects: 'view', proposals: 'edit', designs: 'edit', clients: 'view', resources: 'edit' } },
  visualizer: { access: { projects: 'view', designs: 'edit', resources: 'edit' } },
  procurement: { access: { projects: 'view', boq: 'edit', procurement: 'edit', vendors: 'edit', finance: 'view', resources: 'view' } },
  site_supervisor: { access: { projects: 'view', procurement: 'view', construction: 'edit', handover: 'edit', resources: 'edit' } },
  accounts: { access: { projects: 'view', boq: 'view', procurement: 'view', finance: 'edit', clients: 'view', resources: 'view' } },
  hr_admin: { access: { team: 'edit', resources: 'edit' } },
  service: { access: { projects: 'view', handover: 'view', service: 'edit', clients: 'view', resources: 'view' } },
  // External client login: read-only window into their OWN projects only.
  // Row-level scoping + field stripping is enforced server-side in the
  // generic entity routes (see lib/client-scope.js) · this matrix alone
  // only decides which modules exist for the role at all.
  client: { access: { dashboard: 'view', projects: 'view', designs: 'view', finance: 'view', handover: 'view' } },
};

export function accessOf(role, moduleKey) {
  // Tasks is a view over project work, not a separate permission domain:
  // its access mirrors Projects for staff, so the sidebar/page can never
  // widen what a role may see (hr_admin has no projects access, hence no
  // Tasks; the tasks API entity likewise belongs to 'projects'). The
  // client role is the one exception: it may view its own projects, but
  // internal tasks are staff-only, so it never gets Tasks.
  if (moduleKey === 'tasks') return role === 'client' ? 'none' : accessOf(role, 'projects');
  const r = ROLE_ACCESS[role];
  if (!r) return 'none';
  if (r.all) return r.all;
  return (r.access && r.access[moduleKey]) || 'none';
}

export function canView(role, moduleKey) {
  return accessOf(role, moduleKey) !== 'none';
}

export function canEdit(role, moduleKey) {
  return accessOf(role, moduleKey) === 'edit';
}

// API entity whitelist -> which module it belongs to.
export const ENTITIES = {
  users: { module: null, label: 'User' },
  clients: { module: 'clients', label: 'Client' },
  vendors: { module: 'vendors', label: 'Vendor' },
  projects: { module: 'projects', label: 'Project' },
  proposals: { module: 'proposals', label: 'Proposal' },
  designs: { module: 'designs', label: 'Design' },
  boqitems: { module: 'boq', label: 'BOQ Item' },
  purchaseorders: { module: 'procurement', label: 'Purchase Order' },
  sitelogs: { module: 'construction', label: 'Site Log' },
  handovers: { module: 'handover', label: 'Handover' },
  tickets: { module: 'service', label: 'Service Ticket' },
  invoices: { module: 'finance', label: 'Invoice' },
  employees: { module: 'team', label: 'Employee' },
  resources: { module: 'resources', label: 'Resource' },
  tasks: { module: 'projects', label: 'Task' },
};
