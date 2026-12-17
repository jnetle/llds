import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import InquirePage from '@/app/inquire/page';

// A <label> forwards clicks to the first control inside it, so one wrapping a button group answers the question itself.
it('never nests a button or another label inside a label', () => {
  const html = renderToStaticMarkup(<InquirePage />);
  expect(html).toContain('role="group"');

  let depth = 0;
  for (const [tag] of html.matchAll(/<\/?label\b|<button\b/g)) {
    if (tag === '</label') depth--;
    else {
      expect(depth, `${tag} inside a <label>`).toBe(0);
      if (tag === '<label') depth++;
    }
  }
});
