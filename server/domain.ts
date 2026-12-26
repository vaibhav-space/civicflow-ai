import { z } from 'zod';
export const stages = ['intake', 'field', 'review', 'approved', 'rejected'] as const;
export const actions = ['advance', 'return', 'approve', 'reject'] as const;
export type Stage = (typeof stages)[number];
export type Action = (typeof actions)[number];
export const evidenceKeys = ['death', 'relationship', 'record', 'fieldReport', 'notice'] as const;
export const Evidence = z.object({
  death: z.boolean(),
  relationship: z.boolean(),
  record: z.boolean(),
  fieldReport: z.boolean(),
  notice: z.boolean(),
});
export const Objection = z.enum(['unchecked', 'none', 'unresolved']);
export const Change = z.object({
  action: z.enum(actions),
  reason: z.string().trim().min(5).max(600),
  version: z.number().int().nonnegative(),
});
export const CreateCase = z.object({
  id: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^VR-[0-9]{4,8}$/),
  name: z.string().trim().min(1).max(80),
  village: z.string().trim().min(1).max(80),
  gata: z
    .string()
    .trim()
    .regex(/^[0-9]{1,10}(\/[0-9]{1,5})?$/),
  khata: z
    .string()
    .trim()
    .regex(/^[0-9]{1,10}$/),
});
export const CaseSchema = z.object({
  id: z.string(),
  name: z.string(),
  village: z.string(),
  gata: z.string(),
  khata: z.string(),
  stage: z.enum(stages),
  evidence: Evidence,
  objection: Objection.default('unchecked'),
  created: z.string().datetime({ offset: true }),
  version: z.number().int().nonnegative(),
  notes: z.string(),
});
export type Case = z.infer<typeof CaseSchema>;
export const emptyEvidence = (): Case['evidence'] => ({
  death: false,
  relationship: false,
  record: false,
  fieldReport: false,
  notice: false,
});
export const missing = (c: Case) => evidenceKeys.filter((k) => !c.evidence[k]);
export const currentEvidence = (stage: Stage) =>
  stage === 'intake'
    ? evidenceKeys.slice(0, 3)
    : stage === 'field'
      ? (['fieldReport'] as const)
      : stage === 'review'
        ? (['notice'] as const)
        : [];
export const transition = (c: Case, action: Action): Stage => {
  if (c.stage === 'approved' || c.stage === 'rejected') throw Error('Final cases are read-only');
  if (action === 'reject' && c.stage === 'review') return 'rejected';
  if (action === 'return' && c.stage === 'field') return 'intake';
  if (action === 'return' && c.stage === 'review') return 'field';
  if (
    action === 'advance' &&
    c.stage === 'intake' &&
    c.evidence.death &&
    c.evidence.relationship &&
    c.evidence.record
  )
    return 'field';
  if (
    action === 'advance' &&
    c.stage === 'field' &&
    missing(c).filter((k) => k !== 'notice').length === 0
  )
    return 'review';
  if (action === 'approve' && c.stage === 'review' && missing(c).length === 0) {
    if (c.objection !== 'none')
      throw Error('Objection status must be confirmed clear before approval');
    return 'approved';
  }
  throw Error('Invalid action or required evidence missing');
};
export function editEvidence(c: Case, evidence: Case['evidence'], objection?: Case['objection']) {
  const allowed: readonly string[] = currentEvidence(c.stage);
  if (evidenceKeys.some((k) => !allowed.includes(k) && c.evidence[k] !== evidence[k]))
    throw Error('Evidence belongs to another stage');
  if (objection !== undefined && c.stage !== 'review' && objection !== c.objection)
    throw Error('Objection status belongs to decision review');
  let next = { ...evidence },
    status = objection ?? c.objection;
  const changed = evidenceKeys.some((k) => c.evidence[k] !== evidence[k]);
  if (changed && c.stage === 'intake') {
    next.fieldReport = false;
    next.notice = false;
    status = 'unchecked';
  }
  if (changed && c.stage === 'field') {
    next.notice = false;
    status = 'unchecked';
  }
  if (!next.notice) status = 'unchecked';
  return { evidence: next, objection: status };
}
export function decisionEvidence(c: Case, action: Action) {
  const evidence = { ...c.evidence };
  if (action === 'return') {
    evidence.fieldReport = false;
    evidence.notice = false;
    return { evidence, objection: 'unchecked' as const };
  }
  return { evidence, objection: c.objection };
}
export const priority = (c: Case, now = Date.now()) => {
  if (c.stage === 'approved' || c.stage === 'rejected') return 0;
  const keys = currentEvidence(c.stage);
  return (
    Math.max(0, Math.floor((now - Date.parse(c.created)) / 86400000)) * 2 +
    keys.filter((k) => !c.evidence[k]).length * 3 +
    (c.stage === 'review' && c.objection === 'unresolved' ? 12 : 0)
  );
};
