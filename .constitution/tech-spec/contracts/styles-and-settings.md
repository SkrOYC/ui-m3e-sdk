# Styles and settings

Pinned because the adapters write these names and the stylesheets select them.

| Name | Form | Meaning |
| :--- | :--- | :--- |
| Marker | `data-<prefix>="<component>[-<part>]"` | Written on every Part the library owns; every selector starts with it |
| Option attributes | `data-<option>="<value>"` on the root Part | From the description's `attributes` |
| Region attributes | Theme, scheme, contrast, motion, and density attributes, and `dir` | The effective settings; each region writes all of them |
| Reference values | `--md-ref-*` | Raw palette and typeface values |
| System values | `--md-sys-color-*`, `--md-sys-typescale-*`, `--md-sys-shape-*`, `--md-sys-motion-*` | What a Theme sets |
| Component values | `--md-<component>-<property>` | Read with a fallback to a system value; never declared by the library |

`<prefix>` waits for OD-01. Invariants: no selector uses the Foundation Library's own part names, and component markup never carries Theme or settings.
