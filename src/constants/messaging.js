/*
 * Messaging access rules · who can message whom (role dependencies) and the
 * fixed team channels. Shared by the API routes (server-side enforcement)
 * and the Messages page (client-side directory), so both stay in sync.
 *
 * Direct-message rules are symmetric at the enforcement level: a conversation
 * is allowed when either side may initiate (see canMessage), so the junior
 * side can always reply without hitting a dead end.
 */

// Roles each role may start a direct message with. Mirrors the studio's
// working dependencies (who needs to reach whom day to day).
export const DM_ACCESS = {
  owner: 'all', // owner reaches everyone
  project_manager: 'all', // drives every project end to end
  hr_admin: 'all', // HR reaches the whole team
  sales: ['owner', 'project_manager', 'designer', 'accounts'],
  designer: ['owner', 'project_manager', 'sales', 'visualizer', 'procurement', 'site_supervisor', 'accounts'],
  visualizer: ['owner', 'project_manager', 'designer'],
  procurement: ['owner', 'project_manager', 'sales', 'designer', 'site_supervisor', 'accounts'],
  site_supervisor: ['owner', 'project_manager', 'designer', 'procurement', 'service'],
  accounts: ['owner', 'project_manager', 'sales', 'designer', 'procurement', 'hr_admin', 'service'],
  service: ['owner', 'project_manager', 'site_supervisor', 'accounts'],
};

// Fixed team channels. Membership by role · no setup, no invites.
export const TEAM_ROOMS = [
  { key: 'studio', name: 'Studio', desc: 'Everyone in the studio', icon: 'users', roles: 'all' },
  {
    key: 'design-sales',
    name: 'Design & Sales',
    desc: 'Briefs, concepts and client feedback',
    icon: 'palette',
    roles: ['owner', 'project_manager', 'sales', 'designer', 'visualizer'],
  },
  {
    key: 'delivery',
    name: 'Delivery',
    desc: 'Site execution, procurement and handover',
    icon: 'truck',
    roles: ['owner', 'project_manager', 'procurement', 'site_supervisor', 'service'],
  },
  {
    key: 'finance',
    name: 'Finance',
    desc: 'Invoices, payments and BOQ approvals',
    icon: 'wallet',
    roles: ['owner', 'project_manager', 'accounts'],
  },
];

// May roleA start a DM to roleB? True when either side may initiate.
export function canMessage(roleA, roleB) {
  if (roleA === 'client' || roleB === 'client') return false; // clients never message
  if (roleA === roleB) return false; // no self-messaging
  return allowsTo(roleA, roleB) || allowsTo(roleB, roleA);
}

function allowsTo(role, peer) {
  const rule = DM_ACCESS[role];
  if (!rule) return false;
  if (rule === 'all') return true;
  return Array.isArray(rule) && rule.includes(peer);
}

// Team rooms a role belongs to (owner is in every room).
export function roomsForRole(role) {
  if (role === 'client') return [];
  return TEAM_ROOMS.filter((room) => room.roles === 'all' || room.roles.includes(role));
}

export function isRoomMember(roomKey, role) {
  if (role === 'client') return false;
  const room = TEAM_ROOMS.find((r) => r.key === roomKey);
  if (!room) return false;
  return room.roles === 'all' || room.roles.includes(role);
}

// Conversation key format used by the API and the client:
//   dm:<peerUserId> | room:<roomKey> | record:<entity>:<recordId>
export function conversationKeyOf(message, meId) {
  if (!message) return null;
  if (message.kind === 'room') return `room:${message.to}`;
  if (message.kind === 'record') return `record:${message.to}`;
  const peer = String(message.from) === String(meId) ? message.to : message.from;
  return `dm:${peer}`;
}

// Limit per message body. Only plain text and one image · no other attachments.
export const MAX_MESSAGE_CHARS = 2000;
