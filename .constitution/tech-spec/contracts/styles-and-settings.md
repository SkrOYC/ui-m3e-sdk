# Styles and settings

Pinned because the adapters and the symbols tool write these names and the stylesheets select them. `<prefix>` waits on OD-01. Names beyond the `--md-` ones are the designers' proposal, not a ruling.

| Name | Form | Meaning |
| :--- | :--- | :--- |
| Marker | `data-<prefix>="<component>[-<part>]"` | On every Part and wrapper element the library owns; every selector starts with it |
| Option | `data-<option>="<value>"` on the root Part | From the description's `attributes` |
| Pressed | `data-<prefix>-pressed` | Written by script for every input (ADR-0005) |
| Foundation state | The Foundation Library's documented state attributes, such as `data-disabled` and `data-invalid` | Read, never written |
| Symbol | `data-<prefix>-symbol="<name>"` on an empty element | The symbols tool scans for it, and for the `icon` option on components |
| Region Theme | `data-<prefix>-theme="<name>"` | A prepared Theme |
| Region scheme | `data-<prefix>-scheme="light\|dark\|auto"` | `auto` follows the device |
| Region contrast | `data-<prefix>-contrast="standard\|medium\|high\|auto"` | `auto` follows the device |
| Region motion | `data-<prefix>-motion="full\|reduced\|auto"` | `auto` follows the device |
| Region density | `data-<prefix>-density="0\|-1\|-2\|-3"` | Density Level |
| Direction | `dir` | The page's own attribute |
| Reference values | `--md-ref-*` | Raw palette and typeface values |
| System values | `--md-sys-color-*`, `-typescale-*`, `-shape-*`, `-motion-*`, `-elevation-*`, `-state-*` | What a Theme sets |
| Component values | `--md-<component>-<property>` | Read with a fallback to a system value; never declared by the library |
