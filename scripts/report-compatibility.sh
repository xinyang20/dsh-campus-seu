#!/usr/bin/env bash
set -euo pipefail
run_url="$GITHUB_SERVER_URL/$GITHUB_REPOSITORY/actions/runs/$GITHUB_RUN_ID"

open_issue() {
  local title="$1" body="$2" existing
  existing=$(gh issue list --state open --search "in:title \"$title\"" --json title --jq '.[].title')
  if ! grep -Fxq "$title" <<< "$existing"; then
    gh issue create --title "$title" --body "$body"
  fi
}

if [[ "$VERIFIED" != success ]]; then
  open_issue "DSH 兼容性检查失败" "请检查宿主安装、构建及界面测试的[运行日志]($run_url)。本次未扩大兼容范围。"
  exit 0
fi

version=$(jq -er 'last' <<< "$VERSIONS")
pnpm run check:host propose "$version"
if git diff --quiet -- package.json; then
  echo "DSH $version already covered" >> "$GITHUB_STEP_SUMMARY"
  exit 0
fi
branch="compat/dsh-$version"
title="适配 DSH $version"
body="已通过真实安装、素材认证和 Chrome 测试。请复核依赖范围与[检查记录]($run_url)，合并后按需发版。"
if [[ -n $(gh pr list --head "$branch" --state all --json number --jq '.[].number') ]]; then
  exit 0
fi
# Only stage the manifest reconstructed locally. No files from the tested host are used here.
if ! gh api "repos/$GITHUB_REPOSITORY/git/ref/heads/$branch" --silent 2>/dev/null; then
  git switch -c "$branch"
  git add package.json
  git -c user.name='github-actions[bot]' -c user.email='41898282+github-actions[bot]@users.noreply.github.com' commit -m "fix(compatibility): $title" -m "- 同步更新 DSH 与宿主 peer 范围。" -m "验证：" -m "- 真实宿主安装、认证与浏览器验证通过。"
  git -c credential.helper= -c 'credential.helper=!gh auth git-credential' push origin "HEAD:refs/heads/$branch"
fi
if ! gh pr create --base main --head "$branch" --title "$title" --body "$body"; then
  open_issue "$title" "$body [从已验证的分支创建 PR]($GITHUB_SERVER_URL/$GITHUB_REPOSITORY/compare/main...$branch?expand=1)"
fi
