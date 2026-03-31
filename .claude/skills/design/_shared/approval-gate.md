# Shared Fragment: Approval Gate

Standard pattern for stopping before a commit or irreversible write and waiting for user confirmation.

---

**Do not proceed to the next step without explicit user approval.**

Present the summary described in the calling workflow, then wait for the user to say "approve" or "looks good" (or equivalent) before continuing.

Do not commit, write final files, or take any further action until the user approves.

**Valid confirmation inputs:** type `approve`, `yes`, `ok`, `looks good`, or equivalent affirmative text. Submitting an empty message is not supported in the Claude Code CLI — a typed response is always required.

### Parity badge legend (for parity-related gates):

- 🟢 Score ≥ `<parity.passingScore>` — passing
- 🟡 Score ≥ 70 but below passing — review recommended
- 🔴 Score < 70 — blocking, human intervention required
