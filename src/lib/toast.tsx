import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { CheckCircle2, Info, TriangleAlert, X, XCircle } from 'lucide-react';
import { cn } from './cn';

type Tone = 'success' | 'info' | 'warning' | 'danger' | 'loading';
type ToastInput = {
  title: string; message?: string; tone?: Tone;
  /** Ms; 0 = kendiliğinden kapanmaz. Varsayılan 4000, loading için 0. */
  duration?: number;
  action?: { label: string; onClick: () => void };
};
type Toast = ToastInput & { id: number; tone: Tone };

export type ToastApi = {
  (t: ToastInput): number;
  /** Var olan bildirimi günceller (ör. loading → success). */
  update: (id: number, t: Partial<ToastInput>) => void;
  dismiss: (id: number) => void;
  /** Söz (promise) bitene kadar "yükleniyor", sonra başarılı / hata. */
  promise: <T>(p: Promise<T>, m: { loading: string; success: string; error: string }) => Promise<T>;
};

const noop = Object.assign(() => 0, { update() {}, dismiss() {}, promise: <T,>(p: Promise<T>) => p }) as ToastApi;
const Ctx = createContext<ToastApi>(noop);

const icons = { success: CheckCircle2, info: Info, warning: TriangleAlert, danger: XCircle };
const colors = { success: 'text-success', info: 'text-info', warning: 'text-warning', danger: 'text-danger' };

/** Sağ altta üst üste dizilen bildirimler: ikon, başlık, açıklama, eylem ve kapat düğmesi. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  const dismiss = useCallback((id: number) => {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setItems((s) => s.filter((t) => t.id !== id));
  }, []);

  const schedule = useCallback((t: Toast) => {
    clearTimeout(timers.current.get(t.id));
    const d = t.duration ?? (t.tone === 'loading' ? 0 : 4000);
    if (d > 0) timers.current.set(t.id, setTimeout(() => dismiss(t.id), d));
  }, [dismiss]);

  const api = useMemo(() => {
    const push = (input: ToastInput) => {
      const t: Toast = { ...input, id: Date.now() + Math.random(), tone: input.tone ?? 'success' };
      setItems((s) => [...s.slice(-3), t]);
      schedule(t);
      return t.id;
    };
    const update = (id: number, patch: Partial<ToastInput>) => setItems((s) => s.map((t) => {
      if (t.id !== id) return t;
      const n: Toast = { ...t, ...patch, tone: patch.tone ?? t.tone };
      schedule(n);
      return n;
    }));
    const promise = async <T,>(p: Promise<T>, m: { loading: string; success: string; error: string }) => {
      const id = push({ title: m.loading, tone: 'loading' });
      try { const r = await p; update(id, { title: m.success, tone: 'success', duration: 3000 }); return r; }
      catch (e) { update(id, { title: m.error, tone: 'danger', duration: 5000 }); throw e; }
    };
    return Object.assign(push, { update, dismiss, promise }) as ToastApi;
  }, [schedule, dismiss]);

  return (
    <Ctx.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed right-4 bottom-4 left-4 z-[100] flex flex-col items-end gap-2 sm:left-auto" aria-live="polite">
        {items.map((t) => {
          const I = t.tone === 'loading' ? null : icons[t.tone];
          return (
            <div key={t.id} role="status" className="glass pointer-events-auto flex w-full max-w-sm animate-toast-in items-start gap-3 rounded-lg py-3 pr-2 pl-3.5">
              {I ? <I className={cn('mt-px size-4 shrink-0', colors[t.tone as keyof typeof colors])} strokeWidth={1.75} />
                : <svg className="mt-px size-4 shrink-0 animate-spin text-label-secondary" viewBox="0 0 24 24" fill="none" aria-hidden><circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity=".2" strokeWidth="2.5" /><path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" /></svg>}
              <div className="min-w-0 flex-1">
                <p className="text-subheadline font-medium">{t.title}</p>
                {t.message && <p className="mt-0.5 text-footnote text-label-secondary">{t.message}</p>}
              </div>
              {t.action && (
                <button type="button" onClick={() => { t.action!.onClick(); dismiss(t.id); }}
                  className="h-7 shrink-0 rounded-md border border-border-strong bg-bg-grouped-secondary px-2.5 text-footnote font-medium shadow-sm hover:bg-fill-tertiary">{t.action.label}</button>
              )}
              <button type="button" aria-label="Kapat" onClick={() => dismiss(t.id)} className="grid size-6 shrink-0 place-items-center rounded-md text-label-tertiary hover:bg-fill-tertiary hover:text-label">
                <X className="size-3.5" strokeWidth={1.75} />
              </button>
            </div>
          );
        })}
      </div>
    </Ctx.Provider>
  );
}

export const useToast = () => useContext(Ctx);
