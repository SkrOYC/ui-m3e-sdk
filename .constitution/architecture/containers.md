# Structure

Boxes are boundaries in `boundaries.yaml`; rounded nodes are outside the library. An arrow points from the boundary that depends to the one it uses.

```mermaid
flowchart TD
    BND_01["BND-01 Reference Intake"] -- "file-handoff" --> Material_Reference_sources(["Material Reference sources"])
    BND_02["BND-02 Theme"] -- "file-handoff" --> BND_01
    BND_03["BND-03 Settings Resolution"] -- "in-process" --> BND_02
    BND_03 -- "in-process" --> Foundation_Library(["Foundation Library"])
    BND_04["BND-04 Appearance"] -- "file-handoff" --> BND_01
    BND_04 -- "other" --> BND_02
    BND_04 -- "other" --> BND_03
    BND_04 -- "in-process" --> BND_05["BND-05 Building Blocks"]
    BND_04 -- "other" --> BND_06["BND-06 Component Descriptions"]
    BND_05 -- "file-handoff" --> BND_01
    BND_05 -- "other" --> BND_03
    BND_07["BND-07 Framework Adapters"] -- "in-process" --> BND_06
    BND_07 -- "in-process" --> BND_12["BND-12 Component Behaviors"]
    BND_07 -- "in-process" --> BND_05
    BND_07 -- "other" --> BND_03
    BND_07 -- "file-handoff" --> BND_09["BND-09 Symbols"]
    BND_07 -- "in-process" --> BND_11["BND-11 Diagnostics"]
    BND_07 -- "in-process" --> Foundation_Library
    BND_12 -- "in-process" --> BND_06
    BND_12 -- "in-process" --> Foundation_Library
    BND_08["BND-08 Conformance"] -- "in-process" --> BND_06
    BND_08 -- "in-process" --> BND_07
    BND_08 -- "in-process" --> BND_02
    BND_09 -- "file-handoff" --> Application_build(["Application build"])
    BND_10["BND-10 Documentation"] -- "file-handoff" --> BND_06
    BND_10 -- "in-process" --> BND_07
    Application(["Application"]) -- "in-process" --> BND_07
    Application -- "in-process" --> BND_03
    Application -- "in-process" --> BND_02
    Application -- "in-process" --> BND_05
    Team_checks(["Team checks"]) -- "in-process" --> BND_08
    Operating_Agent(["Operating Agent"]) -- "request-response" --> Application
```

## Rules

- Nothing framework-neutral depends on BND-07, except BND-08 and BND-10, which run and show its output.
- BND-02 depends on no component and no Launch Framework.
- A component uses another component only through its public form, and uses BND-05 the way a team would.
- BND-04 selects Parts only by a marker the library writes, never by the Foundation Library's own part names.
- BND-04 follows Device Preferences directly in styles, so they hold when script never loads. BND-03 applies the effective settings, including overrides, saved choices, and Density Level, to each region. The page supplies direction in its markup.
- Component markup never carries Theme or settings; they live on the region. Markup prepared ahead of time is therefore valid for any person's saved choice.
- One Launch Framework has no server rendering of its own. Its adapter in BND-07 carries a server markup step, and owns the display rules for its wrapper elements and for hidden Parts.
- A description's status becomes released only after BND-08 passes the automated gates and a person approves appearance and motion.
- A page loads one copy of the library and one copy of the Foundation Library.
