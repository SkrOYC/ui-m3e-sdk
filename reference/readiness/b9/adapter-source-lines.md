# Adapter source line counts

Recorded at revision `87c342a53bf8c13d677c0dc1bb7f6bf82b69d654` on 2026-12-16. The count covers tracked `.ts`, `.tsx`, and `.svelte` files under each adapter's `src` directory and excludes test files matching `.test.*` or `.spec.*`. Count lines with `wc -l`; the totals are implementation source lines, not minified or shipped artifact sizes.

Exact command:

```sh
for package in react svelte web; do printf '%s ' "$package"; git ls-files "packages/$package/src/**" | grep -E '\.(ts|tsx|svelte)$' | grep -v -E '\.(test|spec)\.(ts|tsx|svelte)$' | xargs wc -l | tail -n 1; done
```

## Totals

| Adapter               | Counted files | Lines |
| --------------------- | ------------: | ----: |
| `packages/react/src`  |            11 |  1629 |
| `packages/svelte/src` |            25 |  1303 |
| `packages/web/src`    |            27 |  4353 |

## Command output

```text

[react]
  125 packages/react/src/button/control.tsx
   66 packages/react/src/button/index.tsx
   63 packages/react/src/card/index.tsx
  351 packages/react/src/dialog/index.tsx
   52 packages/react/src/icon-button/index.tsx
   37 packages/react/src/index.ts
   35 packages/react/src/loading-indicator/index.tsx
  270 packages/react/src/menu/index.tsx
  114 packages/react/src/navigation/index.tsx
  112 packages/react/src/switch/index.tsx
  404 packages/react/src/text-field/text-field.tsx
 1629 total

[svelte]
   47 packages/svelte/src/button/button.svelte
   15 packages/svelte/src/button/control-props.ts
   74 packages/svelte/src/button/control.svelte
    2 packages/svelte/src/button/index.ts
   49 packages/svelte/src/card/card.svelte
   18 packages/svelte/src/card/index.ts
   37 packages/svelte/src/dialog/action.svelte
   32 packages/svelte/src/dialog/actions.svelte
   37 packages/svelte/src/dialog/body.svelte
  144 packages/svelte/src/dialog/dialog.svelte
   37 packages/svelte/src/dialog/headline.svelte
   28 packages/svelte/src/dialog/index.ts
   31 packages/svelte/src/icon-button/icon-button.svelte
    2 packages/svelte/src/icon-button/index.ts
   32 packages/svelte/src/index.ts
   18 packages/svelte/src/loading-indicator/index.ts
   35 packages/svelte/src/loading-indicator/loading-indicator.svelte
   24 packages/svelte/src/menu/index.ts
  227 packages/svelte/src/menu/menu.svelte
   18 packages/svelte/src/navigation/index.ts
   63 packages/svelte/src/navigation/navigation.svelte
   18 packages/svelte/src/switch/index.ts
   75 packages/svelte/src/switch/switch.svelte
    2 packages/svelte/src/text-field/index.ts
  238 packages/svelte/src/text-field/text-field.svelte
 1303 total

[web]
   261 packages/web/src/button/control.ts
   141 packages/web/src/button/fill.ts
    19 packages/web/src/button/index.ts
     3 packages/web/src/button/prepared.ts
   139 packages/web/src/card/index.ts
    80 packages/web/src/card/server.ts
   347 packages/web/src/dialog/fill.ts
    65 packages/web/src/dialog/index.ts
   320 packages/web/src/dialog/server.ts
    15 packages/web/src/icon-button/index.ts
    44 packages/web/src/index.ts
    49 packages/web/src/loading-indicator/index.ts
    54 packages/web/src/loading-indicator/server.ts
   404 packages/web/src/menu/fill.ts
    56 packages/web/src/menu/index.ts
   393 packages/web/src/menu/server.ts
   151 packages/web/src/navigation/index.ts
   178 packages/web/src/navigation/server.ts
   236 packages/web/src/server/buttons.ts
     5 packages/web/src/server/foundation.ts
    31 packages/web/src/server/index.ts
    92 packages/web/src/server/markup.ts
   207 packages/web/src/switch/index.ts
   152 packages/web/src/switch/server.ts
     3 packages/web/src/text-field/index.ts
   421 packages/web/src/text-field/server.ts
   487 packages/web/src/text-field/text-field.ts
  4353 total
```
