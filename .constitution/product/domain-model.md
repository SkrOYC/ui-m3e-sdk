# Domain model

```mermaid
erDiagram
    MATERIAL_REFERENCE ||--o{ COMPONENT_FAMILY : defines
    MATERIAL_REFERENCE ||--o{ DEVIATION : "is departed from by"
    TIER ||--o{ COMPONENT_FAMILY : orders
    TIER ||--o{ EXTENSION : orders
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
    THEME }o--|| MOTION_SCHEME : selects
    THEME }o--|| TYPE_SCALE : sets
    THEME }o--|| SHAPE_SCALE : sets
    DENSITY_LEVEL }o--o{ COMPONENT : resizes
    WIDTH_RANGE }o--o{ COMPONENT : "changes form of"
    PAGE_SCAFFOLD }o--o{ WIDTH_RANGE : "arranges panes by"
    DEVICE_PREFERENCE }o--o{ THEME : "selects scheme and contrast of"
    DEVICE_PREFERENCE }o--o{ MOTION_SCHEME : "can reduce"
    OPERATING_AGENT }o--o{ COMPONENT : "finds, reads, operates"
    RELEASE }o--|| MATERIAL_REFERENCE : names
    RELEASE }o--|| FOUNDATION_LIBRARY : "names one version of"
    RELEASE ||--o{ COMPONENT : ships
```

## Lifecycles

- **Component Family:** planned, then preview, then released.
- **Deviation:** identified when the reference can't or shouldn't be matched, published with its reason, and removed when a later Material Reference or browser capability makes it unnecessary.
