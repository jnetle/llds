import { getFormsWebhook } from './env';
import { buildSubmissionEmail, type SubmissionField } from './submissionEmail';

export type Submission = {
  /** Picks the sheet tab: `Inquiries` or `Piece requests`. */
  kind: 'inquiry' | 'piece';
  subject: string;
  name: string;
  /** The visitor's address; the email's Reply-To, so replying writes back to them. */
  email: string;
  /** Follows the bold name in the email's opening line. */
  sentence: string;
  fields: SubmissionField[];
};

/**
 * Hands a submission to the Apps Script web app (scripts/google-apps-script/Code.gs), which appends the sheet row and
 * sends the studio's email. True only when the script confirms both, so a caller can never show "received" for a
 * lead that was lost. Server-only: it sends the shared secret.
 */
export async function sendSubmission({ kind, subject, name, email, sentence, fields }: Submission): Promise<boolean> {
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
        kind,
        fields,
        email: { subject, replyTo: email, ...buildSubmissionEmail({ name, sentence, fields }) }
      }),
      signal: AbortSignal.timeout(10_000)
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
