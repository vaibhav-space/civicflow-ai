# CivicFlow AI

[![Verification](https://github.com/vaibhav-space/civicflow-ai/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/vaibhav-space/civicflow-ai/actions/workflows/ci.yml)

**Human-in-the-loop AI case management for land inheritance workflows.**

Varasat Sahayak (वरासत सहायक) is a Hindi-first training prototype for revenue officers. An application moves through three officer roles; AI identifies evidence gaps, while only officers can change the case or issue a simulated decision.

**TypeScript · React · Express · PostgreSQL · LangGraph · Zod**

![CivicFlow AI product overview](docs/screenshots/product-overview.png)

[Watch the 81-second project walkthrough](public/media/civicflow-walkthrough.mp4). The same video is available on the app homepage.

> Built by [Vaibhav Dubey](https://github.com/vaibhav-space). Synthetic records only. No government affiliation, legal authority, or production deployment is claimed.

## Why this project?

- **Evidence and case management:** a role-aware queue, intake case creation, document checklist, notice and objection gates, versioned transitions and read-only final decisions.
- **Bounded AI assistance:** LangGraph produces a structured checklist advisory and pauses for the officer to acknowledge or dismiss it. No model-callable state-changing tools.
- **Accountability:** transactional PostgreSQL case and audit writes, idempotent advisory events, evidence invalidation when upstream checks change, and a copyable handoff summary.
- **Usability:** a bilingual product walkthrough, role-specific onboarding, responsive Hindi/English workbench, search, priority and stage filters.

## Architecture

```mermaid
flowchart LR
  U[Officer / React] -->|REST request| A[Express API]
  A -->|advisory request| G[LangGraph]
  G --> M[Mock / OpenAI / Gemini]
  G --> C[(PostgreSQL checkpoint tables)]
  G -->|structured advice / interrupt| A
  U -->|acknowledge or dismiss| A
  U -->|explicit decision + reason| A
  A -->|validated officer action| T[Domain transition rules + transaction]
  T --> P[(PostgreSQL case and audit tables)]
```

Case and audit tables are authoritative; graph checkpoints store advisory progress only. API role/stage/version checks and PostgreSQL transactions prevent unauthorized or stale writes. A returned or changed upstream check invalidates subsequent evidence; approval requires checked notice and a confirmed clear objection status. The graph can flag future evidence gaps, but only current or earlier mandatory checks block advancement.

## Try it locally

```sh
git clone https://github.com/vaibhav-space/civicflow-ai.git
cd civicflow-ai
docker compose up --build
```

Open [localhost:3001](http://localhost:3001), select **Open training demo**, then choose an officer role. The shared demo passphrase is `demo-only`. This is deliberately not production authentication.

Alternatively, with Node.js 22+ and no Docker:

```sh
npm ci
npm run build
npm run demo:local
```

The temporary PostgreSQL demo listens on loopback. Model assistance defaults to deterministic mock mode, labeled explicitly. See [provider settings and limitations](docs/technical-notes.md#model-provider-switch) to configure your own Gemini or OpenAI key locally.

## Deploy as one EasyPanel Compose service

No separate frontend, backend or database setup is needed. The Git-backed Compose service builds the React + Express app and starts a private PostgreSQL container with a named persistent volume. The multi-stage app image includes runtime dependencies only and runs as an unprivileged Node user.

1. In EasyPanel, **New Service → Compose → Git**. Use:
   - Repository URL: `https://github.com/vaibhav-space/civicflow-ai.git`
   - Branch: `main`
   - Build Path: `/`
   - Docker Compose File: `compose.easypanel.yaml`
2. In **Environment**, replace the example demo values, enable **Create .env file**, and save:

   ```dotenv
   POSTGRES_PASSWORD=<unique-random-hex-password>
   DEMO_PASSWORD=<unique-strong-demo-passphrase>
   LLM_PROVIDER=mock
   ```

   Generate two different URL-safe random values locally with `openssl rand -hex 24` (run twice). Never commit actual values. Mock mode requires no provider key or paid API. Optional: set `LLM_PROVIDER=gemini` and `GEMINI_API_KEY`, or `LLM_PROVIDER=openai` and `OPENAI_API_KEY`, in EasyPanel's environment only.
3. Deploy, wait for both services to become healthy, and configure the EasyPanel **Domain** to internal service `app`, port `3001`, HTTP internally with HTTPS at the public proxy. There are no exposed host ports and PostgreSQL is not directly reachable externally.
4. Open the domain, choose a role, and enter your configured `DEMO_PASSWORD` (replace the prefilled local demo password).

For a shared showcase, keep data fictional, use HTTPS and optionally restrict public access with EasyPanel's Basic Auth. This app uses a shared training role passphrase, not production identity. Back up the named PostgreSQL volume before changing or deleting the Compose service; recreating containers does not delete it. See [EasyPanel Compose service documentation](https://easypanel.io/docs/services/compose). The deployment package is a repository configuration; no server is deployed by adding it.

### EasyPanel App service with an existing database

If you already have a dedicated, initialized PostgreSQL database, use **New Service → App → GitHub → Dockerfile**. Set repository `vaibhav-space/civicflow-ai`, branch `main`, Build Path `/`, Dockerfile `Dockerfile`. In the App service's **Environment** editor, save these runtime variables (replace placeholders; never commit your credentials):

```dotenv
DATABASE_URL=postgres://<user>:<password>@<database-host>:<port>/<database-name>
HOST=0.0.0.0
PORT=3001
DEMO_PASSWORD=<unique-strong-passphrase>
REQUIRE_STRONG_DEMO_PASSWORD=true
LLM_PROVIDER=mock
```

If the database is empty, initialize only the dedicated database using `db/init.sql` before deploying. Save the environment and click **Deploy**, then set domain target port `3001`. The startup log prints the database host, port and name without the credentials. In production, the application refuses to start if `DATABASE_URL` is missing rather than silently trying PostgreSQL inside the app container. See [EasyPanel App service documentation](https://easypanel.io/docs/services/app#environment).

## Walk through a synthetic case

1. **Intake:** open VR-1042, request advice, acknowledge it, check relationship proof, save, enter a reason and advance.
2. **Field verification:** change roles, check the field report, save and advance.
3. **Review:** check notice and explicitly confirm no unresolved objection. Supply a reason and approve. VR-1070 demonstrates the unresolved-objection approval gate.
4. Review the read-only final record and activity history; switch Hindi/English, create another fictional case or copy its handoff summary.

![Hindi officer workbench](docs/screenshots/hindi-workbench.png)

<details><summary>More screenshots</summary>

![English workbench](docs/screenshots/english-workbench.png)

![Final decision and audit history](docs/screenshots/approved-audit.png)

![Mobile workbench](docs/screenshots/mobile-workbench.png)

</details>

## Verify the implementation

```sh
npm ci
npm run format:check
npm run build
npm run test:all
npm run eval
npm run test:browser
```

| Verification | Observed result |
| --- | --- |
| Automated regression suite | 46/46 passed: 21 domain/provider, 16 real PostgreSQL API, 5 UI component, 4 database runtime configuration tests |
| Offline fixture evaluation | 25/25 passed, including missing evidence, model protocol failures, synthetic prompt injection and immutable case state |
| Browser workflow | Three officer roles, onboarding, bilingual persistence, objection gate, approval and 5 viewport overflow checks passed |
| Actual Gemini smoke | One synthetic Hindi field advisory through Express, PostgreSQL-backed LangGraph and Gemini 3.5 Flash-Lite returned HTTP 200, schema-valid `mode: llm`; human acknowledgement persisted without changing the case stage |

The same regression and browser commands passed in a Linux cloud checkout after the formatting and documentation changes. The GitHub Actions workflow repeats the build, format, database, offline evaluation and browser checks without model credentials. The offline suite is **not** a measure of semantic/legal model accuracy. The separate actual Gemini smoke test ran on macOS on Dec 26, 2026 using the free tier. OpenAI remains mock-tested; live-model checks are optional and excluded from CI. The browser screenshots use synthetic mock cases.

## Engineering decisions and known limitations

- Only stage and missing checklist labels are sent to the provider, not citizen records or notes. Structured output validates shape, not factual truth.
- The case row lock currently spans the bounded AI request (10-second provider timeout); this serializes advisory creation and avoids duplicate events but can delay competing case edits. Production should separate model execution from the transaction and re-check version before commit.
- The role session store is in-memory and the passphrase is shared. Audit events are append-only through the exposed APIs, not tamper-proof against DB admins.
- This is a simplified training workflow, not a verified statutory procedure or production registry. Real use would require individual identity, formal authorization, deployment hardening and domain validation.

See [technical notes](docs/technical-notes.md) for setup details, provider settings, live smoke evidence and design trade-offs. See [evaluation dataset](evals/README.md) for the offline and optional live runner.
