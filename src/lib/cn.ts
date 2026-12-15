/** Koşullu sınıf birleştirme. */
export function cn(...parts: Array<string | false | null | undefined | 0>) {
  return parts.filter(Boolean).join(' ');
}

export const tl = new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: 0 });
export const num = new Intl.NumberFormat('tr-TR');
export const compact = new Intl.NumberFormat('tr-TR', { notation: 'compact', maximumFractionDigits: 1 });
export const dateFmt = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' });
export const timeFmt = new Intl.DateTimeFormat('tr-TR', { hour: '2-digit', minute: '2-digit' });
