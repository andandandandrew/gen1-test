# Shared Fragment: Token Value Fetch

Fetch all token values from Figma for the current session.

---

## Bulk-Fetch Mode

**If token values are provided in subagent context (bulk-fetch mode):** Use the provided values directly. Print: "Using provided token values (bulk-fetch mode)."

Proceed to the next step.

---

## Standard Fetch

Call:
```
figma_get_token_values()
```

Parse the response to extract token values organized by collection and mode.

If the response is empty or missing expected collections, warn but continue — some components may not use tokens from all collections.
