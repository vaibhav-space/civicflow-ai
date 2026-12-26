#!/usr/bin/env bash
set -euo pipefail
# Always create a fresh isolated project. Never use a developer's project or passwords.
project="civicflow-ci-$$-${RANDOM}"
export POSTGRES_PASSWORD="$(openssl rand -hex 24)"
export DEMO_PASSWORD="$(openssl rand -hex 24)"
export LLM_PROVIDER=mock
unset GEMINI_API_KEY OPENAI_API_KEY LLM_API_KEY LLM_BASE_URL LLM_MODEL LLM_MAX_OUTPUT_TOKENS
compose=(docker compose -p "$project" -f compose.easypanel.yaml)
cleanup() {
  status=$?
  if [ "$status" -ne 0 ]; then "${compose[@]}" logs --tail=50 || true; fi
  "${compose[@]}" down --volumes --remove-orphans || true
  exit "$status"
}
trap cleanup EXIT
"${compose[@]}" config --quiet
"${compose[@]}" up --build --wait --wait-timeout 180
# Verify there are no host port mappings; EasyPanel supplies the HTTPS route.
for service in app db; do
  container="$("${compose[@]}" ps -q "$service")"
  bindings="$(docker inspect --format '{{json .HostConfig.PortBindings}}' "$container")"
  case "$bindings" in null|'{}') ;; *) echo "Unexpected host port binding for $service"; exit 1;; esac
done
# Runtime image must not run as root or include development-only test tooling.
test "$("${compose[@]}" exec -T app id -u)" != "0"
"${compose[@]}" exec -T app sh -c 'test ! -d node_modules/vitest'
"${compose[@]}" exec -T app node --input-type=module - create < scripts/docker-smoke.mjs
# Recreate both containers without deleting their named DB volume.
"${compose[@]}" down
"${compose[@]}" up --wait --wait-timeout 120
"${compose[@]}" exec -T app node --input-type=module - verify < scripts/docker-smoke.mjs
echo 'Compose build, container health, protected API, mock advisory and persistent data verified.'
