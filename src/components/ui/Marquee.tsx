import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

/**
 * Tek satırlık yazı. Sığmazsa sonu solarak kesilir; üstüne gelince yazı
 * baştan sona yavaşça kayar, sonra geri döner. Sığıyorsa hiçbir şey yapmaz.
 *
 * `trigger="parent"`: kaydırmayı en yakın `.esk-mq-host` sınıflı ebeveynin
 * üzerine gelmek başlatır (ör. bir giriş kutusunun üstüne yerleşen yazı).
 */
export function Marquee({ children, className, speed = 45, trigger = 'self', title }: {
  children: ReactNode;
  className?: string;
  /** Kayma hızı, piksel/saniye. */
  speed?: number;
  trigger?: 'self' | 'parent';
  /** Tarayıcı ipucu; verilmezse yazı taşarken metnin kendisi kullanılır. */
  title?: string;
}) {
  const box = useRef<HTMLSpanElement>(null);
  const inner = useRef<HTMLSpanElement>(null);
  const [dx, setDx] = useState(0);

  useLayoutEffect(() => {
    const b = box.current, i = inner.current;
    if (!b || !i) return;
    const measure = () => setDx(Math.max(0, Math.ceil(i.scrollWidth - b.clientWidth)));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(b); ro.observe(i);
    return () => ro.disconnect();
  }, [children]);

  const over = dx > 1;
  // Gidiş süresi mesafeye göre; uçlarda kısa bekleme anahtar karelerde.
  const style = over ? ({ '--mq-dx': `-${dx}px`, '--mq-dur': `${Math.max(1.6, dx / speed) / 0.7}s` } as CSSProperties) : undefined;

  return (
    <span ref={box} style={style}
      title={over ? (title ?? (typeof children === 'string' ? children : undefined)) : undefined}
      className={cn('esk-mq block min-w-0 overflow-hidden whitespace-nowrap', over && 'is-over', trigger === 'self' && 'is-self', className)}>
      <span ref={inner} className="esk-mq-in inline-block">{children}</span>
    </span>
  );
}
