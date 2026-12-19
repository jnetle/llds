import type { CSSProperties } from 'react';
import { text } from '@/lib/tokens';

// The 52px floor is a mobile concern: once the rail stacks (≤1024px) every band
// prints its numeral above the fields, so a large floor is ~300px of dead scroll
// across the 11 bands. Desktop is untouched — 9vw clears 80px above 890px anyway.
const bandNumeralStyle: CSSProperties = { fontSize: 'clamp(52px, 9vw, 140px)' };

// A real <h2> in the heading serif, sentence-set — it was a third type voice (tracked uppercase serif) that matched
// nothing else on the site, and gave screen-reader users no section headings to navigate the form by.
const bandLabelTextStyle: CSSProperties = { ...text.card, margin: '22px 0 0' };

export function BandHeader({ id, numeral, label }: { id: string; numeral: string; label: string }) {
  return (
    <div className="form-band-header">
      <div className="form-band-numeral" style={bandNumeralStyle} aria-hidden="true">
        {numeral}
      </div>
      <h2 id={id} className="form-band-label serif" style={bandLabelTextStyle}>
        {label}
      </h2>
    </div>
  );
}
