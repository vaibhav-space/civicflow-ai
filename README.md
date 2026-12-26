# Varasat Sahayak
Synthetic training records only. Not government software, legal advice, or an official title registry.

## Purpose
A revenue worker needs a simple queue and evidence review for a fictional succession application. Design inspired by [UP inheritance application procedure](https://vaad.up.gov.in/pdf/gen_inst.pdf) and [official mutation process report](https://www.lbsnaa.gov.in/storage/uploads/pdf_data/1756966660_Uttar%20Pradesh%20Report.pdf). Actual requirements and jurisdiction may differ, and human field/administrative review is mandatory; this is a simplified demo.

## Run
Docker Compose: `docker compose up --build`, visit http://localhost:3001, demo passphrase `demo-only`. For local hot reload: `docker compose up -d db`, `npm install`, `npm run dev`, visit the Vite URL. To reset synthetic records: `docker compose down -v` (deletes only demo data). `npm test`, `npm run build`.

Without model credentials assistance is visibly labeled "mock-rule-based". To enable an actual model, configure LLM_API_KEY, LLM_MODEL and optional LLM_BASE_URL in .env; do not add secrets to git. Only stage and missing checklist labels are sent, never names or real documents. Failure/invalid output falls back. No LLM decides or mutates a case.

## Design
Vite React TypeScript conventions inspired by the [MIT Vite scaffold](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts). React → Express authenticated REST → PostgreSQL with row-lock transaction and optimistic version. LangGraph.js check → assist graph; schema validates generated advisory output. Three user-driven stages: intake evidence, field verification, final review including notice/objection check; each stage permits specific officer decisions; approval requires all evidence, return and rejection labeled with reasons. LangGraph uses PostgreSQL checkpoints per case/version/stage/language and interrupts after generating advisory output. The officer may acknowledge or dismiss it; official transitions are still performed only by a separate validated REST endpoint. DB events record AI and officer actions. Review acknowledgements do not prove evidence or authorize official decisions. A model never receives DB tools. Priority derives from age and missing checklist counts (demonstration heuristic, not legal priority). Audit is append-only through exposed APIs, not tamper-proof against DB admins. Demo session tokens expire; memory store is single-instance only; deploy privately until authentication, HTTPS, role-based accounts, rate limits, configurable secrets, backups, translations, and audit controls are productionized.

## Evaluation
Measure time to assemble review brief, missing evidence detection recall, officer correction rate, rate of invalid transitions, p95 response time and fallback rate. No real performance claims without study. Seed four cases, test intake missing evidence, field completion, final approval, retry/concurrency version, unauthenticated access, invalid LLM output; compare manual baseline vs AI-assisted reviews on synthetic cases. Include reviewer explanations where AI was wrong. 
## Review checklist
Trace an API decision transaction and prove invalid transitions fail. Explain why DB state is authoritative rather than graph checkpoints; evaluate whether multi-step graph is justified over a simpler function. Improve Hindi labels with actual users; verify government workflow from sources. Run end-to-end and integration tests before deployment.
