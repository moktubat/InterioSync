export function fmtMoney(n) {
  if (n == null || isNaN(Number(n))) return '-';
  return '৳' + Number(n).toLocaleString('en-IN');
}

export function fmtShort(n) {
  if (n == null || isNaN(Number(n))) return '-';
  const x = Number(n);
  if (x >= 10000000) return '৳' + (x / 10000000).toFixed(2).replace(/\.00$/, '') + ' Cr';
  if (x >= 100000) return '৳' + (x / 100000).toFixed(2).replace(/\.00$/, '') + ' L';
  return fmtMoney(x);
}

export function fmtDate(d) {
  if (!d) return '-';
  const x = new Date(d);
  if (isNaN(x)) return d;
  return x.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function titleCase(s) {
  if (!s) return '';
  return String(s).replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

// Display sanitizer: older records may still contain an em dash in
// names/titles; show a middle dot instead, everywhere tidy() is used.
export function tidy(s) {
  return typeof s === 'string' ? s.replace(/\s*\u2014\s*/g, ' · ').replace(/^ · | · $/g, '') : s;
}
