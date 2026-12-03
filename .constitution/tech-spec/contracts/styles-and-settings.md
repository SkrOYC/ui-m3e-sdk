# Styles and settings

The adapters and the symbols tool write these names, and the stylesheets select them. OD-01 fixes `ui-m3e` as the library's attribute prefix.

| Name | Form | Meaning |
| :--- | :--- | :--- |
| Marker | `data-ui-m3e="<component>[-<part>]"` | On every Part and wrapper element the library owns; every selector starts with it, except the region rules ADR-0003 allows |
| Option | `data-<option>="<value>"` on the root Part | From the description's `attributes` |
| Pressed | `data-ui-m3e-pressed` | Written by script for every input (ADR-0005) |
| Foundation state | The Foundation Library's documented state attributes, such as `data-disabled` and `data-invalid` | Read, never written |
| Symbol | `data-ui-m3e-symbol="<name>"` on an empty element | The symbols tool scans for it, and for the `icon` option on components |
| Region Theme | `data-ui-m3e-theme="<name>"` | A prepared Theme |
| Region scheme | `data-ui-m3e-scheme="light\|dark\|auto"` | `auto` follows the device |
| Region contrast | `data-ui-m3e-contrast="standard\|medium\|high\|auto"` | `auto` follows the device |
| Region motion | `data-ui-m3e-motion="full\|reduced\|auto"` | `auto` follows the device |
| Region density | `data-ui-m3e-density="0\|-1\|-2\|-3"` | Density Level |
| Direction | `dir` | The page's own attribute |
| Reference values | `--md-ref-*` | Raw palette and typeface values |
| System values | `--md-sys-color-*`, `-typescale-*`, `-shape-*`, `-motion-*`, `-elevation-*`, `-state-*` | What a Theme sets |
| Component values | `--md-<component>-<property>` | Read with a fallback to a system value; never declared by the library |
