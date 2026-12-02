# Form, selection, and surface picture verification

Svelte produced the references locally in devenv. The six cases show Text Field in four Density Levels, Switch with its density and icon states, and static, clickable, and disabled Cards. The same browser project compared each Launch Framework independently against its matching committed reference.

| Project | Fixture cases | Adapter comparisons | Changed RGBA pixels |
| --- | ---: | ---: | ---: |
| Chromium | 6 | 18 | 0 |
| Firefox | 6 | 18 | 0 |
| WebKit | 6 | 18 | 0 |
| Oldest Chromium | 6 | 18 | 0 |

The normal current- and oldest-browser runs passed 678 and 226 checks respectively, locally and on GitHub Actions. Both environments completed all 72 picture comparisons. The browser checks cover strict server markup equivalence, raw accessibility trees, named Parts, region preferences, host isolation, agent actions, and touch targets at each Density Level. [Hosted verification](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/46851693120)

One earlier Chromium Web Text Field comparison differed by four pixels. Five isolated repeats and a complete rerun matched the same reference files. The SHA-256 digests stayed fixed through capture verification, the comparison runs, and the rebase.

For Text Field Parity, the fixture verifies that the inactive Web Foundation error host is hidden, boxless, and unreferenced. Separate invalid-state checks require the visible named error Part and its description in every adapter. Server markup and the browser accessibility tree are compared directly.

Real desktop Safari and oldest Firefox remain assigned to MEW-H003.
