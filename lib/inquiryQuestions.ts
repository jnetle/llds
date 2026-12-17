import type { InquiryInput } from './inquirySchema';

/** Every field a human actually answers — the schema minus the honeypot. */
export type AnswerKey = Exclude<keyof InquiryInput, 'website'>;

/**
 * The question text for each field, which the form labels read from. The `Record<AnswerKey, string>` annotation is
 * load-bearing: a schema field with no question here is a `tsc` error rather than an unlabelled input.
 */
export const QUESTIONS: Record<AnswerKey, string> = {
  // 01 — Contact Information
  name: 'Full name',
  email: 'Email address',
  phone: 'Phone number',

  // 02 — Project Overview
  address: 'Project address',
  projectType: 'What type of project are you planning? — select all that apply',
  projectTypeOther: 'Other project type',
  areas: 'What areas are included? — select all that apply',
  size: 'Approximate size of the home or area involved',
  description: 'Please briefly describe your project and goals',

  // 03 — Project Team + Readiness
  builder: 'Do you have a builder or contractor selected?',
  builderName: 'If yes, who are you working with?',
  plans: 'Are architectural plans completed?',

  // 04 — Timeline
  beginTime: 'When would you ideally like to begin?',
  completion: 'What is your ideal project completion timeframe?',
  deadlines: 'Are there any specific deadlines we should be aware of?',

  // 05 — Project Experience
  builtBefore: 'Have you previously built or renovated a home?',
  builtBeforeNote: 'If yes, how would you describe that experience?',
  workedDesigner: 'Have you worked with a designer before?',
  workedDesignerNote: 'If yes, how would you describe that experience?',

  // 06 — Investment
  investment: 'Anticipated overall investment (construction + materials)',
  designBudgetAllocated: 'Have you allocated a budget for professional design services?',
  designInvestment: 'What level of investment are you comfortable allocating toward design services?',

  // 07 — Project Approach
  builderApproach: 'Will your project be:',
  designSupport: 'What level of design support are you looking for?',

  // 08 — Decision-Making + Expectations
  decisionMaker: 'Who will be the primary decision-maker for this project?',
  decisionComfort: 'How comfortable are you making decisions within a defined timeline?',
  openToRecs: 'Are you open to professional recommendations, even if they differ from your initial ideas?',
  involvement: 'How involved would you like to be in the selection process?',
  changesApproach: 'During a project, unexpected decisions and adjustments may arise. How do you typically approach these situations?',

  // 09 — Style + Priorities
  style: 'How would you describe your style?',
  // The form appends a live "(n/3)" counter; this is the question itself.
  priorities: 'Top priorities for this project — select up to three',

  // 10 — Communication + Process
  structuredComm: 'Are you comfortable with structured communication and scheduled check-ins throughout the project?',

  // 11 — Final Details
  anythingElse: "Is there anything else you'd like us to know about your project?",
  howHeard: 'How did you hear about Laurel Leaf Design Studio?'
};
