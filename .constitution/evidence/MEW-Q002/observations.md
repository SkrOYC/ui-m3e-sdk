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
