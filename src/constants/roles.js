// The 10 studio roles + the external client role + project lifecycle stages shared across the app.
// Role colours stay inside the palette: the forest ramp for studio roles,
// the semantic set for functions that map to system meaning.

export const ROLE_LIST = [
  {
    id: "owner",
    name: "Owner",
    person: "Owner Interiosync",
    desc: "Full control of every module",
    color: "#20372D",
  },
  {
    id: "project_manager",
    name: "Project Manager",
    person: "Tasnim Rahman",
    desc: "Drives projects end to end",
    color: "#365C45",
  },
  {
    id: "sales",
    name: "Sales Executive",
    person: "Sabbir Hossain",
    desc: "Leads, clients & proposals",
    color: "#3979B7",
  },
  {
    id: "designer",
    name: "Interior Designer",
    person: "Nusrat Ema",
    desc: "Concepts, layouts & moodboards",
    color: "#4E7D5E",
  },
  {
    id: "visualizer",
    name: "3D Visualizer",
    person: "Rakib Hasan",
    desc: "2D/3D renders & walkthroughs",
    color: "#7BA586",
  },
  {
    id: "procurement",
    name: "Procurement Manager",
    person: "Samira Akter",
    desc: "BOQ, vendors & purchase orders",
    color: "#16856B",
  },
  {
    id: "site_supervisor",
    name: "Site Supervisor",
    person: "Jahidul Islam",
    desc: "Daily site logs & execution",
    color: "#87560C",
  },
  {
    id: "accounts",
    name: "Accounts Manager",
    person: "Farzana Haque",
    desc: "Invoices, payments & expenses",
    color: "#294738",
  },
  {
    id: "hr_admin",
    name: "HR & Admin",
    person: "Mehjabin Chowdhury",
    desc: "Team, records & resources",
    color: "#5C5C61",
  },
  {
    id: "service",
    name: "After-sales Coordinator",
    person: "Imran Sheikh",
    desc: "Warranty tickets & snags",
    color: "#C92C2E",
  },
  {
    id: "client",
    name: "Client",
    person: "Tanvir Ahmed",
    desc: "Read-only view of their own projects",
    color: "#5C5C61",
  },
];

export const STAGES = [
  "lead",
  "proposal",
  "design",
  "boq",
  "procurement",
  "construction",
  "handover",
  "aftersales",
  "completed",
];

export const STAGE_LABELS = {
  lead: "Lead",
  proposal: "Proposal",
  design: "2D/3D Design",
  boq: "BOQ",
  procurement: "Procurement",
  construction: "Construction",
  handover: "Handover",
  aftersales: "After-sales",
  completed: "Completed",
};

/* Stage colours as token classes · mirrors StageBadge's STAGE_TONES so the
   stage identity stays consistent anywhere these are used. */
export const STAGE_COLORS = {
  lead: "bg-info-soft text-info",
  proposal: "bg-primary-100 text-primary-800",
  design: "bg-primary-200 text-primary-800",
  boq: "bg-primary-200 text-primary-800",
  procurement: "bg-warning-soft text-warning",
  construction: "bg-warning-soft text-warning",
  handover: "bg-info-soft text-info",
  aftersales: "bg-danger-soft text-danger",
  completed: "bg-success-soft text-success",
};

export const DEMO_PASSWORD = "interio123";
