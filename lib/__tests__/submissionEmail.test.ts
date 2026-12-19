import { describe, expect, it } from 'vitest';
import { buildSubmissionEmail } from '../submissionEmail';

describe('buildSubmissionEmail', () => {
  const { html, text } = buildSubmissionEmail({
    name: '<b>Eve</b>',
    sentence: 'wants to start a project.',
    preview: 'Details inside & more.',
    fields: [
      ['Full name', '<script>alert(1)</script>'],
      ['Email address', 'eve@example.com'],
      ['Phone number', ''],
      ['Anything else?', 'line one\nline two']
    ]
  });

  it('escapes every visitor value', () => {
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('<b>Eve</b>');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
  });

  it('formats labels and values like the reference', () => {
    expect(html).toContain('Full name:</div>');
    expect(html).toContain('Anything else?</div>'); // existing punctuation is not doubled
    expect(html).toContain('href="mailto:eve@example.com"');
    expect(html).toContain('line one<br>line two');
    expect(html).toContain('— The details');
    expect(html).toContain('src="cid:logo"');
    expect(html).toContain('Details inside &amp; more.');
  });

  it('has a plain-text version with every answer', () => {
    expect(text).toContain('Email address:\neve@example.com');
    expect(text).toContain('<script>alert(1)</script>'); // plain text is not HTML, so it stays verbatim
  });
});
