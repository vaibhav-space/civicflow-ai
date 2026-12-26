import { z } from 'zod';
import { CaseSchema, Evidence, Objection, stages } from './domain';

export const RoleSchema = z.enum(['intake', 'field', 'review']);
export const LanguageSchema = z.enum(['hi', 'en']);
export const ReviewChoiceSchema = z.enum(['acknowledge', 'dismiss']);
export const ProviderSchema = z.enum(['mock', 'openai', 'gemini', 'compatible']);
export const AdvisoryModeSchema = z.enum(['llm', 'mock-rule-based', 'fallback-rule-based']);
export const SuggestionSchema = z.object({
  summary: z.string().min(1).max(1000),
  next: z.array(z.string().min(1).max(200)).max(5),
});
export const ProviderInputSchema = z.object({
  stage: RoleSchema,
  missing: z.array(z.string().min(1).max(200)).max(10),
  lang: LanguageSchema,
});
export const AdvisorySchema = z.object({
  advisoryId: z.string().min(1),
  checks: z.array(z.string().min(1).max(200)).max(10),
  suggestion: SuggestionSchema,
  mode: AdvisoryModeSchema,
  provider: ProviderSchema,
  model: z.string().min(1),
  review: ReviewChoiceSchema.nullable(),
});
export const ReviewResponseSchema = z.object({
  advisoryId: z.string().min(1),
  review: ReviewChoiceSchema,
});
export const LoginRequestSchema = z.object({ role: RoleSchema, password: z.string().max(128) });
export const LoginResponseSchema = z.object({ token: z.string().min(1), role: RoleSchema });
export const AssistRequestSchema = z.object({
  version: z.number().int().nonnegative(),
  lang: LanguageSchema,
});
export const ReviewRequestSchema = AssistRequestSchema.extend({ choice: ReviewChoiceSchema });
export const EvidenceUpdateSchema = z.object({
  version: z.number().int().nonnegative(),
  evidence: Evidence,
  objection: Objection.optional(),
  notes: z.string().max(1000),
});
export const ErrorResponseSchema = z.object({ error: z.string().min(1) });
export const IsoDateSchema = z
  .union([z.date(), z.string().datetime({ offset: true })])
  .transform((x) => new Date(x).toISOString());
export const DbCaseSchema = CaseSchema.extend({ created: IsoDateSchema });
const base = { id: z.union([z.string(), z.number()]), actor: z.string(), created: IsoDateSchema };
const change = { objectionBefore: Objection.optional(), objectionAfter: Objection.optional() };
const version = z.number().int().nonnegative();
export const HistoryEventSchema = z.discriminatedUnion('kind', [
  z.object({ ...base, kind: z.literal('created'), detail: z.object({ note: z.string() }) }),
  z.object({
    ...base,
    kind: z.literal('assist'),
    detail: AdvisorySchema.extend({
      advisoryId: z.string().optional(),
      version,
      lang: LanguageSchema.optional(),
    }),
  }),
  z.object({
    ...base,
    kind: z.literal('assistant_review'),
    detail: z.object({
      version,
      review: ReviewChoiceSchema,
      advisoryId: z.string().optional(),
      lang: LanguageSchema.optional(),
    }),
  }),
  z.object({
    ...base,
    kind: z.literal('evidence'),
    detail: z.object({
      before: Evidence,
      after: Evidence,
      previousNotes: z.string(),
      notes: z.string(),
      ...change,
    }),
  }),
  z.object({
    ...base,
    kind: z.literal('decision'),
    detail: z.object({
      from: z.enum(stages),
      to: z.enum(stages),
      reason: z.string(),
      evidenceBefore: Evidence.optional(),
      evidenceAfter: Evidence.optional(),
      ...change,
    }),
  }),
]);
export const CaseDetailSchema = z.object({ case: CaseSchema, events: z.array(HistoryEventSchema) });
export const CaseListSchema = z.array(CaseSchema);
export type Role = z.infer<typeof RoleSchema>;
export type Language = z.infer<typeof LanguageSchema>;
export type ReviewChoice = z.infer<typeof ReviewChoiceSchema>;
export type Provider = z.infer<typeof ProviderSchema>;
export type AdvisoryMode = z.infer<typeof AdvisoryModeSchema>;
export type Advisory = z.infer<typeof AdvisorySchema>;
export type HistoryEvent = z.infer<typeof HistoryEventSchema>;
export type CaseDetail = z.infer<typeof CaseDetailSchema>;
