#!/bin/sh
# Runs every test layer and archives the raw output for the validation report.
#
#   npm run validate:archive            # writes docs/validation/<YYYY-MM-DD>/
#
# Each step's full log is kept, plus summary.txt with the commit and pass/fail per step,
# so the numbers in docs/VALIDATION_REPORT.md can be traced to a real run. Needs Docker
# for the integration and end-to-end layers. Keeps going after a failure so one broken
# layer doesn't hide the others; exits non-zero if any step failed.
set -u
DAY="$(date +%Y-%m-%d)"
OUT="docs/validation/$DAY"
mkdir -p "$OUT"
SUMMARY="$OUT/summary.txt"
# Checked before anything is written, and ignoring docs/validation itself, so this run's
# own output never counts as an uncommitted change.
DIRTY="$(git status --porcelain --untracked-files=no -- . ':(exclude)docs/validation')"
{
  echo "WUnified validation run"
  echo "date:   $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  echo "commit: $(git rev-parse HEAD) ($(git rev-parse --abbrev-ref HEAD))"
  if [ -n "$DIRTY" ]; then
    echo "        WARNING: uncommitted changes were present; results may not match the commit"
  fi
  echo "node:   $(node --version)"
  echo
} > "$SUMMARY"

failed=0
step() {
  name="$1"; shift
  printf '%-14s ' "$name" | tee -a "$SUMMARY"
  if "$@" > "$OUT/$name.log" 2>&1; then
    echo "PASS" | tee -a "$SUMMARY"
  else
    echo "FAIL (see $name.log)" | tee -a "$SUMMARY"
    failed=1
  fi
}

step typecheck    npm run typecheck
step lint         npm run lint
step format       npm run format:check
step test-map     npm run test:check
step unit         npx jest --selectProjects unit --ci --coverage --coverageReporters=text-summary
step integration  npm run test:integration
step e2e          npm run test:e2e

# npm audit exits non-zero whenever any advisory exists, so it is recorded, not judged;
# docs/VALIDATION_REPORT.md explains each advisory.
printf '%-14s ' audit | tee -a "$SUMMARY"
npm audit --omit=dev > "$OUT/audit.log" 2>&1
echo "RECORDED ($(grep -Eo '[0-9]+ vulnerabilit[a-z]+ \(.*\)' "$OUT/audit.log" || echo 'no advisories'))" | tee -a "$SUMMARY"

# Strip terminal colour codes so the logs read cleanly on GitHub.
for log in "$OUT"/*.log; do
  sed 's/\x1b\[[0-9;]*m//g' "$log" > "$log.tmp" && mv "$log.tmp" "$log"
done
exit "$failed"
