# Shared Fragment: shadcn Token Bridge

## What It Is

`shadcn-token-bridge.css` maps shadcn's CSS variable names (e.g. `--primary`, `--border`) to our design system tokens (e.g. `var(--color-base-action-primary)`). Located at `<paths.shadcnBridgeCSS>`.

## Why Bridge (Not Replace)

Our tokens remain the single source of truth. The bridge file is a thin alias layer:
- shadcn components read `var(--primary)` → resolves to `var(--color-base-action-primary)` → resolves to the actual hex value
- Dark mode works automatically: when `[data-theme="dark"]` changes our `--color-*` values, shadcn vars follow through `var()` indirection
- Only one file to maintain when mappings change

## Import Order

The bridge must be loaded **after** `design-tokens.css` and **before** any shadcn component:

```
1. design-tokens.css       — defines --color-*, --root-*
2. shadcn-token-bridge.css — maps --primary, --border, etc. → var(--color-*)
3. shadcn components       — read --primary, --border, etc.
```

In practice this means importing the bridge in the app's root CSS or layout file, right after the token import.

## Mapping Table

| shadcn Variable | Our Token | Purpose |
|----------------|-----------|---------|
| `--background` | `--color-base-bg-surface-1` | Page/app background |
| `--foreground` | `--color-base-content-default` | Default text |
| `--card` | `--color-base-bg-surface-1` | Card background |
| `--card-foreground` | `--color-base-content-default` | Card text |
| `--popover` | `--color-base-bg-surface-1` | Popover background |
| `--popover-foreground` | `--color-base-content-default` | Popover text |
| `--primary` | `--color-base-action-primary` | Primary action |
| `--primary-foreground` | `--color-inverse-content` | Text on primary |
| `--secondary` | `--color-base-bg-surface-2` | Secondary action |
| `--secondary-foreground` | `--color-base-content-default` | Text on secondary |
| `--muted` | `--color-base-bg-surface-3` | Muted background |
| `--muted-foreground` | `--color-base-content-muted` | Muted text |
| `--accent` | `--color-base-bg-surface-2` | Accent/highlight |
| `--accent-foreground` | `--color-base-content-default` | Text on accent |
| `--destructive` | `--color-status-danger` | Danger/error |
| `--destructive-foreground` | `--color-inverse-content` | Text on danger |
| `--border` | `--color-base-stroke-default` | Default borders |
| `--input` | `--color-base-stroke-default` | Input borders |
| `--ring` | `--color-focus` | Focus ring |

## When to Regenerate

After `pull-variables` changes any token names used in the mapping. The bridge file uses `var()` references, so value changes propagate automatically — only **name** changes require updating the bridge.

## Adding New Mappings

If a shadcn component uses a CSS variable not yet in the bridge (e.g. a new shadcn release adds `--sidebar-*`), add the mapping to the bridge file. Follow the pattern: shadcn var name → closest semantic token from our system.
