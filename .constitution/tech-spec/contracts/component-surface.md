# Component surface

Pinned because the three adapters and the checks are built against it at the same time.

A description has these fields. Anything not listed is the owning work's to decide.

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
| `cases` | Example uses that fixture pages, pictures, and documentation are generated from |

Invariants:

- An adapter's option types are derived from `options`; an adapter can't add or rename one.
- `status` becomes released only as `architecture/containers.md` states.
