// The 10 studio roles + project lifecycle stages shared across the app.

export const ROLE_LIST = [
  { id: 'owner', name: 'Owner', person: 'Owner Interiosync', desc: 'Full control of every module', color: '#7c3aed' },
  { id: 'project_manager', name: 'Project Manager', person: 'Tasnim Rahman', desc: 'Drives projects end to end', color: '#2563eb' },
  { id: 'sales', name: 'Sales Executive', person: 'Sabbir Hossain', desc: 'Leads, clients & proposals', color: '#0891b2' },
  { id: 'designer', name: 'Interior Designer', person: 'Nusrat Ema', desc: 'Concepts, layouts & moodboards', color: '#db2777' },
  { id: 'visualizer', name: '3D Visualizer', person: 'Rakib Hasan', desc: '2D/3D renders & walkthroughs', color: '#ea580c' },
  { id: 'procurement', name: 'Procurement Manager', person: 'Samira Akter', desc: 'BOQ, vendors & purchase orders', color: '#16a34a' },
  { id: 'site_supervisor', name: 'Site Supervisor', person: 'Jahidul Islam', desc: 'Daily site logs & execution', color: '#ca8a04' },
  { id: 'accounts', name: 'Accounts Manager', person: 'Farzana Haque', desc: 'Invoices, payments & expenses', color: '#059669' },
  { id: 'hr_admin', name: 'HR & Admin', person: 'Mehjabin Chowdhury', desc: 'Team, records & resources', color: '#9333ea' },
  { id: 'service', name: 'After-sales Coordinator', person: 'Imran Sheikh', desc: 'Warranty tickets & snags', color: '#dc2626' },
];

export const STAGES = ['lead', 'proposal', 'design', 'boq', 'procurement', 'construction', 'handover', 'aftersales', 'completed'];

export const STAGE_LABELS = {
  lead: 'Lead',
  proposal: 'Proposal',
  design: '2D/3D Design',
  boq: 'BOQ',
  procurement: 'Procurement',
  construction: 'Construction',
  handover: 'Handover',
  aftersales: 'After-sales',
  completed: 'Completed',
};

export const STAGE_COLORS = {
  lead: 'bg-sky-100 text-sky-700',
  proposal: 'bg-indigo-100 text-indigo-700',
  design: 'bg-fuchsia-100 text-fuchsia-700',
  boq: 'bg-violet-100 text-violet-700',
  procurement: 'bg-teal-100 text-teal-700',
  construction: 'bg-amber-100 text-amber-700',
  handover: 'bg-cyan-100 text-cyan-700',
  aftersales: 'bg-rose-100 text-rose-700',
  completed: 'bg-emerald-100 text-emerald-700',
};

export const DEMO_PASSWORD = 'interio123';
