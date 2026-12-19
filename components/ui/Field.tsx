import { useId, type ReactNode } from 'react';
import { color, text } from '@/lib/tokens';

export type FieldProps = {
  label: string;
  required?: boolean;
  error?: string;
  /** Caller-facing field name. Not consumed inside Field today; kept so callers can
   *  pair `name` with their own ref/error lookup without prop-name drift. */
  name?: string;
  /** Set when the answers are buttons or radios: a <label> would forward a click on the question to the first one. */
  group?: boolean;
  /** Forward the rendered wrapper to the consumer (for scroll-to-field, focus management). */
  registerRef?: (el: HTMLElement | null) => void;
  children: ReactNode;
};

// Questions are sentences, so they are set as sentences (`text.label`), not as 10px tracked-uppercase eyebrows.
export function Field({ label, required, error, group, registerRef, children }: FieldProps) {
  const Wrapper = group ? 'div' : 'label';
  const labelId = useId();
  return (
    <Wrapper
      ref={registerRef}
      {...(group && { role: 'group', 'aria-labelledby': labelId })}
      style={{ display: 'grid', gap: 14, scrollMarginTop: 'var(--scroll-offset)' }}>
      <span id={labelId} style={{ ...text.label, color: error ? color.error : color.ink, transition: 'color 0.3s' }}>
        {label}
        {required && (
          <>
            <span aria-hidden="true" style={{ marginLeft: 4 }}>
              *
            </span>
            <span className="sr-only"> (required)</span>
          </>
        )}
      </span>
      {children}
      {error && (
        <span
          style={{
            ...text.caption,
            color: color.error,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            animation: 'errorIn 0.35s cubic-bezier(.22,.61,.36,1)'
          }}>
          <span aria-hidden="true" style={{ display: 'inline-block', width: 14, height: 1, background: color.error }} />
          {error}
        </span>
      )}
    </Wrapper>
  );
}
