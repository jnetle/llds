import type { CSSProperties, ReactNode } from 'react';
import { mutedOpacity } from '@/lib/tokens';

type EyebrowProps = {
  /** Tracking variant. `md` = `.micro` (11px / 0.22em), `sm` = `.micro-sm` (10px / 0.28em). */
  size?: 'sm' | 'md';
  /** Text opacity, floored at `mutedOpacity` so an eyebrow can't drop below AA contrast. 0 still hides it (reveal animations). */
  opacity?: number;
  as?: 'div' | 'span' | 'p';
  style?: CSSProperties;
  className?: string;
  children: ReactNode;
};

export function Eyebrow({ size = 'md', opacity = mutedOpacity, as: Tag = 'div', style, className, children }: EyebrowProps) {
  const baseClass = size === 'sm' ? 'micro-sm' : 'micro';
  const cls = className ? `${baseClass} ${className}` : baseClass;
  return (
    <Tag className={cls} style={{ opacity: opacity > 0 ? Math.max(opacity, mutedOpacity) : 0, ...style }}>
      {children}
    </Tag>
  );
}
