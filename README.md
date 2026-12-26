# CivicFlow AI

## Varasat Sahayak | वरासत सहायक

**A Hindi-first, human-controlled AI workflow for training revenue officers.**

![Visual product overview](docs/screenshots/product-overview.png)

A fictional application demonstrates how a revenue officer could review inheritance evidence without handing government decisions to a model. The worklist prioritizes cases, explains each stage, preserves evidence and reasons, and records every action.

> Built by [Vaibhav Dubey](https://github.com/vaibhav-space). Synthetic data only; not affiliated with any government body or official title registry.

## What makes it useful
- Three roles and version-checked progression from intake through field verification to decision review. Intake can create validated fictional training cases; duplicate application IDs are rejected.
- Stage-specific evidence and clear next action: missing documents, progress, save/discard and reasons.
- Persistent LangGraph checkpoints interrupt for explicit human acknowledgement; the model cannot approve, reject or mutate cases.
- Transactional status changes and audit events in PostgreSQL, plus race/stale guards, idempotent advisory acknowledgements and downstream evidence resets after upstream changes or returns. Review cannot approve until the notice check is complete and objection status is explicitly clear.
- Hindi/English accessible workbench with responsive queue-to-detail navigation, priority filters, visual product walkthrough, role-specific first-login guidance and copyable synthetic handoff summary.
- Configurable OpenAI/Gemini-compatible provider, schema validation, bounded request and deterministic fallback.

## Architecture

```mermaid
flowchart TD
  U[Officer · Hindi/English workbench] --> A[Express REST API · demo role session]
  A --> D[Domain transition + evidence rules]
  D --> P[(PostgreSQL cases + audit)]
  A --> G[LangGraph check → structured advice]
  G --> M[Mock / OpenAI / Gemini / compatible]
  G --> H[Persistent checkpoint · interrupt]
  H --> U
  U -->|acknowledge or dismiss| H
  U -->|explicit decision + reason| D
  H -. cannot decide .-> P
```

The database is authoritative. Advisory state is version, stage, language, model and provider specific; human acknowledgement is separate from the official transition.

## Demo walkthrough
1. Start with the intake role and the demo password. Open synthetic application VR-1042. Inspect the required evidence and AI advice; acknowledge or dismiss it.
2. Check relationship proof, save, provide a reason, and advance to field verification.
3. Log out and choose field verification; check field report, save, explain and advance.
4. Log in with decision review; check notice/objections, explicitly select “No unresolved objection”, save, record a reason, and approve. The unresolved training case VR-1070 remains blocked for approval; the officer can return or reject with a reason. The final record is read-only with full audit history.
5. Switch between Hindi and English, try the higher-priority filter, create a fictional training case from intake (never enter real citizen data), and copy a training handoff summary. It explicitly is not an official order.

![Hindi-first case workbench](docs/screenshots/hindi-workbench.png)

![English case view](docs/screenshots/english-workbench.png)
![Final decision and audit](docs/screenshots/approved-audit.png)

## Reference and limitations
Built by [Vaibhav Dubey](https://github.com/vaibhav-space). Synthetic training records only. AI receives checklist labels and stage, not document contents; suggestions are advisory and schema validation verifies shape, not factual/legal correctness. Not government software, legal advice, or an official title registry.

## Purpose
A revenue worker needs a simple queue and evidence review for a fictional succession application. Design inspired by [UP inheritance application procedure](https://vaad.up.gov.in/pdf/gen_inst.pdf) and [official mutation process report](https://www.lbsnaa.gov.in/storage/uploads/pdf_data/1756966660_Uttar%20Pradesh%20Report.pdf). Actual requirements and jurisdiction may differ, and human field/administrative review is mandatory; this is a simplified demo.

## Run

```sh
git clone https://github.com/vaibhav-space/civicflow-ai.git
cd civicflow-ai
```

Docker Compose: `docker compose up --build`, visit http://localhost:3001, open the training demo, choose an intake/field/review role and use demo passphrase `demo-only` (same synthetic demo password, not production RBAC identities). The standalone server and Vite development server bind to loopback by default (HOST=127.0.0.1); Compose binds inside its container and publishes only to loopback. For local hot reload: `docker compose up -d db`, `npm ci`, `npm run dev`, visit the Vite URL. To reset synthetic records: `docker compose down -v` (deletes only demo data). `npm test`, `npm run build`. Run `npm run test:integration` on a local computer that permits PostgreSQL listeners. The test harness uses TCP-only loopback PostgreSQL to avoid optional Unix sockets on restricted hosts. Unit tests exercise the actual LangGraph in-memory interrupt/resume; the opt-in integration suite exercises real persistent PostgreSQL checkpoint and API transaction behavior. `npm run demo:local` starts a synthetic temporary DB and demo server if Docker is unavailable.

Without model credentials assistance is visibly labeled "mock-rule-based". To enable an actual model, use the provider settings below; never add secrets to Git. Only stage and missing checklist labels are sent, never names or real documents. Failure/invalid output falls back. No LLM decides or mutates a case.

## Design
Vite React TypeScript conventions inspired by the [MIT Vite scaffold](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts). Hindi-default bilingual UI (Hindi and English; preserves selection locally). Government scope remains Uttar Pradesh. React → Express authenticated REST → PostgreSQL with row-lock transaction and optimistic version. LangGraph.js check → assist graph; schema validates generated advisory output. Three user-driven stages: intake evidence, field verification, final review including notice/objection check; each stage permits specific officer decisions; approval requires all evidence, return and rejection labeled with reasons. LangGraph uses PostgreSQL checkpoints per case/version/stage/language and interrupts after generating advisory output. The officer may acknowledge or dismiss it; official transitions are still performed only by a separate validated REST endpoint. DB events record AI and officer actions. Checkpoint writes and case/audit transactions are distinct; a same-choice review retry is permitted for recovery. The case row lock serializes assistance and reviews, and an advisory ID (case, version, stage, language, provider/model/config fingerprint) deduplicates the respective audit events. A mismatching review choice is rejected. Review acknowledgements do not prove evidence or authorize official decisions. A model never receives DB tools. Priority derives from elapsed days, missing current-stage checks and unresolved objections; closed cases are excluded (training heuristic, not legal priority or statutory SLA). A return resets downstream field/notice verification and objection confirmation; a changed upstream check invalidates later verification. Approval requires the notice checkbox and explicit clear objection status. The distinction is a simplified training workflow, not a claim about statutory procedure. Audit is append-only through exposed APIs, not tamper-proof against DB admins. Demo sessions distinguish selected roles, enforce stage-specific writes, and use a shared demonstration passphrase (not real individual identities). Demo session tokens expire; memory store is single-instance only; deploy privately until authentication, HTTPS, role-based accounts, rate limits, configurable secrets, backups, translations, and audit controls are productionized.

## Evaluation
Measure time to assemble review brief, missing evidence detection recall, officer correction rate, rate of invalid transitions, p95 response time and fallback rate. No real performance claims without study. Seed six cases including an unresolved objection and a completed example, test intake missing evidence, field completion, final approval, retry/concurrency version, unauthenticated access, invalid LLM output; compare manual baseline vs AI-assisted reviews on synthetic cases. Include reviewer explanations where AI was wrong.
## Review checklist
Trace an API decision transaction and prove invalid transitions fail. Explain why DB state is authoritative rather than graph checkpoints; evaluate whether multi-step graph is justified over a simpler function. Improve Hindi labels with actual users; verify government workflow from sources. Run end-to-end and integration tests before deployment.

## Verified test coverage
The project passed TypeScript compilation and production Vite build; 11 deterministic domain/LangGraph tests, eight mocked provider tests, four real PostgreSQL integration tests (auth, role/stage, stale/concurrent transition guards, persistent interrupt/resume and immutable final case), and full Chromium workflow from Hindi-default login through Hindi assistance and persisted English language selection, then role-based field review and approval. **Live Gemini verification (Dec 26, 2026, macOS):** On the local Apple Silicon Mac, the production build and all 23 automated tests passed (19 domain/provider tests and four real PostgreSQL integration tests). A separate, bounded end-to-end request through the actual Express API, PostgreSQL-backed LangGraph, and Gemini adapter used the free-tier Gemini 3.5 Flash-Lite model on fictional field case VR-1047. The Hindi advisory returned HTTP 200 with `mode: llm`, `provider: gemini` and schema-valid checklist advice; the human acknowledgment returned HTTP 200, both audit events persisted and the case remained in field review. Only synthetic checklist labels were sent; the temporary isolated test database was removed. The free-tier test key was read from the local clipboard into process memory only; it was not stored or committed. OpenAI and other providers remain mock-tested only. Raw historical notes and prior-language suggestions remain preserved rather than translated, as audit evidence. All records are synthetic; no public deployment is claimed.

## Second-phase quality checks
The bilingual workbench now includes a validated synthetic-case form, objection status and approval gate, filter result count, outside-filter indication, in-place error feedback, 1,000-character officer notes with count, unsaved-change browser warning, and section navigation. The previous review checkpoints do not grant decision authority; retrying the same advisory or acknowledgement now preserves one audit record for each kind. Existing databases receive an additive objection status column at start; previous checked notices do not imply clear objection status. The updated Mac-local build passed all 42 automated tests (21 domain/provider, 16 real PostgreSQL API checks, and 5 overview/onboarding unit tests), and actual Chrome workflow smoke passed at five viewport widths with intake creation, objection gating and final approval. Run `RUN_DB_TESTS=1 npm test` and `npm run test:browser` for these checks. The separate offline dataset regression passed all 25/25 synthetic fixtures (not a live model-quality measure). See the [eval README](evals/README.md) and run `node --import tsx evals/run.ts` for reproducible synthetic evaluation; the optional `--live` run may call the configured free Gemini project.

## Product overview and officer onboarding
The bilingual pre-login product overview explains the fictional case, each officer’s responsibilities, human authority and data boundaries before login. It is not an official government service. A role-specific tutorial appears on first login and can be skipped or reopened; completion is stored locally per role in the browser, not in the case record. Chrome smoke verifies navigation, first-login role guides, dismissal/reopening and the original end-to-end workflow.

## Typed boundaries
The shared Zod contracts in `server/contracts.ts` validate API request/response DTOs, persisted case and discriminated audit records, graph input and output, and model advisory payloads. The production React client parses API responses rather than casting them to trusted types. Strict TypeScript covers source, tests, demo scripts and evaluation fixtures. The LangGraph workflow uses bounded nodes with validated structured output and a human review interrupt; it deliberately has no unconstrained tool-calling node or state-changing model tool. Workflow authority stays in the backend transaction and officer role checks.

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

Gemini uses the [official OpenAI-compatible chat endpoint](https://ai.google.dev/gemini-api/docs/openai) with Bearer authentication. Google [pricing](https://ai.google.dev/gemini-api/docs/pricing#gemini-3.5-flash-lite) lists free text input/output for Gemini 3.5 Flash-Lite as of Dec 26, 2026; free quota/access depend on project/region/account, may change, and no free access is guaranteed. Free tier data may be used for product improvement; synthetic checklist labels only are sent, never actual citizen records. Missing key, quota, network or invalid response triggers visibly labeled fallback instead of blocking the workflow. Provider/model are shown on each advisory; no key is exposed. Automated OpenAI/Gemini adapter tests mock HTTP, and smoke/integration suites force mock mode, so configuring a key does not invoke inference during those suites. The separate Dec 26 live Gemini application-adapter check described above used the confirmed free-tier project; billing was not enabled. No key is stored or committed.

Output budget: `LLM_MAX_OUTPUT_TOKENS=768` by default (validated whole number 128–2048). The adapter sends OpenAI's [max_completion_tokens](https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create) or the legacy compatibility `max_tokens` field for Gemini/compatible gateways. Gemini's [compatibility docs](https://ai.google.dev/gemini-api/docs/openai) do not enumerate the token field; the live Gemini request succeeded with the configured cap, but enforcement of the cap on truncation has not been tested against the live provider. Reported over-budget or length-truncated output is rejected and falls back without retrying, or switching providers. One request per advisory and 10-second timeout bound local work; the requested cap is not an account-wide quota or guarantee of cost. Explicit provider/model-family mismatch and invalid caps fail before network.
