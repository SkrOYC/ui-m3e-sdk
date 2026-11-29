# Structure

A module diagram. Boxes are boundaries in `boundaries.yaml`; rounded nodes are outside the library. Each edge carries its protocol category, and `boundaries.yaml` holds a note for each.

```mermaid
flowchart TD
    Material_Reference_sources(["Material Reference sources"]) -- "file-handoff" --> BND_01["BND-01 Reference Intake"]
    BND_01 -- "file-handoff" --> BND_02["BND-02 Theme"]
    BND_01 -- "file-handoff" --> BND_04["BND-04 Appearance"]
    BND_01 -- "file-handoff" --> BND_05["BND-05 Building Blocks"]
    BND_02 -- "other" --> BND_04
    BND_02 -- "in-process" --> BND_03["BND-03 Settings Resolution"]
    BND_02 -- "in-process" --> BND_11["BND-11 Diagnostics"]
    BND_03 -- "other" --> BND_04
    BND_03 -- "in-process" --> Foundation_Library(["Foundation Library"])
    BND_05 -- "in-process" --> BND_04
    BND_06["BND-06 Component Descriptions"] -- "in-process" --> BND_07["BND-07 Framework Adapters"]
    BND_06 -- "in-process" --> Foundation_Library
    BND_06 -- "file-handoff" --> BND_10["BND-10 Documentation"]
    BND_07 -- "in-process" --> Foundation_Library
    BND_07 -- "other" --> BND_04
    BND_07 -- "in-process" --> BND_05
    BND_07 -- "file-handoff" --> BND_09["BND-09 Symbols"]
    BND_07 -- "in-process" --> BND_11
    BND_08["BND-08 Conformance"] -- "in-process" --> BND_06
    BND_08 -- "in-process" --> BND_07
    BND_08 -- "in-process" --> BND_02
    Application_build(["Application build"]) -- "file-handoff" --> BND_09
    Application(["Application"]) -- "in-process" --> BND_07
    Application -- "in-process" --> BND_03
    Operating_Agent(["Operating Agent"]) -- "request-response" --> Application
```

## Dependency rules

- Nothing framework-neutral depends on BND-07, except BND-08, which runs its checks against it.
- BND-02 depends on no component and no Launch Framework.
- A component uses another component only through its public form, and uses BND-05 the way a team would.
- BND-04 selects Parts only by a marker the library writes, never by the Foundation Library's own part names.
- A page loads one copy of the Foundation Library.
