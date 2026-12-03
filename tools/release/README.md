# Release evidence

`pnpm release:check` checks workspace versions, pending Changesets, the verified Foundation Library and Material Reference pair, and release evidence for each description marked `released`. CI runs it after the automated gates. Preview descriptions can have open coverage gaps.

The Foundation check requires the core and three adapter entries in the default catalog, and their installed copies in the packages and conformance workspace, to match the verified version. Published peer ranges remain compatible ranges.

For a promotion, place `promotions/<description-name>.json` here and include the following fields.

| Field | Required evidence |
| --- | --- |
| `coverage` | `complete` when the review verifies full applicable coverage. |
| `gaps` | An empty array when all applicable coverage has been verified. |
| `review` | The repository-relative path of the family's coverage review under `reference/reviews/`, including any approved Deviations. |
| `foundation`, `materialCommit`, `materialDate` | The values in `verified-pins.json` that the reviewed family used. |
| `gates.passingRun` | A successful GitHub Actions run for the family's automated Release Gates. |
| `gates.react`, `gates.svelte`, `gates.web` | `passed` for each Launch Framework when the run passes its automated gates. |
| `ownerReview.approvedBy`, `ownerReview.date` | The owner's name and the approval date in YYYY-MM-DD format. |
| `ownerReview.appearance`, `ownerReview.motion` | `approved` when the owner has reviewed the family against the Material Reference. |
| `ownerReview.keyboard`, `ownerReview.screenReader` | `passed` after each human review. |

The promotion commit names the passing run, the completed family coverage review, and the owner's approval of appearance and motion. The checker validates the recorded evidence and the current pins. The reviewers confirm the underlying results and approval.
