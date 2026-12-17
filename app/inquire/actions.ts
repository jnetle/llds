'use server';

import { inquirySchema } from '@/lib/inquirySchema';

export type SubmitResult = { ok: true } | { ok: false; error: string };

export async function submitInquiry(raw: unknown): Promise<SubmitResult> {
  if (!inquirySchema.safeParse(raw).success) {
    return { ok: false, error: 'Please review the form and try again.' };
  }

  // shortcut: submissions go nowhere, so this must not report success; return `{ ok: true }` once one is stored.
  return { ok: false, error: 'We are not accepting online inquiries just yet, so this was not sent. Please check back soon.' };
}
