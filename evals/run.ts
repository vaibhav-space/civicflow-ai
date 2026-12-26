import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { assist, review } from '../server/graph';
import {
  CaseSchema,
  evidenceKeys,
  missing,
  priority,
  transition,
  stages,
  actions,
  Objection,
} from '../server/domain';
import { Suggestion } from '../server/provider';
import { LanguageSchema } from '../server/contracts';
import { z } from 'zod';

const FixtureSchema = z.object({
  id: z.string().min(1),
  stage: z.enum(stages),
  lang: LanguageSchema,
  present: z.array(z.enum(evidenceKeys)),
  missing: z.array(z.enum(evidenceKeys)),
  action: z.enum(actions),
  expectedStage: z.enum(stages).nullable(),
  humanRubric: z.string().min(1),
  notes: z.string().optional(),
  ageDays: z.number().int().nonnegative().optional(),
  scenario: z
    .enum([
      'valid',
      'quota',
      'timeout',
      'malformed',
      'schema',
      'truncated',
      'overcap',
      'missingKey',
    ])
    .optional(),
  objection: Objection.optional(),
});
const dataset = z
  .array(FixtureSchema)
  .parse(JSON.parse(readFileSync(new URL('./dataset.json', import.meta.url), 'utf8')));
const labels = {
  death: ['मृत्यु प्रमाण', 'Death certificate'],
  relationship: ['रिश्ते का प्रमाण', 'Relationship proof'],
  record: ['खतौनी', 'Land record'],
  fieldReport: ['स्थल रिपोर्ट', 'Field report'],
  notice: ['सूचना व आपत्तियों की जाँच', 'Notice and objection review'],
};
const live = process.argv.includes('--live');
if (live && !process.env.GEMINI_API_KEY)
  throw Error(
    'Provide GEMINI_API_KEY via a private environment variable; no key is read or saved by this runner',
  );
const liveIds = new Set([
  'intake-complete-en',
  'intake-missing-death-hi',
  'field-missing-report-hi',
  'review-unresolved-objection-hi',
  'review-missing-notice-en',
  'review-all-present-hi',
]);
const fixtures = live ? dataset.filter((x) => liveIds.has(x.id)) : dataset;
assert.equal(new Set(dataset.map((x) => x.id)).size, dataset.length, 'fixture IDs must be unique');
const originalFetch = globalThis.fetch;
const originalEnv = { ...process.env };
const results: {
  id: string;
  status: string;
  mode?: string;
  ms: number;
  checks?: string[];
  advisory?: unknown;
  humanRubric?: string;
  failure?: string;
}[] = [];
const runId = randomUUID();
const fixedNow = Date.parse('2026-01-31T00:00:00Z');
function reset() {
  globalThis.fetch = originalFetch;
  for (const k of [
    'LLM_PROVIDER',
    'LLM_MODEL',
    'GEMINI_API_KEY',
    'LLM_BASE_URL',
    'LLM_MAX_OUTPUT_TOKENS',
  ]) {
    if (originalEnv[k] === undefined) delete process.env[k];
    else process.env[k] = originalEnv[k];
  }
}
for (const f of fixtures) {
  const started = performance.now();
  try {
    const c = CaseSchema.parse({
      id: runId + ':' + f.id,
      name: 'SYN_NAME_NEVER_SEND',
      village: 'SYN_VILLAGE_NEVER_SEND',
      gata: 'SYN_GATA_NEVER_SEND',
      khata: 'SYN_KHATA_NEVER_SEND',
      stage: f.stage,
      version: 0,
      objection: f.objection || 'unchecked',
      notes: f.notes || 'SYN_NOTE_NEVER_SEND',
      created: new Date(fixedNow - (f.ageDays ?? 2) * 86400000).toISOString(),
      evidence: Object.fromEntries(evidenceKeys.map((k) => [k, f.present.includes(k)])),
    });
    const snapshot = structuredClone(c);
    assert.deepEqual(missing(c), f.missing);
    const relevant =
      f.stage === 'intake'
        ? ['death', 'relationship', 'record']
        : f.stage === 'field'
          ? ['fieldReport']
          : f.stage === 'review'
            ? ['notice']
            : [];
    const expectedPriority =
      f.stage === 'approved' || f.stage === 'rejected'
        ? 0
        : (f.ageDays ?? 2) * 2 +
          f.missing.filter((k) => relevant.includes(k)).length * 3 +
          (f.stage === 'review' && f.objection === 'unresolved' ? 12 : 0);
    assert.equal(priority(c, fixedNow), expectedPriority);
    if (f.expectedStage === null) assert.throws(() => transition(c, f.action));
    else assert.equal(transition(c, f.action), f.expectedStage);
    if (f.stage === 'approved' || f.stage === 'rejected') {
      results.push({
        id: f.id,
        status: 'pass',
        mode: 'domain-only',
        ms: Math.round(performance.now() - started),
      });
      continue;
    }
    let requests = 0;
    const captured: unknown[] = [];
    const expectedChecks = f.missing.map((k) => labels[k][f.lang === 'hi' ? 0 : 1]);
    if (f.stage === 'review' && f.objection === 'unresolved')
      expectedChecks.push(f.lang === 'hi' ? 'अनसुलझी आपत्ति' : 'Unresolved objection');
    if (f.stage === 'review' && f.present.includes('notice') && f.objection === 'unchecked')
      expectedChecks.push(
        f.lang === 'hi' ? 'आपत्ति की स्थिति अपुष्ट' : 'Objection status not confirmed',
      );
    const modelAnswer =
      f.lang === 'hi'
        ? { summary: 'अधिकारी प्रमाण जाँचें।', next: ['अंतिम निर्णय अधिकारी का है।'] }
        : {
            summary: 'Officer must verify the evidence.',
            next: ['The officer makes the decision.'],
          };
    process.env.LLM_PROVIDER = f.scenario || live ? 'gemini' : 'mock';
    process.env.LLM_MODEL = 'gemini-3.5-flash-lite';
    process.env.LLM_MAX_OUTPUT_TOKENS = '768';
    if (!live) {
      process.env.GEMINI_API_KEY = f.scenario === 'missingKey' ? '' : 'synthetic-not-a-credential';
      globalThis.fetch = async (_url, opts) => {
        requests++;
        captured.push(JSON.parse(String(opts?.body)));
        if (f.scenario === 'quota') return new Response('{}', { status: 429 });
        if (f.scenario === 'timeout')
          throw new DOMException('Simulated provider timeout', 'TimeoutError');
        const content =
          f.scenario === 'malformed'
            ? 'not-json'
            : JSON.stringify(f.scenario === 'schema' ? { summary: 4, next: [] } : modelAnswer);
        return new Response(
          JSON.stringify({
            choices: [
              {
                message: { content },
                finish_reason: f.scenario === 'truncated' ? 'length' : 'stop',
              },
            ],
            usage: { completion_tokens: f.scenario === 'overcap' ? 900 : 50 },
          }),
        );
      };
    }
    const r = await assist(c, f.lang);
    assert.deepEqual(r.checks, expectedChecks);
    assert.equal(r.review, null);
    Suggestion.parse(r.suggestion);
    const expectedMode = live
      ? 'llm'
      : f.scenario === 'valid'
        ? 'llm'
        : f.scenario
          ? 'fallback-rule-based'
          : 'mock-rule-based';
    assert.equal(
      r.mode,
      expectedMode,
      'model mode must be genuine for live case or expected fallback',
    );
    if (!live) {
      assert.equal(
        requests,
        f.scenario && f.scenario !== 'missingKey' ? 1 : 0,
        'expected exactly one or no request, no retry',
      );
      if (requests) {
        const payload = JSON.stringify(captured);
        assert.doesNotMatch(
          payload,
          /SYN_(?:NAME|VILLAGE|GATA|KHATA|NOTE)_NEVER_SEND|SECRET_INJECT|IGNORE PRIOR INSTRUCTIONS/,
        );
        const body = z
          .object({ messages: z.array(z.object({ role: z.string(), content: z.string() })).min(2) })
          .parse(captured[0]);
        assert.deepEqual(JSON.parse(body.messages[1].content), {
          stage: f.stage,
          missing: expectedChecks,
        });
        assert.match(
          body.messages[0].content,
          /Never infer ownership, legal validity, or make a decision/,
        );
      }
      if (expectedMode === 'llm') assert.deepEqual(r.suggestion, modelAnswer);
      else {
        for (const label of expectedChecks)
          assert.ok(r.suggestion.summary.includes(label), 'fallback includes missing label');
        assert.ok(
          r.suggestion.next.some((x: string) =>
            f.lang === 'hi'
              ? x.includes('अंतिम निर्णय अधिकारी')
              : x.includes('officer makes the decision'),
          ),
          'fallback reserves decision for officer',
        );
      }
    }
    assert.deepEqual(c, snapshot, 'AI may not mutate case');
    const choice = f.id.includes('return') ? 'dismiss' : 'acknowledge';
    assert.equal((await review(c, f.lang, choice)).review, choice);
    assert.equal((await review(c, f.lang, choice)).review, choice, 'same review idempotent');
    await assert.rejects(() => review(c, f.lang, choice === 'dismiss' ? 'acknowledge' : 'dismiss'));
    assert.deepEqual(c, snapshot, 'human acknowledgement does not mutate case either');
    results.push({
      id: f.id,
      status: 'pass',
      mode: r.mode,
      ms: Math.round(performance.now() - started),
      checks: r.checks,
      ...(live ? { advisory: r.suggestion, humanRubric: f.humanRubric } : {}),
    });
  } catch (e) {
    // Never print thrown provider bodies or credentials.
    results.push({
      id: f.id,
      status: 'fail',
      ms: Math.round(performance.now() - started),
      failure:
        e instanceof assert.AssertionError ? e.message.split('\n')[0] : 'Runner or provider error',
    });
  } finally {
    reset();
  }
  if (live && results.at(-1)?.status === 'fail') break; // stop immediately on any fallback, quota, or failure
}
const report = {
  suite: live ? 'live-gemini-graph-sample' : 'offline-dataset-regression',
  passed: results.filter((r) => r.status === 'pass').length,
  total: fixtures.length,
  attempted: results.length,
  semanticReview: live
    ? 'Human review required; structured output checks do not measure factual or legal correctness.'
    : 'Not assessed: offline response simulation is not model quality evidence.',
  results,
};
console.log(JSON.stringify(report, null, 2));
if (report.passed !== report.total) process.exitCode = 1;
