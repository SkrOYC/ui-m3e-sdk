# Component surface

Pinned because the three adapters and the checks are built against it at the same time. Fields that aren't listed are the owning work's to decide.

| Field | Meaning |
| :--- | :--- |
| `name` | The component's public name, the same in every Launch Framework |
| `options` | Each option's name, allowed values, and default |
| `attributes` | How each option appears as an attribute on the root Part |
| `rules` | Conditions that count as incorrect use, each with a report identifier and a safe default |
| `parts` | Each Part's name, its marker value, and whether the Foundation Library or the library's own behavior supplies it |
| `agent` | The actions an Operating Agent can perform |
| `forms` | The form the component takes in each Width Range, when it adapts |
| `status` | planned, preview, or released |
| `cases` | Example uses documented in the generated reference and used to guide fixture and picture coverage |

An adapter's option types are derived from `options`; an adapter can't add or rename one.

Before implementing a new family, identify its applicable current Material 3 Expressive variants, sizes, content positions, configurations, interaction states, motion, and adaptive forms. Use that scope to choose `options`, `parts`, `forms`, and representative `cases`. Confirm that the fixtures exercise the public surface in each Launch Framework. Review gaps and approved Deviations using the [fidelity review](../guidelines.md#review-material-3-expressive-fidelity).
