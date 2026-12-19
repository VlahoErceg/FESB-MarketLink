# FESB-MarketLink project instructions

## Git and pull request workflow

- Never work directly on `main`.
- At the start of every task, run `git branch --show-current` and `git status` before editing anything.
- Use a separate task branch for each issue or task. Reuse an existing branch for that same task when appropriate. Name issue branches with the matching pattern, such as `feature/issue-12-api-structure`, `feature/issue-11-seed-data`, or `feature/issue-6-user-registration`. For tasks without an issue number, use a short descriptive name, such as `bugfix/short-problem-description` or `feature/short-task-description`.
- If currently on `main`, create and switch to the task branch before making changes.
- Preserve existing local changes. Never discard or overwrite unrelated work; keep it out of the task commit and pull request.
- After implementation, run relevant tests, lint, and build checks. Review `git diff` and check for unrelated changes and secrets before committing.
- If there are task changes and the relevant checks pass, make a meaningful commit, push only the task branch, and create a pull request targeting `main`. Use a draft pull request while implementation is not fully verified. Never push directly to `main` or merge a pull request automatically.
- Pull request descriptions must state what changed, which files changed, check results, known issues, and the related GitHub issue. Use `Closes #<number>` when the task completes that issue.
- If relevant checks fail, do not report the task as complete; report the failure. If there are no task changes, do not create an empty commit or pull request.
- Keep each issue in its own pull request. At the end of each task, report the active branch and Git status, and provide the pull request URL when one was created.
