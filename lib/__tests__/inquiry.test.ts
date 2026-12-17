import { describe, expect, it } from 'vitest';
import { inquirySchema, type InquiryInput } from '../inquirySchema';
import { pieceRequestSchema } from '../pieceRequestSchema';
import { submitInquiry } from '@/app/inquire/actions';
import { requestPiece } from '@/app/pieces/actions';

// A dependency tripwire: the form actions are the only code that runs zod at request time, so a bump that breaks it
// would otherwise surface only on a real submission.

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
  it('never report success while submissions are not stored', async () => {
    const request = {
      pieceSlug: 'x',
      name: 'Jane',
      email: 'jane@example.com',
      phone: '',
      quantity: '',
      deliverTo: '',
      notes: '',
      website: ''
    };
    expect(await submitInquiry(VALID)).toMatchObject({ ok: false, error: expect.stringContaining('not sent') });
    expect(await requestPiece(request)).toMatchObject({ ok: false, error: expect.stringContaining('not sent') });
  });
});
