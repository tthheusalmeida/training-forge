#!/usr/bin/env bash
# Sobe um servidor estático por porta, roda as suítes de ponta a ponta e encerra só o que iniciou.
# Uso: tests/run-e2e.sh [nome ...]   (sem argumentos roda todas)
# Variáveis: PYTHON (padrão python3), FORJA_CHROME (caminho do Chrome).
cd "$(dirname "$0")/.." || exit 1
PYTHON="${PYTHON:-python3}"
export PYTHONUTF8=1

suites=("$@")
if [ ${#suites[@]} -eq 0 ]; then
  suites=()
  for file in tests/e2e*.py; do suites+=("$(basename "$file" .py)"); done
fi

server_pids=()
stop_servers() {
  for pid in "${server_pids[@]}"; do kill "$pid" 2>/dev/null; done
}
trap stop_servers EXIT

for port in 8126 8128 8131 8135 8140; do
  "$PYTHON" -m http.server "$port" --bind 127.0.0.1 --directory app >/dev/null 2>&1 &
  server_pids+=("$!")
done
sleep 2

log_directory="shots/logs"
mkdir -p "$log_directory"
failed=0
for suite in "${suites[@]}"; do
  arguments=()
  # a e2e6 repete as suítes antigas por conta própria; aqui cada uma roda só uma vez
  [ "$suite" = e2e6 ] && arguments=(--skip-old)
  "$PYTHON" "tests/$suite.py" "${arguments[@]}" >"$log_directory/$suite.log" 2>&1
  status=$?
  failures=$(grep -cE '^ *FAIL' "$log_directory/$suite.log")
  passes=$(grep -cE '^ *OK ' "$log_directory/$suite.log")
  echo "$suite: saída=$status ok=$passes falhas=$failures"
  if [ "$status" -ne 0 ] || [ "$failures" -ne 0 ]; then failed=1; fi
done
exit $failed
