#!/usr/bin/env bash
# scripts/setup-branch-protection.sh
#
# Enforces branch protection on `main` so the three security CI jobs
# (npm-audit, snyk, trivy) must all pass before any PR can merge.
#
# Prerequisites:
#   - gh CLI authenticated with repo admin rights
#   - GITHUB_REPO set, or passed as first argument (owner/repo)
#
# Usage:
#   GITHUB_REPO=AiOT-TriTDD/btqn-museum bash scripts/setup-branch-protection.sh
#   bash scripts/setup-branch-protection.sh AiOT-TriTDD/btqn-museum

set -euo pipefail

REPO="${1:-${GITHUB_REPO:-}}"

if [[ -z "$REPO" ]]; then
  echo "ERROR: Provide repo as arg or set GITHUB_REPO=owner/repo" >&2
  exit 1
fi

echo "Configuring branch protection for main → $REPO"

gh api \
  --method PUT \
  -H "Accept: application/vnd.github+json" \
  "/repos/$REPO/branches/main/protection" \
  --input - <<'JSON'
{
  "required_status_checks": {
    "strict": true,
    "contexts": [
      "npm audit (critical gate)",
      "Snyk OSS scan (critical gate)",
      "Trivy filesystem scan (critical gate)"
    ]
  },
  "enforce_admins": true,
  "required_pull_request_reviews": {
    "dismiss_stale_reviews": true,
    "require_code_owner_reviews": false,
    "required_approving_review_count": 1
  },
  "restrictions": null,
  "allow_force_pushes": false,
  "allow_deletions": false,
  "block_creations": false,
  "required_conversation_resolution": true
}
JSON

echo "Branch protection applied. Required checks:"
echo "  ✓ npm audit (critical gate)"
echo "  ✓ Snyk OSS scan (critical gate)"
echo "  ✓ Trivy filesystem scan (critical gate)"
echo ""
echo "Next: Set SNYK_TOKEN secret if not already done:"
echo "  gh secret set SNYK_TOKEN --body '<token>' --repo $REPO"
echo "  Obtain token: https://app.snyk.io/account → API Token"
