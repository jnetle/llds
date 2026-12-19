'use server';

import { SEND_ERROR } from '@/lib/formErrors';
import { sendSubmission } from '@/lib/formsWebhook';
import { PIECE_REQUEST_LABELS, pieceRequestSchema } from '@/lib/pieceRequestSchema';
import { getPiece } from '@/lib/pieces';

export type RequestResult = { ok: true } | { ok: false; error: string };

export async function requestPiece(raw: unknown): Promise<RequestResult> {
  const parsed = pieceRequestSchema.safeParse(raw);
  // The slug is a lookup key from the client; the piece's name comes from our data, never from the request.
  const piece = parsed.success ? getPiece(parsed.data.pieceSlug) : undefined;
  if (!parsed.success || !piece) {
    return { ok: false, error: 'Please review the form and try again.' };
  }

  const { website, pieceSlug: _slug, ...answers } = parsed.data;
  // Honeypot filled: a bot. Pretend it worked so it learns nothing.
  if (website) return { ok: true };

  const pieceLabel = `${piece.name} by ${piece.brand}`;
  const sent = await sendSubmission({
    kind: 'piece',
    subject: `Piece request — ${piece.name} — ${answers.name}`,
    name: answers.name,
    email: answers.email,
    sentence: `would like to know about the ${pieceLabel}. Hit reply to write back to them directly.`,
    preview: 'The piece and their details are inside. Hit reply to write back directly.',
    fields: [
      ['Piece', pieceLabel],
      ...(Object.keys(PIECE_REQUEST_LABELS) as (keyof typeof PIECE_REQUEST_LABELS)[]).map((key): [string, string] => [
        PIECE_REQUEST_LABELS[key],
        answers[key]
      ])
    ]
  });

  return sent ? { ok: true } : { ok: false, error: SEND_ERROR };
}
