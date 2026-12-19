import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { getFormsWebhook } from './env';
import { buildSubmissionEmail, LOGO_CID, type SubmissionField } from './submissionEmail';

// Sent as bytes and attached inline, because a linked logo only loads where the site's URL is public (not from
// localhost or a protected preview). Traced into the function by next.config.ts outputFileTracingIncludes.
let logoBase64: string | null | undefined;
const readLogo = (): string | null => {
  if (logoBase64 === undefined) {
    try {
      logoBase64 = readFileSync(join(process.cwd(), 'public', 'logo-long-navy.png')).toString('base64');
    } catch (err) {
      // A missing logo must not lose a lead; the email still sends without it.
      console.error('[forms] logo not found; sending without it', err);
      logoBase64 = null;
    }
  }
  return logoBase64;
};

export type Submission = {
  subject: string;
  name: string;
  /** The visitor's address; the email's Reply-To, so replying writes back to them. */
  email: string;
  /** Follows the bold name in the email's opening line. */
  sentence: string;
  /** The inbox preview line after the subject. */
  preview: string;
  fields: SubmissionField[];
};

/**
 * Hands a submission to the Apps Script web app (scripts/google-apps-script/Code.gs), which appends the sheet row and
 * sends the studio's email. True only when the script confirms the row is saved, so a caller can never show "received"
 * for a lead that was lost. A failed email alone still returns true: the lead is in the sheet, and the failure is in the
 * script's Executions log. Server-only: it sends the shared secret.
 */
export async function sendSubmission({ subject, name, email, sentence, preview, fields }: Submission): Promise<boolean> {
  const config = getFormsWebhook();
  if (!config) {
    console.error('[forms] FORMS_WEBHOOK_URL / FORMS_WEBHOOK_SECRET unset; submission not stored');
    return false;
  }

  try {
    // Apps Script answers a POST with a 302 to the result; fetch follows it by default.
    const res = await fetch(config.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        secret: config.secret,
        fields,
        email: {
          subject,
          replyTo: email,
          logo: readLogo(),
          logoCid: LOGO_CID,
          ...buildSubmissionEmail({ name, sentence, preview, fields })
        }
      }),
      // Apps Script can take several seconds to cold-start; giving up early tells the visitor "not sent" for a row
      // the script goes on to save.
      signal: AbortSignal.timeout(25_000)
    });
    const body: unknown = await res.json().catch(() => null);
    if (res.ok && (body as { ok?: unknown } | null)?.ok === true) return true;
    console.error('[forms] webhook refused submission', res.status, (body as { error?: unknown } | null)?.error);
    return false;
  } catch (err) {
    console.error('[forms] webhook unreachable', err);
    return false;
  }
}
