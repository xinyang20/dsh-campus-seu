#!/usr/bin/env bash
set -euo pipefail
run_url="$GITHUB_SERVER_URL/$GITHUB_REPOSITORY/actions/runs/$GITHUB_RUN_ID"
# Only the report job receives write access. Treat job names and logs as data.
issues=$(gh issue list --state open --limit 500 --json number,title)
jobs=$(gh api --paginate "repos/$GITHUB_REPOSITORY/actions/runs/$GITHUB_RUN_ID/jobs?per_page=100" --jq '.jobs[] | [.name,.conclusion,.id] | @tsv')
while IFS=$'\t' read -r job result id; do
  if [[ "$job" == discover ]]; then
    host=discovery
  elif [[ "$job" =~ ^verify\ ([0-9]+\.[0-9]+\.[0-9]+(-(alpha|beta|rc)\.[0-9]+)?)$ ]]; then
    host=${BASH_REMATCH[1]}
  else
    continue
  fi
  prefix="[dsh-campus-seu][$SOURCE][DSH $host]"
  body="$prefix $VERSION · [查看本次检查]($run_url/job/$id)"
  if [[ "$result" == success ]]; then
    while read -r issue; do
      [[ -z "$issue" ]] || gh issue close "$issue" --comment "复测通过。$body"
    done < <(jq -r --arg p "$prefix " '.[] | select(.title | startswith($p)) | .number' <<< "$issues")
  elif [[ "$result" == failure || "$result" == timed_out ]]; then
    category="安装或功能验证"
    logs=$(gh run view "$GITHUB_RUN_ID" --job "$id" --log-failed 2>/dev/null || true)
    if grep -Eqi 'ENOTFOUND|ETIMEDOUT|ECONNRESET|EAI_AGAIN|ERR_PNPM_FETCH|fetch failed|registry returned|curl: .*404' <<< "$logs"; then
      category="网络或注册表"
    elif grep -Eqi 'requires Node|Cordis peer mismatch|ERR_PNPM_PEER_DEP_ISSUES|ERR_DLOPEN_FAILED' <<< "$logs"; then
      category="运行时或依赖"
    fi
    title="$prefix $category"
    issue=$(jq -r --arg title "$title" '.[] | select(.title == $title) | .number' <<< "$issues" | head -1)
    if [[ -n "$issue" ]]; then gh issue comment "$issue" --body "$body"
    else gh issue create --title "$title" --body "$body"; fi
  fi
done <<< "$jobs"
