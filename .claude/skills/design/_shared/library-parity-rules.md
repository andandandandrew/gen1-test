# Shared Fragment: Library Parity Rules

**Library behavior noise** (when `config.componentLibrary.base !== "none"`):
When the component wraps a library primitive, some discrepancies are paradigm differences — not fixable and not bugs. Classify these as `library-behavior` and document in discrepancies:

```json
{
  "property": "<specific property>",
  "severity": "info",
  "classification": "library-behavior",
  "note": "Paradigm difference between React composition model and Figma component properties."
}
```

Common `library-behavior` items:
- Code props with no Figma equivalent (`children`, `disabled`, `className`, `ref`, `appearance`)
- Figma variant properties that map to React composition patterns (`State` → CSS pseudo-states, `Label` → `children`)
- Accessibility attributes present in code but not annotated in Figma (`role`, `aria-*`)

**Adjusted score calculation** — when computing the estimated adjusted score, exclude:
1. `css-var-limitation` discrepancies (existing)
2. `library-behavior` discrepancies (new — only when wrapping a library primitive)

**Effective passing score** — when `config.componentLibrary.base` is not `"none"`, reduce the passing threshold by the library's baseline noise:

```
effectivePassingScore = <parity.passingScore> - <parity.libraryBaselineNoise[library]>
```

Default noise values (configure in `parity.libraryBaselineNoise`):
- `base-ui`: 15
- `shadcn-ui`: 25 (estimated, pending validation)

If `parity.libraryBaselineNoise` is not configured, use the raw `<parity.passingScore>` unchanged.
