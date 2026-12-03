# Coding-Agent Handoff Protocol

## Before starting
- Read `README.md`, `SPEC.md`, `ROADMAP.md`, `TASKS.md`, `STATUS.md`, and the relevant ADR.
- Confirm the active branch and inspect current files.
- Select exactly one unchecked task from `TASKS.md`.

## Execution rules
- Do only the selected task.
- Keep HTML/CSS/JavaScript dependency-free and compatible with direct GitHub Pages hosting.
- Use relative paths everywhere.
- Do not add a backend, login, paid API, AI API, analytics, CDN, or framework.
- Never put a copyrighted/unlicensed book file or a personal PDF in the repository.
- Do not mark TTS or offline behavior as passing without a real-device Airplane Mode test.

## Completion report
Report:
1. Task ID and outcome.
2. Complete list of changed files.
3. Tests run and exact results.
4. iPhone/iOS/browser details for device tests (or state “not run”).
5. Known limitations and unresolved risks.
6. Commit SHA and branch.
7. The single next task.

Update `TASKS.md` and `STATUS.md` in the same change. Do not silently change a schema; update the schema and migration notes together.
