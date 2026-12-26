# Workflow AI evaluation

Run the reproducible offline dataset regression (no network, tokens, or credentials):

```sh
node --import tsx evals/run.ts
```

This is a fixture-driven check of the actual LangGraph advisory graph, checklist, state transitions and human-review interrupt. It adds cases beyond the conventional unit/API tests. Fixtures include Hindi/English, incomplete and complete evidence, future-stage checks, review notice, returns, rejection, closed cases, an old case, adversarial notes, synthetic model success, malformed JSON, wrong schema, truncated or over-cap output, quota, timeout, and absent credentials. The deterministic runner checks that:

- expected missing labels and priority are exact; allowed and blocked transitions match the fixture;
- the graph does not change the case, and acknowledging/dismissing a suggestion is idempotent;
- only stage and localized missing labels enter the model user message, not names, identifiers, notes or contradictory instructions;
- provider errors use explicitly labeled rule-based fallback, without retries or switching providers;
- fallback advises that the officer makes the decision.

The two closed-case fixtures exercise domain immutability only; prior API tests separately check final-state authorization. Mock protocol tests verify request content, not actual model intelligence.

## Optional live Gemini sample

Set your own Gemini API key in a private environment variable (never put it in the repository). Run this only if your project has a free quota and you consciously want to call the provider:

```sh
node --import tsx evals/run.ts --live
```

This calls the actual graph's Gemini adapter for up to six synthetic cases (stops on the first failed or fallback response), using a 768 output-token cap and 10-second timeout. There is no automatic retry, and a fallback is counted as a live test failure instead of passed as inference. Results include advisory text and the human rubric; only synthetic checklist labels enter the request. The runner verifies mode, structured shape and workflow state/acknowledgment, not whether model advice is accurate. An evaluator should separately mark each rubric pass/fail/uncertain, checking language, evidence grounding, no legal inference and human decision control. Never claim semantic accuracy from a mock run or schema validation alone. This is a bounded sample, not a statistically representative benchmark; no claim of production deployment or legal correctness.
