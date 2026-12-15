export function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(baseISO: string, days: number): string {
  const [y, m, d] = baseISO.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + days);
  const yy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function formatDA(amount: number): string {
  const rounded = Math.round(amount || 0);
  const formatted = rounded
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${formatted} DA`;
}

export function formatKm(km: number): string {
  const rounded = Math.round(km || 0);
  return `${rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} km`;
}

export function formatDateFR(isoDate?: string): string {
  if (!isoDate) return '—';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function daysBetween(startISO: string, endISO: string): number {
  if (!startISO || !endISO) return 1;
  const [sy, sm, sd] = startISO.split('-').map(Number);
  const [ey, em, ed] = endISO.split('-').map(Number);
  const s = new Date(sy, sm - 1, sd).getTime();
  const e = new Date(ey, em - 1, ed).getTime();
  const diff = Math.round((e - s) / (1000 * 60 * 60 * 24));
  return Math.max(1, diff);
}

export function diffDaysFromToday(targetISO: string): number {
  const today = todayISO();
  const [ty, tm, td] = today.split('-').map(Number);
  const [ey, em, ed] = targetISO.split('-').map(Number);
  const t = new Date(ty, tm - 1, td).getTime();
  const e = new Date(ey, em - 1, ed).getTime();
  return Math.round((e - t) / (1000 * 60 * 60 * 24));
}

export function datesOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  return startA <= endB && endA >= startB;
}

export function getWhatsAppLink(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, '');
  let normalized = digits.replace(/^\+/, '');
  if (normalized.startsWith('0')) {
    normalized = `213${normalized.slice(1)}`;
  } else if (!normalized.startsWith('213')) {
    normalized = `213${normalized}`;
  }
  return `https://wa.me/${normalized}`;
}

export function generateId(prefix = 'id'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}
