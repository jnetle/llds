'use server';

import { SEND_ERROR } from '@/lib/formErrors';
import { sendSubmission } from '@/lib/formsWebhook';
import { QUESTIONS, type AnswerKey } from '@/lib/inquiryQuestions';
import { inquirySchema } from '@/lib/inquirySchema';
import { SITE } from '@/lib/site';

export type SubmitResult = { ok: true } | { ok: false; error: string };

export async function submitInquiry(raw: unknown): Promise<SubmitResult> {
  const parsed = inquirySchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: 'Please review the form and try again.' };
  }

  const { website, ...answers } = parsed.data;
  // Honeypot filled: a bot. Pretend it worked so it learns nothing.
  if (website) return { ok: true };

  // QUESTIONS' key order is the form's order, so the sheet columns and the email read like the form.
  const fields = (Object.keys(QUESTIONS) as AnswerKey[]).map((key): [string, string] => {
    const value = answers[key];
    return [QUESTIONS[key], Array.isArray(value) ? value.join(', ') : value];
  });

  const sent = await sendSubmission({
    kind: 'inquiry',
    subject: `${answers.name} submitted an inquiry for ${SITE.name}`,
    name: answers.name,
    email: answers.email,
    sentence: "wants to start a project with the studio. Here's what they shared. Hit reply to write back to them directly.",
    preview: 'Their project, timeline and budget are inside. Hit reply to write back directly.',
    fields
  });

  return sent ? { ok: true } : { ok: false, error: SEND_ERROR };
}
