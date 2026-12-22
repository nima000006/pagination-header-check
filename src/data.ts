export const HEADER = 'X-Total-Count';
export const PAGE_SIZE = 5;
const rows = Array.from({length: 23}, (_, i) => ({
  id: 'ORD-' + String(1001+i),
  customer: ['River Studio', 'Moss & Field', 'Oak Works', 'North Loop', 'Greyline'][i % 5],
  state: ['Complete', 'In transit', 'Queued'][i % 3],
}));
export type Row = typeof rows[number];
export type Mode = 'hidden' | 'exposed';
export const total = rows.length;
export function fixture(page: number) {
  return rows.slice((page-1)*PAGE_SIZE, page*PAGE_SIZE);
}
