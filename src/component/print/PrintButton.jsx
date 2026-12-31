'use client';

import Icon from '@/ui/Icon';

// Hidden when printing (see @media print in globals.css).
export default function PrintButton() {
  return (
    <button onClick={() => window.print()} className="btn btn-primary print-hide">
      <Icon name="printer" size={16} />
      Print / Save PDF
    </button>
  );
}
