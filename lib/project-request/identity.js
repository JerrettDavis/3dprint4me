import { randomBytes } from 'node:crypto';
import { BRAND } from '../../public/assets/js/brand.js';
export function newProjectRequestId() {
  const date=new Date().toISOString().slice(0,10).replaceAll('-','');
  return `${BRAND.idPrefix}-${date}-${randomBytes(10).toString('hex').toUpperCase()}`;
}
