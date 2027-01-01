#!/usr/bin/env bash
# Waits until the bots and CI have reported on a pull request's head commit.
# Usage: wait-for-bots.sh <pr-number> [timeout-seconds] [poll-seconds]
# Exit 0: everything has reported (passing or not; read it with bot-findings.sh). Prints the head
# commit it waited on.
# Exit 1: timed out; prints what is still missing.
# Exit 2: the timeout is not a whole number of seconds, or has more than 6 digits.
set -euo pipefail

pr="${1:?usage: wait-for-bots.sh <pr-number> [timeout-seconds] [poll-seconds]}"
# SKILL.md gives the call 600 seconds. The default leaves room for two more intervals after the
# last check before the deadline, the second one for the extra poll, and for 30 seconds of GitHub
# reads in each. A poll normally takes about 5; if GitHub is much slower, the shell may end the call
# before the list of what is missing is printed.
timeout="${2:-480}"
interval="${3:-30}"
reviewers_file="$(dirname "$0")/reviewers.txt"

if [[ ! "$timeout" =~ ^[0-9]{1,6}$ ]]; then
  echo "timeout-seconds must be a whole number of at most 6 digits, not '$timeout'." >&2
  exit 2
fi
# Without the base, bash reads a leading zero as octal and fails on 08.
timeout=$((10#$timeout))

# Prints "true" when reviewers.txt lists the bot, for use as a jq argument.
uses() {
  local bot="$1"
  if grep -qx "$bot" "$reviewers_file"; then echo true; else echo false; fi
}
qodo="$(uses qodo)"
sonarcloud="$(uses sonarcloud)"
gitguardian="$(uses gitguardian)"

# Prints one line per thing still missing for the commit $1, and nothing when all is in.
missing() {
  local sha="$1" current comments workflows runs statuses
  comments="$(gh api --paginate "repos/{owner}/{repo}/issues/$pr/comments")" || return 1
  workflows="$(gh api --paginate "repos/{owner}/{repo}/actions/runs?head_sha=$sha")" || return 1
  runs="$(gh api --paginate "repos/{owner}/{repo}/commits/$sha/check-runs")" || return 1
  statuses="$(gh api --paginate "repos/{owner}/{repo}/commits/$sha/statuses")" || return 1

  # Pipe the responses to jq: in Git Bash a here-string just over 64 KB hangs.

  # Qodo edits its comments in place and may not review a follow-up push again: "Review updated
  # until" then stays on the old commit, and only the summary's "Assessed commit" moves. A bare
  # link to the head is not enough, since finding updates carry one too. Both can be in place while
  # a review is still running; a separate "busy" comment says so until the findings are posted.
  # Match its heading only: a finished review can quote the phrase.
  printf '%s\n' "$comments" | jq -rs --arg sha "$sha" --argjson qodo "$qodo" '
    select($qodo)
    | [add // [] | .[] | select(.user.type == "Bot" and (.user.login | test("qodo"; "i"))) | .body] as $bodies
    | (if any($bodies[]; test("Assessed commit <a href=\"[^\"]*/commit/" + $sha)) then empty
        else "Qodo assessment of \($sha)" end),
      (if any($bodies[]; contains("Code Review by Qodo")) then empty else "Qodo code review" end),
      (if any($bodies[]; test("^\\s*<h3>Qodo is busy working")) then "Qodo review still running" else empty end)
  ' || return 1

  # A job that waits on another has no check run until its turn, so the check runs alone can all
  # be complete between two jobs. The workflow run stays open until its last job is done.
  printf '%s\n' "$workflows" | jq -rs '
    [.[].workflow_runs[]] as $workflows
    | (select($workflows == []) | "no workflow run has started"),
      ($workflows[] | select(.status != "completed") | "workflow \(.name): \(.status)")
  ' || return 1

  # SonarCloud posts no check at all when sonarqube-analysis is skipped.
  printf '%s\n' "$runs" | jq -rs --argjson sonarcloud "$sonarcloud" --argjson gitguardian "$gitguardian" '
    [.[].check_runs[]] as $runs
    | ($runs[] | select(.status != "completed") | "check \(.name): \(.status)"),
      ((if $gitguardian then "GitGuardian Security Checks" else empty end),
        (if $sonarcloud then "sonarqube-analysis" else empty end)
        | . as $name
        | select(all($runs[]; .name != $name)) | "check \($name): not started"),
      (select($sonarcloud
          and any($runs[]; .name == "sonarqube-analysis" and .conclusion == "success")
          and all($runs[]; .name != "SonarCloud Code Analysis"))
        | "check SonarCloud Code Analysis: not started")
  ' || return 1

  printf '%s\n' "$statuses" | jq -rs 'add // [] | group_by(.context) | map(max_by(.updated_at)) | .[]
    | select(.state == "pending") | "status \(.context): pending"' || return 1

  # A push during the reads above would turn them into an all-clear for the old commit.
  current="$(gh api "repos/{owner}/{repo}/pulls/$pr" --jq .head.sha)" || return 1
  if [[ "$current" != "$sha" ]]; then
    echo "head moved to $current"
  fi
}

# Qodo updates its summary shortly before it posts the busy comment, so one all-clear can fall in
# between. Two in a row for the same commit narrow that gap; they do not close it. When the first
# one comes at the timeout, one extra poll is allowed to confirm it.
ready_sha=""
extra_poll_used=false
SECONDS=0
while true; do
  if sha="$(gh api "repos/{owner}/{repo}/pulls/$pr" --jq .head.sha)" && left="$(missing "$sha")"; then
    if [[ -n "$left" ]]; then
      ready_sha=""
    elif [[ "$sha" == "$ready_sha" ]]; then
      echo "Everything has reported on PR $pr at $sha after ${SECONDS}s."
      exit 0
    else
      ready_sha="$sha"
      left="a second all-clear in a row"
    fi
  else
    ready_sha=""
    left="a GitHub read failed (see the error above)"
  fi
  if [[ "$SECONDS" -ge "$timeout" && -n "$ready_sha" && "$extra_poll_used" == false ]]; then
    extra_poll_used=true
  elif [[ "$SECONDS" -ge "$timeout" ]]; then
    printf 'Timed out after %ss. Still missing:\n%s\n' "$SECONDS" "$left" >&2
    printf 'If this repo does not use one of these bots, remove it from %s.\n' "$reviewers_file" >&2
    exit 1
  fi
  sleep "$interval"
done
