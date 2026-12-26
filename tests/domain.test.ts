import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { transition, priority, type Case } from '../server/domain';
import { assist, review } from '../server/graph';
beforeEach(() => vi.stubEnv('LLM_PROVIDER', 'mock'));
afterEach(() => vi.unstubAllEnvs());
const c: Case = {
  id: 'T',
  name: 'Synthetic',
  village: 'Demo',
  gata: '1',
  khata: '1',
  stage: 'intake',
  objection: 'unchecked',
  version: 0,
  notes: '',
  created: '2020-01-01T00:00:00Z',
  evidence: { death: true, relationship: true, record: true, fieldReport: false, notice: false },
};
describe('workflow', () => {
  it('blocks incomplete intake', () =>
    expect(() =>
      transition({ ...c, evidence: { ...c.evidence, death: false } }, 'advance'),
    ).toThrow());
  it('advances intake', () => expect(transition(c, 'advance')).toBe('field'));
  it('blocks approval outside review', () => expect(() => transition(c, 'approve')).toThrow());
  it('requires field report for review', () =>
    expect(() => transition({ ...c, stage: 'field' }, 'advance')).toThrow());
  it('allows complete review and explicit approval', () =>
    expect(
      transition(
        {
          ...c,
          stage: 'review',
          objection: 'none',
          evidence: { ...c.evidence, fieldReport: true, notice: true },
        },
        'approve',
      ),
    ).toBe('approved'));
  it('final is immutable', () =>
    expect(() => transition({ ...c, stage: 'approved' }, 'return')).toThrow());
  it('priority is deterministic', () =>
    expect(priority(c, Date.parse('2020-01-03T00:00:00Z'))).toBe(4));
  it('runs graph, flags missing reports and does not decide', async () => {
    const r = await assist(c, 'en');
    expect(r.checks).toContain('Field report');
    expect(r.mode).toBe('mock-rule-based');
    expect(c.stage).toBe('intake');
  });
});

it('resumes real LangGraph interrupt with a memory checkpoint and does not modify case', async () => {
  const sample = { ...c, id: 'REVIEW-TEST' };
  const a = await assist(sample, 'hi');
  expect(a.review).toBeNull();
  const b = await review(sample, 'hi', 'acknowledge');
  expect(b.review).toBe('acknowledge');
  expect((await assist(sample, 'hi')).review).toBe('acknowledge');
  expect(sample.stage).toBe('intake');
});
it('invalid LLM response falls back safely', async () => {
  const original = globalThis.fetch;
  vi.stubEnv('LLM_PROVIDER', 'compatible');
  vi.stubEnv('LLM_API_KEY', 'synthetic-test-key');
  globalThis.fetch = async () =>
    new Response(JSON.stringify({ choices: [{ message: { content: 'not-json' } }] }), {
      status: 200,
    });
  try {
    const r = await assist({ ...c, id: 'INVALID-MODEL' }, 'en');
    expect(r.mode).toBe('fallback-rule-based');
  } finally {
    globalThis.fetch = original;
  }
});

it('missing configured Gemini key visibly falls back without network call', async () => {
  vi.stubEnv('LLM_PROVIDER', 'gemini');
  vi.stubEnv('GEMINI_API_KEY', '');
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);
  try {
    const r = await assist({ ...c, id: 'MISSING-GEMINI' }, 'en');
    expect(r.mode).toBe('fallback-rule-based');
    expect(r.provider).toBe('gemini');
    expect(fetch).not.toHaveBeenCalled();
  } finally {
    vi.unstubAllGlobals();
  }
});
