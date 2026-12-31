'use client';

import Icon from './Icon';

export function Empty({ icon = 'inbox', title = 'Nothing here yet', message, action }) {
  return (
    <div className="flex flex-col items-center text-center py-10 px-4">
      <div className="w-12 h-12 rounded-lg icon-tile flex items-center justify-center mb-3">
        <Icon name={icon} size={20} />
      </div>
      <div className="text-sm font-semibold text-ink">{title}</div>
      {message && <div className="text-sm text-muted mt-1 max-w-xs">{message}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export default Empty;
