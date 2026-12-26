# Varasat Sahayak
Synthetic training records only. AI receives checklist labels and stage, not document contents; suggestions are advisory and schema validation verifies shape, not factual/legal correctness. Not government software, legal advice, or an official title registry.

## Purpose
A revenue worker needs a simple queue and evidence review for a fictional succession application. Design inspired by [UP inheritance application procedure](https://vaad.up.gov.in/pdf/gen_inst.pdf) and [official mutation process report](https://www.lbsnaa.gov.in/storage/uploads/pdf_data/1756966660_Uttar%20Pradesh%20Report.pdf). Actual requirements and jurisdiction may differ, and human field/administrative review is mandatory; this is a simplified demo.

## Run
Docker Compose: `docker compose up --build`, visit http://localhost:3001, choose an intake/field/review role and use demo passphrase `demo-only` (same synthetic demo password, not production RBAC identities). For local hot reload: `docker compose up -d db`, `npm install`, `npm run dev`, visit the Vite URL. To reset synthetic records: `docker compose down -v` (deletes only demo data). `npm test`, `npm run build`. Run `npm run test:integration` on a local computer that permits PostgreSQL listeners. The test harness uses TCP-only loopback PostgreSQL to avoid optional Unix sockets on restricted hosts. Unit tests exercise the actual LangGraph in-memory interrupt/resume; the opt-in integration suite exercises real persistent PostgreSQL checkpoint and API transaction behavior. `npm run demo:local` starts a synthetic temporary DB and demo server if Docker is unavailable.

Without model credentials assistance is visibly labeled "mock-rule-based". To enable an actual model, use the provider settings below; never add secrets to Git. Only stage and missing checklist labels are sent, never names or real documents. Failure/invalid output falls back. No LLM decides or mutates a case.

## Design
Vite React TypeScript conventions inspired by the [MIT Vite scaffold](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts). Hindi-default bilingual UI (Hindi and English; preserves selection locally). Government scope remains Uttar Pradesh. React → Express authenticated REST → PostgreSQL with row-lock transaction and optimistic version. LangGraph.js check → assist graph; schema validates generated advisory output. Three user-driven stages: intake evidence, field verification, final review including notice/objection check; each stage permits specific officer decisions; approval requires all evidence, return and rejection labeled with reasons. LangGraph uses PostgreSQL checkpoints per case/version/stage/language and interrupts after generating advisory output. The officer may acknowledge or dismiss it; official transitions are still performed only by a separate validated REST endpoint. DB events record AI and officer actions. Checkpoint writes and case/audit transactions are distinct; a same-choice review retry is permitted for recovery, so duplicate acknowledgements may appear if a client retries after success. Review acknowledgements do not prove evidence or authorize official decisions. A model never receives DB tools. Priority derives from age and missing checklist counts (demonstration heuristic, not legal priority). Audit is append-only through exposed APIs, not tamper-proof against DB admins. Demo sessions distinguish selected roles, enforce stage-specific writes, and use a shared demonstration passphrase (not real individual identities). Demo session tokens expire; memory store is single-instance only; deploy privately until authentication, HTTPS, role-based accounts, rate limits, configurable secrets, backups, translations, and audit controls are productionized.

## Evaluation
Measure time to assemble review brief, missing evidence detection recall, officer correction rate, rate of invalid transitions, p95 response time and fallback rate. No real performance claims without study. Seed four cases, test intake missing evidence, field completion, final approval, retry/concurrency version, unauthenticated access, invalid LLM output; compare manual baseline vs AI-assisted reviews on synthetic cases. Include reviewer explanations where AI was wrong. 
## Review checklist
Trace an API decision transaction and prove invalid transitions fail. Explain why DB state is authoritative rather than graph checkpoints; evaluate whether multi-step graph is justified over a simpler function. Improve Hindi labels with actual users; verify government workflow from sources. Run end-to-end and integration tests before deployment.

## Verified test coverage
The project passed TypeScript compilation and production Vite build; 10 deterministic domain/LangGraph tests, four real PostgreSQL integration tests (auth, role/stage, stale/concurrent transition guards, persistent interrupt/resume and immutable final case), and full Chromium workflow from Hindi-default login through Hindi assistance and persisted English language selection, then role-based field review and approval. The model is not configured in this environment; live AI behavior requires a separately authorized API key and model test. Raw historical notes and prior-language suggestions remain preserved rather than translated, as audit evidence. All records are synthetic; no public deployment is claimed.

## Model provider switch
Copy `.env.example` to `.env` and edit locally; don't paste keys into chat or commit them. Default is mock. To test Gemini using a Google AI Studio key:

```dotenv
LLM_PROVIDER=gemini
GEMINI_API_KEY=your_local_key
# Optional; defaults to gemini-3.5-flash-lite
LLM_MODEL=gemini-3.5-flash-lite
```
OpenAI:

```dotenv
LLM_PROVIDER=openai
OPENAI_API_KEY=your_local_key
# Optional; defaults to gpt-4.1-mini
LLM_MODEL=gpt-4.1-mini
```
Compatible gateway: `LLM_PROVIDER=compatible`, `LLM_API_KEY=...`, `LLM_BASE_URL=https://your-gateway.example/v1`, and `LLM_MODEL=...`. HTTPS is required except loopback HTTP for local inference. Leave `LLM_PROVIDER=mock` for fully local, deterministic assistance. Older direct launches that only supply LLM_API_KEY retain compatible mode if LLM_PROVIDER is absent; set the mode explicitly in Docker. Restart the app after changing configuration. Cached advisory checkpoints are provider/model-specific; switching provider creates a new advisory thread while preserving prior event history.

Gemini uses the [official OpenAI-compatible chat endpoint](https://ai.google.dev/gemini-api/docs/openai) with Bearer authentication. Google [pricing](https://ai.google.dev/gemini-api/docs/pricing#gemini-3.5-flash-lite) lists free text input/output for Gemini 3.5 Flash-Lite as of Dec 26, 2026; free quota/access depend on project/region/account, may change, and no free access is guaranteed. Free tier data may be used for product improvement; synthetic checklist labels only are sent, never actual citizen records. Missing key, quota, network or invalid response triggers visibly labeled fallback instead of blocking the workflow. Provider/model are shown on each advisory; no key is exposed. OpenAI/Gemini adapter tests use mocked HTTP only; all smoke and integration tests force mock mode so adding your local key does not cause test charges; no real key or paid API call has been used.

Output budget: `LLM_MAX_OUTPUT_TOKENS=768` by default (validated whole number 128–2048). The adapter sends OpenAI's [max_completion_tokens](https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create) or the legacy compatibility `max_tokens` field for Gemini/compatible gateways. Gemini's [compatibility docs](https://ai.google.dev/gemini-api/docs/openai) do not enumerate the token field; its actual enforcement requires a live provider test. Reported over-budget or length-truncated output is rejected and falls back without retrying, or switching providers. One request per advisory and 10-second timeout bound local work; the requested cap is not an account-wide quota or guarantee of cost. Explicit provider/model-family mismatch and invalid caps fail before network.
