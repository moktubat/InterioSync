// Which icon stands for which role, stage, trade or record type.
// Names refer to components/icons.jsx.

export const ROLE_ICONS = {
  owner: 'crown', project_manager: 'clipboard-check', sales: 'megaphone', designer: 'palette', visualizer: 'cube',
  procurement: 'truck', site_supervisor: 'hard-hat', accounts: 'calculator', hr_admin: 'id-card', service: 'headset', client: 'client',
};

export const STAGE_ICONS = {
  lead: 'user-plus', proposal: 'proposal', design: 'design', boq: 'calculator', procurement: 'truck',
  construction: 'hard-hat', handover: 'key', aftersales: 'wrench', completed: 'badge-check',
};

// Shared by BOQ items, vendors, site logs and service tickets.
export const TRADE_ICONS = {
  Civil: 'brick', Electrical: 'plug', Plumbing: 'shower', Carpentry: 'hammer', 'False Ceiling': 'ceiling',
  Flooring: 'floor', Furniture: 'armchair', Kitchen: 'kitchen', Lighting: 'light', Painting: 'paint',
  Decor: 'decor', Appliances: 'fridge', Materials: 'package', Supervision: 'clipboard-check', Other: 'package',
};

export const PROJECT_TYPE_ICONS = { Residential: 'house', Commercial: 'office', Renovation: 'paint' };

export const INVOICE_ICONS = { advance: 'advance', milestone: 'milestone', procurement: 'truck', final: 'badge-check' };

export const RESOURCE_ICONS = { link: 'link', file: 'file-text', note: 'note', photo: 'image' };
