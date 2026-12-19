import { SITE } from './site';

/** One answered question, as both the sheet row and the email list it. */
export type SubmissionField = [label: string, value: string];

// Brand hexes written literally: email clients have no CSS vars, so lib/tokens.ts cannot resolve here.
const INK = '#1F3A32'; // heritageGreen, the site's `ink`
const ACCENT = '#8A5A32'; // saddleLeather
const RULE = '#A89F96'; // warmStone
const CARD = '#F4F1EA'; // boneWhite, the site's `bg`
const PAGE = '#E6DCC7'; // modernTan

// One face throughout: the site's sans. Apple Mail loads Inter from the <link> below; Gmail strips it and falls back.
const SANS = "Inter,'Helvetica Neue',Helvetica,Arial,sans-serif";
const FONTS_CSS = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;600&display=swap';

const LOGO_WIDTH = 220;
const LOGO_HEIGHT = Math.round((LOGO_WIDTH * 390) / 1692); // public/logo-long-navy.png is 1692×390

/** The logo travels as an inline attachment with this Content-ID, so it shows without fetching any URL. */
export const LOGO_CID = 'logo';

/** Pads the preview so mail clients don't pull the body's first words in after it. */
const PREVIEW_PAD = '&#847;&zwnj;&nbsp;'.repeat(40);

const EMAIL_RE = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/;

/** Every visitor-supplied string passes through here before it reaches the HTML. */
export const escapeHtml = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/** Questions already ending in `?` or `:` keep their own punctuation. */
const asLabel = (label: string): string => (/[?:]$/.test(label) ? label : `${label}:`);

/** The site's `.micro` eyebrow: small tracked caps. */
const eyebrow = (label: string): string =>
  `<div style="font-family:${SANS};font-size:11px;letter-spacing:0.22em;text-transform:uppercase;color:${ACCENT};">— ${label}</div>`;

const valueHtml = (value: string): string => {
  if (!value) return `<span style="color:${RULE};">—</span>`;
  const safe = escapeHtml(value);
  if (EMAIL_RE.test(value)) return `<a href="mailto:${safe}" style="color:${ACCENT};text-decoration:underline;">${safe}</a>`;
  return safe.replace(/\r?\n/g, '<br>');
};

/**
 * The studio's notification for one submission: a hidden inbox preview line, logo, "<name> <sentence>", then every
 * question with its answer in bold beneath it. Table layout and inline styles only, because that is what
 * every mail client renders.
 */
export function buildSubmissionEmail({
  name,
  sentence,
  preview,
  fields
}: {
  name: string;
  sentence: string;
  /** The line inboxes show after the subject. */
  preview: string;
  fields: SubmissionField[];
}): {
  html: string;
  text: string;
} {
  const pad = 'padding-left:40px;padding-right:40px;';
  const rule = `<tr><td style="${pad}"><div style="border-top:1px solid ${RULE};font-size:0;line-height:0;">&nbsp;</div></td></tr>`;
  const rows = fields
    .map(
      ([label, value]) =>
        `<tr><td style="${pad}padding-top:20px;">` +
        `<div style="font-family:${SANS};font-size:13px;line-height:1.5;color:${INK};">${escapeHtml(asLabel(label))}</div>` +
        `<div style="font-family:${SANS};font-size:16px;font-weight:600;line-height:1.5;color:${INK};padding-top:2px;">${valueHtml(value)}</div>` +
        `</td></tr>`
    )
    .join('');

  const html = `<!doctype html><html><head><meta charset="utf-8"><link href="${FONTS_CSS}" rel="stylesheet"></head>
<body style="margin:0;padding:32px 12px;background:${PAGE};">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:${PAGE};opacity:0;">${escapeHtml(preview)}${PREVIEW_PAD}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:${CARD};color:${INK};">
<tr><td align="center" style="padding:56px 40px 40px;"><img src="cid:${LOGO_CID}" alt="${escapeHtml(SITE.name)}" width="${LOGO_WIDTH}" height="${LOGO_HEIGHT}" style="display:block;border:0;"></td></tr>
<tr><td style="${pad}padding-bottom:12px;">${eyebrow('New inquiry')}</td></tr>
<tr><td style="${pad}padding-bottom:32px;font-family:${SANS};font-size:15px;line-height:1.5;color:${INK};"><strong>${escapeHtml(name)}</strong> ${escapeHtml(sentence)}</td></tr>
${rule}
<tr><td style="${pad}padding-top:32px;">${eyebrow('The details')}</td></tr>
${rows}
<tr><td style="padding-top:48px;">&nbsp;</td></tr>
${rule}
<tr><td align="center" style="${pad}padding-top:24px;padding-bottom:40px;">
<div style="font-family:${SANS};font-size:10px;letter-spacing:0.28em;text-transform:uppercase;color:${INK};">${escapeHtml(SITE.name)}</div>
</td></tr>
</table></td></tr></table></body></html>`;

  const text = [`${name} ${sentence}`, '', 'THE DETAILS', '', ...fields.map(([label, value]) => `${asLabel(label)}\n${value}\n`)].join(
    '\n'
  );

  return { html, text };
}
