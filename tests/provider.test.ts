import { afterEach, describe, expect, it, vi } from 'vitest';
import { requestSuggestion, resolveProvider } from '../server/provider';
const input = { stage: 'intake', missing: ['Field report'], lang: 'en' as const };
const answer = { summary: 'Verify evidence', next: ['Inspect field report'] };
const mockResponse = () =>
  new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(answer) } }] }), {
    status: 200,
  });
afterEach(() => vi.unstubAllGlobals());
describe('provider adapters', () => {
  it('mock default never requests a credential', () =>
    expect(resolveProvider({}).provider).toBe('mock'));
  it('OpenAI correct endpoint, key, model and JSON handling', async () => {
    const fetch = vi.fn(async (url: string, options: RequestInit) => mockResponse());
    vi.stubGlobal('fetch', fetch);
    const c = resolveProvider({
      LLM_PROVIDER: 'openai',
      OPENAI_API_KEY: 'synthetic-openai',
      LLM_BASE_URL: 'https://irrelevant.example/v1',
    });
    expect(await requestSuggestion(c, input)).toEqual(answer);
    const [url, options] = fetch.mock.calls[0];
    expect(url).toBe('https://api.openai.com/v1/chat/completions');
    expect(options.headers).toMatchObject({ Authorization: 'Bearer synthetic-openai' });
    expect(JSON.parse(String(options.body))).toMatchObject({
      model: 'gpt-4.1-mini',
      max_completion_tokens: 768,
      response_format: { type: 'json_object' },
    });
  });
  it('Gemini correct endpoint, key, model and JSON handling', async () => {
    const fetch = vi.fn(async (url: string, options: RequestInit) => mockResponse());
    vi.stubGlobal('fetch', fetch);
    const c = resolveProvider({ LLM_PROVIDER: 'gemini', GEMINI_API_KEY: 'synthetic-gemini' });
    expect(await requestSuggestion(c, input)).toEqual(answer);
    const [url, options] = fetch.mock.calls[0];
    expect(url).toBe('https://generativelanguage.googleapis.com/v1beta/openai/chat/completions');
    expect(options.headers).toMatchObject({ Authorization: 'Bearer synthetic-gemini' });
    expect(JSON.parse(String(options.body))).toMatchObject({
      model: 'gemini-3.5-flash-lite',
      max_tokens: 768,
      response_format: { type: 'json_object' },
    });
  });
  it('model override and compatible URL normalization', () =>
    expect(
      resolveProvider({
        LLM_PROVIDER: 'compatible',
        LLM_API_KEY: 'demo',
        LLM_MODEL: 'local-model',
        LLM_BASE_URL: 'https://proxy.example/v1/',
      }),
    ).toMatchObject({
      model: 'local-model',
      endpoint: 'https://proxy.example/v1/chat/completions',
    }));
  it('missing Gemini key cannot initiate HTTP request', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    await expect(
      requestSuggestion(resolveProvider({ LLM_PROVIDER: 'gemini' }), input),
    ).rejects.toThrow();
    expect(fetch).not.toHaveBeenCalled();
  });
  it('provider rejection and malformed output throw for safe fallback', async () => {
    const fetch = vi.fn(async () => new Response('{}', { status: 429 }));
    vi.stubGlobal('fetch', fetch);
    await expect(
      requestSuggestion(resolveProvider({ LLM_PROVIDER: 'gemini', GEMINI_API_KEY: 'fake' }), input),
    ).rejects.toThrow();
    fetch.mockImplementation(
      async () =>
        new Response(JSON.stringify({ choices: [{ message: { content: '{"summary":3}' } }] })),
    );
    await expect(
      requestSuggestion(resolveProvider({ LLM_PROVIDER: 'openai', OPENAI_API_KEY: 'fake' }), input),
    ).rejects.toThrow();
  });
});

it('bounded token setting is configurable and invalid settings fail closed', () => {
  expect(
    resolveProvider({ LLM_PROVIDER: 'gemini', LLM_MAX_OUTPUT_TOKENS: '512' }).maxOutputTokens,
  ).toBe(512);
  expect(() =>
    resolveProvider({ LLM_PROVIDER: 'gemini', LLM_MAX_OUTPUT_TOKENS: '99999' }),
  ).toThrow();
  expect(() => resolveProvider({ LLM_PROVIDER: 'gemini', LLM_MODEL: 'gpt-4.1-mini' })).toThrow();
  expect(() =>
    resolveProvider({ LLM_PROVIDER: 'openai', LLM_MODEL: 'gemini-3.5-flash-lite' }),
  ).toThrow();
});
it('rejects truncated or over-cap completion rather than retrying', async () => {
  const fetch = vi.fn(
    async () =>
      new Response(
        JSON.stringify({
          choices: [{ finish_reason: 'length', message: { content: JSON.stringify(answer) } }],
        }),
      ),
  );
  vi.stubGlobal('fetch', fetch);
  const config = resolveProvider({ LLM_PROVIDER: 'gemini', GEMINI_API_KEY: 'fake' });
  await expect(requestSuggestion(config, input)).rejects.toThrow('output cap');
  fetch.mockImplementation(
    async () =>
      new Response(
        JSON.stringify({
          choices: [{ message: { content: JSON.stringify(answer) } }],
          usage: { completion_tokens: 9999 },
        }),
      ),
  );
  await expect(requestSuggestion(config, input)).rejects.toThrow('output cap');
});

it('rejects invalid provider input before contacting a model', async () => {
  const fetch = vi.fn<typeof globalThis.fetch>();
  vi.stubGlobal('fetch', fetch);
  const config = resolveProvider({ LLM_PROVIDER: 'gemini', GEMINI_API_KEY: 'fake' });
  for (const invalid of [
    { ...input, stage: 'approved' },
    { ...input, lang: 'kn' },
    { ...input, missing: [42] },
    { ...input, missing: Array(11).fill('evidence') },
  ])
    await expect(requestSuggestion(config, invalid)).rejects.toThrow();
  expect(fetch).not.toHaveBeenCalled();
});
it('rejects malformed provider envelopes and invalid suggestions', async () => {
  const fetch = vi.fn<typeof globalThis.fetch>();
  vi.stubGlobal('fetch', fetch);
  const config = resolveProvider({ LLM_PROVIDER: 'gemini', GEMINI_API_KEY: 'fake' });
  for (const payload of [
    { choices: [] },
    { choices: [{ message: { content: null } }] },
    { choices: [{ message: { content: JSON.stringify({ summary: '', next: [] }) } }] },
    { choices: [{ message: { content: JSON.stringify({ summary: 'x', next: [99] }) } }] },
  ]) {
    fetch.mockResolvedValueOnce(new Response(JSON.stringify(payload)));
    await expect(requestSuggestion(config, input)).rejects.toThrow();
  }
});
