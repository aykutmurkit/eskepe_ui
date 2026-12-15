import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { CheckCircle2, Info, TriangleAlert, XCircle } from 'lucide-react';
import { cn } from './cn';

type Tone = 'success' | 'info' | 'warning' | 'danger';
type Toast = { id: number; title: string; message?: string; tone: Tone };
type Push = (t: { title: string; message?: string; tone?: Tone }) => void;

const Ctx = createContext<Push>(() => {});
const icons = { success: CheckCircle2, info: Info, warning: TriangleAlert, danger: XCircle };
const colors = { success: 'text-success', info: 'text-info', warning: 'text-warning', danger: 'text-danger' };

/** Sağ altta beliren düz bildirim kartı. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const push = useCallback<Push>(({ title, message, tone = 'success' }) => {
    const id = Date.now() + Math.random();
    setItems((s) => [...s.slice(-2), { id, title, message, tone }]);
    setTimeout(() => setItems((s) => s.filter((t) => t.id !== id)), 3200);
  }, []);
  return (
    <Ctx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed right-4 bottom-4 left-4 z-[100] flex flex-col items-end gap-2 sm:left-auto" aria-live="polite">
        {items.map((t) => {
          const I = icons[t.tone];
          return (
            <div key={t.id} className="glass pointer-events-auto flex w-full max-w-sm animate-toast-in items-start gap-3 rounded-lg px-3.5 py-3">
              <I className={cn('mt-px size-4 shrink-0', colors[t.tone])} strokeWidth={1.75} />
              <div className="min-w-0">
                <p className="text-subheadline font-medium">{t.title}</p>
                {t.message && <p className="truncate text-footnote text-label-secondary">{t.message}</p>}
              </div>
            </div>
          );
        })}
      </div>
    </Ctx.Provider>
  );
}

export const useToast = () => useContext(Ctx);
