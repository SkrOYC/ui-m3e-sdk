# MEW-Q002 workflow retirement

[Run 52419641608](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52419641608) verified the two cases carried by the old workflow, Button and Loading Indicator, on native desktop Safari 27.2 and Firefox 128.0. All three adapters passed. The [MEW-Q001 record](../MEW-Q001/observations.md) distinguishes the original Menu geometry check from proof of reachability.

## Original retirement at `9adf14112557bf66b6ffa21c588ab00798b0ffbd`

| Check | Observation |
| --- | --- |
| `git ls-files .github/workflows` | The tracked workflows were browser verification, CI, Pages, Release and upstream watch. Commit `02ec78b` removed `browser-coverage-probe.yml`. |
| `grep -l conformance:cloud .github/workflows/*.yml` | Only `.github/workflows/browser-verification.yml` matched. |
| [Cloud README](../../../conformance/cloud/README.md) | Commit `02ec78b` linked the [archived EPIC-L tickets](../../tasks/completed/EPIC-L-actions-browser-probe.yaml). Commit `1a7ba52` corrected the triggers. |
| Technical references | Commit `e2b0481` updated ADR-0008, the guidelines and the stack. Commit `9adf141` corrected the trigger list in ADR-0008 alone. |
| Historical records | The spike, EPIC-L archive, earlier reconciliation reports and changelog history were unchanged. |
| Constitution validation | Zero errors, zero warnings and 23 informational findings. |

## Verification after the expanded desktop runs

At `b945ffd552b9e9d60526bd40a3ce1f2cb204122a` the tracked-workflow inventory and the sole `conformance:cloud` match were unchanged. The active README still resolves to the archived EPIC-L tickets. ADR-0008, the guidelines and the stack cite the expanded workflow and its measurements. The launch script owns the checked geckodriver download. The historical spike, EPIC-L archive and original reconciliation reports have no changes. Validation reported zero errors and zero warnings.

[Run 52525155027](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52525155027) at `b0bebce03cd054422b7cd7a8cec6c09409b5712e` passed all 91 desktop checks after the experimental simulator option was removed. The workflow still covers native desktop Safari and the Firefox mainline floor.

At `c65d3ad1e4f0dea69c18c3644a8dbc7145076d52`, the inventory still contained five workflows. Only `browser-verification.yml` called `conformance:cloud`. The archived link resolved, and each of the four current technical references cited the replacement. The historical reports, completed tickets and changelogs were unchanged from `077e715`. Constitution validation reported zero errors and warnings. [Run 52537656220](https://github.com/SkrOYC/ui-m3e-sdk/actions/runs/52537656220) passed all 91 checks, including the original Button and Loading Indicator cases.

The [desktop runs](../MEW-Q001/observations.md#integrated-desktop-verification) at `d05a55a` and `f5ce692` passed the same 91 checks after the frame load and initial Menu scroll corrections. The workflow inventory and retirement references were unchanged.
