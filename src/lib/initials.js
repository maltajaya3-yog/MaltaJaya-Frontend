/** Inisial (maks. 2 huruf) untuk avatar, mis. "Staf Inventory" → "SI". */
export function initials(name = '') {
  return String(name)
    .split(/\s+/)
    .filter((w) => /^[a-z0-9]/i.test(w))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
}
