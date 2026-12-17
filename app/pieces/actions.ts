'use server';

import { pieceRequestSchema } from '@/lib/pieceRequestSchema';

export type RequestResult = { ok: true } | { ok: false; error: string };

export async function requestPiece(raw: unknown): Promise<RequestResult> {
  if (!pieceRequestSchema.safeParse(raw).success) {
    return { ok: false, error: 'Please review the form and try again.' };
  }

  // shortcut: requests go nowhere, so this must not report success; return `{ ok: true }` once one is stored.
  return { ok: false, error: 'We are not accepting online requests just yet, so this was not sent. Please check back soon.' };
}
