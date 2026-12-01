# Shape vector schema

`reference/shapes/generated` holds deterministic golden vectors produced by compiling and running the pinned upstream Kotlin sources on the devenv JVM. The generated files contain no timestamps, absolute paths, downloaded archives, or compiled classes.

All vector artifacts use `formatVersion: 1`. JSON object members and array entries are emitted in the fixed order documented here; the byte-for-byte intake check also detects formatting-only drift. Numbers in `shapes.json` and `morphs.json` are IEEE-754 binary32 values serialized with Kotlin `Float.toString()`, producing the shortest decimal representation that round-trips to the same binary32 value. JSON consumers normally read them as binary64 numbers; comparison tolerance belongs to the consumer, not to this golden format.

## `index.json`

A manifest containing:

- `artifacts`: the four generated artifact names in stable order.
- `counts`: upstream source-file, download, shape, cubic, morph-sequence, morph-pair, progress-sample, and morph-sample counts.
- `inputs`: the pinned Compose Material3 commit, the graphics-shapes 1.0.1 coordinate, and the MaterialShapes/LoadingIndicator source hashes.
- `morphCoverage`: the fixed shape sequences extracted from the pinned `LoadingIndicator.kt`.
- `numberSerialization` and `progressSamples`: the vector encoding contract.
- `schema`: `reference/shapes/schema.md`.

## `shapes.json`

Top level:

- `formatVersion`
- `numberSerialization`
- `shapes`

`shapes` contains every public `RoundedPolygon` property declared by the pinned `MaterialShapes` companion object. Entries use the source declaration order. The runner also reflects over the companion object's public zero-argument `RoundedPolygon` getters and fails if that reflected set differs from the explicit set, so a pinned-source coverage omission cannot go unnoticed.

Each shape entry contains:

- `name`: the public property name, such as `Circle`.
- `normalizedCenter`: `{ "x", "y" }`, the upstream `centerX`/`centerY` after the public shape getter's normalization.
- `cubics`: the upstream flattened `RoundedPolygon.cubics` list in order.

Each cubic contains `anchor0X`, `anchor0Y`, `control0X`, `control0Y`, `control1X`, `control1Y`, `anchor1X`, and `anchor1Y`, exactly matching the upstream `Cubic` accessors.

## `morphs.json`

Top level:

- `formatVersion`
- `numberSerialization`
- `progressSamples`: `[0.0, 0.25, 0.5, 0.75, 1.0]` as emitted by Kotlin float serialization.
- `sequences`

The two sequences are the fixed sequences declared by pinned `LoadingIndicator.kt`:

1. `indeterminate`, source symbol `LoadingIndicatorDefaults.IndeterminateIndicatorPolygons`, circular. Its shape order is SoftBurst, Cookie9Sided, Pentagon, Pill, Sunny, Cookie4Sided, Oval. Morph pairs connect consecutive entries and then Oval back to SoftBurst.
2. `determinate`, source symbol `LoadingIndicatorDefaults.DeterminateIndicatorPolygons`, non-circular. Its first endpoint is Circle transformed by `rotateZ(360f / 20)` (18 degrees), followed by SoftBurst. Its only morph pair connects those endpoints.

Each endpoint identity contains:

- `shape`: the `MaterialShapes` property name.
- `transforms`: an ordered list; currently either empty or one `{ "type": "rotateZ", "degrees": 18.0 }` entry.
- `normalized`: always `true`, because morph construction normalizes each endpoint exactly as the pinned `morphSequence` implementation does: `Morph(start.normalized(), end.normalized())`.

Each sequence contains `shapeOrder` and `morphs`. A morph contains `index`, `start`, `end`, and `samples`. Every sample contains `progress` and the `cubics` returned by upstream `Morph.asCubics(progress)` at that progress, using the same cubic fields as `shapes.json`.

The pinned Material3 source also constructs a circular wavy progress indicator morph inside `CircularWavyProgressModifiers.kt`. That morph is outside this artifact because its endpoints are not a fixed declared sequence: the vertex count and shapes depend on runtime size, wavelength, and stroke width. The fixed loading-indicator sequences named by this milestone are fully covered here.

## `provenance.json`

The provenance artifact records:

- every pinned Compose source file, its role, byte count, SHA-256, URL, and the pinned commit;
- the graphics-shapes 1.0.1 sources artifact URL, byte count, and SHA-256, plus every extracted compiled or intentionally unused Kotlin source and its hash;
- every Compose/AndroidX platform-glue artifact, its outer artifact hash, and extracted `classes.jar` hashes for AARs;
- the Kotlin harness hash, compiler and runtime versions, compiler plugin and standard-library hashes, and the symbolic compile/run recipe.

Downloaded bytes are verified against the pinned SHA-256 values before extraction or compilation. The compile recipe uses `-jvm-target 11`, `-Xmulti-platform`, the extracted common `Format.kt` as `-Xcommon-sources`, the Compose compiler plugin discovered relative to the `kotlinc` executable on `PATH`, and the verified platform-glue classpath. `Format.kt` is also a normal compiler input so its `expect` declaration is visible to the JVM `actual` declaration.
