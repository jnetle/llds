import { siteUrl } from './env';
import { SITE } from './site';

/** One answered question, as both the sheet row and the email list it. */
export type SubmissionField = [label: string, value: string];

// Brand hexes written literally: email clients have no CSS vars, so lib/tokens.ts cannot resolve here.
const INK = '#0F1A2B'; // navyInk
const ACCENT = '#8A5A32'; // saddleLeather
const BORDER = '#A89F96'; // warmStone
const PAGE = '#F4F1EA'; // boneWhite

const LOGO_WIDTH = 220;
const LOGO_HEIGHT = Math.round((LOGO_WIDTH * 390) / 1692); // public/logo-long-navy.png is 1692×390

const EMAIL_RE = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/;

/** Every visitor-supplied string passes through here before it reaches the HTML. */
export const escapeHtml = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/** Questions already ending in `?` or `:` keep their own punctuation. */
const asLabel = (label: string): string => (/[?:]$/.test(label) ? label : `${label}:`);

const valueHtml = (value: string): string => {
  if (!value) return '&nbsp;';
  const safe = escapeHtml(value);
  if (EMAIL_RE.test(value)) return `<a href="mailto:${safe}" style="color:${ACCENT};text-decoration:underline;">${safe}</a>`;
  return safe.replace(/\r?\n/g, '<br>');
};

/**
 * The studio's notification for one submission: logo, "<name> <sentence>", a rule, then every question with its
 * answer in bold beneath it. Table layout and inline styles only, because that is what every mail client renders.
 */
export function buildSubmissionEmail({ name, sentence, fields }: { name: string; sentence: string; fields: SubmissionField[] }): {
  html: string;
  text: string;
} {
  const cell = 'padding:0 32px;font-size:15px;line-height:1.5;';
  const rows = fields
    .map(
      ([label, value]) =>
        `<tr><td style="${cell}padding-top:16px;">${escapeHtml(asLabel(label))}<br><strong>${valueHtml(value)}</strong></td></tr>`
    )
    .join('');

  const html = `<!doctype html><html><body style="margin:0;padding:24px 12px;background:${PAGE};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:#FFFFFF;border:1px solid ${BORDER};font-family:Arial,Helvetica,sans-serif;color:${INK};">
<tr><td align="center" style="padding:48px 32px 32px;"><img src="${siteUrl}/logo-long-navy.png" alt="${escapeHtml(SITE.name)}" width="${LOGO_WIDTH}" height="${LOGO_HEIGHT}" style="display:block;border:0;"></td></tr>
<tr><td style="${cell}padding-bottom:24px;"><strong>${escapeHtml(name)}</strong> ${escapeHtml(sentence)}</td></tr>
<tr><td style="padding:0 32px;"><div style="border-top:1px solid ${INK};font-size:0;line-height:0;">&nbsp;</div></td></tr>
<tr><td align="center" style="padding:32px 32px 4px;font-size:17px;font-weight:bold;letter-spacing:0.04em;">THE DETAILS:</td></tr>
${rows}
<tr><td style="padding-bottom:48px;">&nbsp;</td></tr>
</table></td></tr></table></body></html>`;

  const text = [`${name} ${sentence}`, '', 'THE DETAILS:', '', ...fields.map(([label, value]) => `${asLabel(label)}\n${value}\n`)].join(
    '\n'
  );

  return { html, text };
}
