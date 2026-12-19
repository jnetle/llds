import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { inquirySchema, type InquiryInput } from '../inquirySchema';
import { pieceRequestSchema } from '../pieceRequestSchema';
import { submitInquiry } from '@/app/inquire/actions';
import { requestPiece } from '@/app/pieces/actions';

// A dependency tripwire: the form actions are the only code that runs zod at request time, so a bump that breaks it
// would otherwise surface only on a real submission. The webhook is stubbed; no test reaches Google.

// No pieces are authored yet, so the action's lookup gets one fixture.
const PIECE = { slug: 'test-sconce', name: 'Test Sconce', brand: 'Test Maker' };
vi.mock('../pieces', () => ({ getPiece: (slug: string) => (slug === PIECE.slug ? PIECE : undefined) }));

const VALID: InquiryInput = {
  name: "D'Angelo Jones",
  email: 'jane@example.com',
  phone: '555-0100',
  address: '1 Main St, Aiken, SC',
  projectType: ['Renovation'],
  projectTypeOther: '',
  areas: ['Kitchen', 'Bathrooms'],
  size: '3,200 sq ft',
  description: 'A full kitchen and two bathrooms, refreshed for a growing family.',
  builder: 'Yes',
  builderName: 'Example Builders',
  plans: 'In progress',
  beginTime: '1–3 months',
  completion: '6–12 months',
  deadlines: 'none',
  builtBefore: 'Yes',
  builtBeforeNote: '',
  workedDesigner: 'No',
  workedDesignerNote: '',
  investment: '$250,000 – $500,000',
  designBudgetAllocated: 'Yes',
  designInvestment: '$20,000 – $40,000',
  builderApproach: 'Design-build',
  designSupport: 'Full service',
  decisionMaker: 'Myself',
  decisionComfort: 'Very comfortable',
  openToRecs: 'Yes',
  involvement: 'Collaborative with guidance',
  changesApproach: '',
  style: 'Warm, layered traditional.',
  priorities: ['Functionality', 'Aesthetic / design'],
  structuredComm: 'Yes',
  anythingElse: 'nothing else',
  howHeard: 'Instagram',
  website: ''
};

describe('inquirySchema', () => {
  it('accepts a complete submission', () => {
    const result = inquirySchema.safeParse(VALID);
    expect(result.success).toBe(true);
  });

  it('rejects a malformed email and an empty required field', () => {
    const result = inquirySchema.safeParse({ ...VALID, email: 'not-an-email', name: '  ' });
    expect(result.success).toBe(false);
    const paths = result.error!.issues.map(issue => issue.path[0]);
    expect(paths).toContain('email');
    expect(paths).toContain('name');
  });

  it('caps priorities at three', () => {
    const result = inquirySchema.safeParse({
      ...VALID,
      priorities: ['Functionality', 'Aesthetic / design', 'Budget', 'Timeline']
    });
    expect(result.success).toBe(false);
  });
});

describe('pieceRequestSchema', () => {
  it('accepts a minimal request and rejects a bad email', () => {
    const base = {
      pieceSlug: 'x',
      name: 'Jane',
      email: 'jane@example.com',
      phone: '',
      quantity: '',
      deliverTo: '',
      notes: '',
      website: ''
    };
    expect(pieceRequestSchema.safeParse(base).success).toBe(true);
    expect(pieceRequestSchema.safeParse({ ...base, email: 'nope' }).success).toBe(false);
  });
});

describe('form actions', () => {
  const REQUEST = {
    pieceSlug: PIECE.slug,
    name: 'Jane',
    email: 'jane@example.com',
    phone: '',
    quantity: '2',
    deliverTo: '',
    notes: '',
    website: ''
  };

  const stubWebhook = (response: unknown) => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify(response), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    return fetchMock;
  };
  const postedBody = (fetchMock: ReturnType<typeof stubWebhook>) =>
    JSON.parse((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);

  beforeEach(() => {
    process.env.FORMS_WEBHOOK_URL = 'https://script.example/exec';
    process.env.FORMS_WEBHOOK_SECRET = 's3cret';
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.FORMS_WEBHOOK_URL;
    delete process.env.FORMS_WEBHOOK_SECRET;
  });

  it('report success only once the script confirms, and send labelled fields with the visitor as Reply-To', async () => {
    const fetchMock = stubWebhook({ ok: true });
    expect(await submitInquiry(VALID)).toEqual({ ok: true });

    const body = postedBody(fetchMock);
    expect(body).toMatchObject({
      secret: 's3cret',
      kind: 'inquiry',
      email: { replyTo: VALID.email, subject: "D'Angelo Jones submitted an inquiry for Laurel Leaf Design Studio", logoCid: 'logo' }
    });
    expect(body.email.logo).toMatch(/^iVBOR/); // PNG bytes, base64
    expect(body.fields).toContainEqual(['What areas are included? — select all that apply', 'Kitchen, Bathrooms']);
    expect(body.email.html).toContain('D&#39;Angelo Jones');

    expect(await requestPiece(REQUEST)).toEqual({ ok: true });
    expect(JSON.parse((fetchMock.mock.calls[1] as unknown as [string, RequestInit])[1].body as string).fields[0]).toEqual([
      'Piece',
      'Test Sconce by Test Maker'
    ]);
  });

  it('report failure when the script refuses, is unreachable, or is not configured', async () => {
    stubWebhook({ ok: false, error: 'unauthorized' });
    expect(await submitInquiry(VALID)).toMatchObject({ ok: false });

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Promise.reject(new Error('offline')))
    );
    expect(await requestPiece(REQUEST)).toMatchObject({ ok: false });

    delete process.env.FORMS_WEBHOOK_URL;
    expect(await submitInquiry(VALID)).toMatchObject({ ok: false });
  });

  it('drop a filled honeypot silently', async () => {
    const fetchMock = stubWebhook({ ok: true });
    expect(await submitInquiry({ ...VALID, website: 'spam.example' })).toEqual({ ok: true });
    expect(await requestPiece({ ...REQUEST, website: 'spam.example' })).toEqual({ ok: true });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('reject a piece slug that does not exist', async () => {
    const fetchMock = stubWebhook({ ok: true });
    expect(await requestPiece({ ...REQUEST, pieceSlug: 'no-such-piece' })).toMatchObject({ ok: false });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
