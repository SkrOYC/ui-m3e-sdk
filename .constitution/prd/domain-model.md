# Domain model

A sketch of the concepts in the problem space and how they relate. It shows no packages, processes or files.

```mermaid
erDiagram
    MATERIAL_REFERENCE ||--o{ COMPONENT_FAMILY : defines
    MATERIAL_REFERENCE ||--o{ DEVIATION : "is departed from by"
    TIER ||--o{ COMPONENT_FAMILY : orders
    STATUS_TABLE ||--o{ COMPONENT_FAMILY : "reports status of"
    COMPONENT_FAMILY ||--o{ COMPONENT : contains
    FOUNDATION_LIBRARY ||--o{ EXTENSION : provides
    COMPONENT ||--o{ PART : "is composed of"
    COMPONENT }o--|| THEME : follows
    EXTENSION }o--|| THEME : follows
    COMPONENT }o--o{ RELEASE_GATE : "must pass"
    RELEASE_GATE }o--o{ LAUNCH_FRAMEWORK : "is checked in each"
    THEME ||--o{ COLOR_ROLE : assigns
    SOURCE_COLOR }o--o{ THEME : "generates colors of"
    THEME ||--|| MOTION_SCHEME : selects
    THEME ||--|| TYPE_SCALE : sets
    THEME ||--|| SHAPE_SCALE : sets
    DENSITY_LEVEL }o--o{ COMPONENT : resizes
    WIDTH_RANGE }o--o{ COMPONENT : "changes form of"
    PAGE_SCAFFOLD }o--o{ WIDTH_RANGE : "arranges panes by"
    DEVICE_PREFERENCE }o--o{ THEME : "selects scheme and contrast of"
    DEVICE_PREFERENCE }o--o{ MOTION_SCHEME : "can reduce"
    OPERATING_AGENT }o--o{ COMPONENT : "finds, reads, operates"
    RELEASE ||--|| MATERIAL_REFERENCE : names
    RELEASE ||--|| FOUNDATION_LIBRARY : "names one version of"
    RELEASE ||--o{ COMPONENT : ships
```

## Lifecycles

- **Component Family:** planned, then preview (usable, not every Release Gate passed), then released (every Release Gate passed in every Launch Framework). A released family can return to preview only through a published breaking-change note.
- **Theme:** defined (from Source Colors, explicit Color Role values, or both), checked (contrast failures reported, values never altered), prepared ahead of use, then applied; an application may switch among prepared Themes or apply one created while running.
- **Deviation:** identified when the reference cannot or should not be matched, published with its reason, and removed when a later Material Reference or browser capability makes it unnecessary.
- **Material Reference:** pinned for a release; a newer reference is reviewed and adopted in a later release with notes on what changes visually.
