@file:OptIn(ExperimentalMaterial3ExpressiveApi::class)

package uim3e.intake

import androidx.compose.material3.ExperimentalMaterial3ExpressiveApi
import androidx.compose.material3.MaterialShapes
import androidx.compose.material3.internal.transformed
import androidx.compose.ui.graphics.Matrix
import androidx.graphics.shapes.Cubic
import androidx.graphics.shapes.Morph
import androidx.graphics.shapes.RoundedPolygon
import java.io.File
import java.lang.reflect.Modifier as ReflectModifier
import java.nio.charset.StandardCharsets

private const val FormatVersion = 1
private const val NumberSerialization =
    "IEEE-754 binary32 values serialized as Kotlin Float.toString shortest round-trip decimal JSON numbers"
private val ProgressSamples = floatArrayOf(0f, 0.25f, 0.5f, 0.75f, 1f)

private data class TransformSpec(val type: String, val degrees: Float)

private data class EndpointSpec(
    val shape: String,
    val transforms: List<TransformSpec>,
    val polygon: RoundedPolygon,
)

private data class ShapeEntry(val name: String, val polygon: RoundedPolygon)

private data class SequenceEntry(
    val name: String,
    val sourceSymbol: String,
    val circular: Boolean,
    val endpoints: List<EndpointSpec>,
    val morphs: List<Morph>,
)

private fun shapeEntries(): List<ShapeEntry> =
    listOf(
        ShapeEntry("Circle", MaterialShapes.Circle),
        ShapeEntry("Square", MaterialShapes.Square),
        ShapeEntry("Slanted", MaterialShapes.Slanted),
        ShapeEntry("Arch", MaterialShapes.Arch),
        ShapeEntry("Fan", MaterialShapes.Fan),
        ShapeEntry("Arrow", MaterialShapes.Arrow),
        ShapeEntry("SemiCircle", MaterialShapes.SemiCircle),
        ShapeEntry("Oval", MaterialShapes.Oval),
        ShapeEntry("Pill", MaterialShapes.Pill),
        ShapeEntry("Triangle", MaterialShapes.Triangle),
        ShapeEntry("Diamond", MaterialShapes.Diamond),
        ShapeEntry("ClamShell", MaterialShapes.ClamShell),
        ShapeEntry("Pentagon", MaterialShapes.Pentagon),
        ShapeEntry("Gem", MaterialShapes.Gem),
        ShapeEntry("Sunny", MaterialShapes.Sunny),
        ShapeEntry("VerySunny", MaterialShapes.VerySunny),
        ShapeEntry("Cookie4Sided", MaterialShapes.Cookie4Sided),
        ShapeEntry("Cookie6Sided", MaterialShapes.Cookie6Sided),
        ShapeEntry("Cookie7Sided", MaterialShapes.Cookie7Sided),
        ShapeEntry("Cookie9Sided", MaterialShapes.Cookie9Sided),
        ShapeEntry("Cookie12Sided", MaterialShapes.Cookie12Sided),
        ShapeEntry("Ghostish", MaterialShapes.Ghostish),
        ShapeEntry("Clover4Leaf", MaterialShapes.Clover4Leaf),
        ShapeEntry("Clover8Leaf", MaterialShapes.Clover8Leaf),
        ShapeEntry("Burst", MaterialShapes.Burst),
        ShapeEntry("SoftBurst", MaterialShapes.SoftBurst),
        ShapeEntry("Boom", MaterialShapes.Boom),
        ShapeEntry("SoftBoom", MaterialShapes.SoftBoom),
        ShapeEntry("Flower", MaterialShapes.Flower),
        ShapeEntry("Puffy", MaterialShapes.Puffy),
        ShapeEntry("PuffyDiamond", MaterialShapes.PuffyDiamond),
        ShapeEntry("PixelCircle", MaterialShapes.PixelCircle),
        ShapeEntry("PixelTriangle", MaterialShapes.PixelTriangle),
        ShapeEntry("Bun", MaterialShapes.Bun),
        ShapeEntry("Heart", MaterialShapes.Heart),
    )

private fun verifyShapeCoverage(entries: List<ShapeEntry>) {
    val explicitNames = entries.map { it.name }.toSet()
    val reflectedNames =
        MaterialShapes.Companion::class
            .java
            .declaredMethods
            .filter { method ->
                ReflectModifier.isPublic(method.modifiers) &&
                    !method.isSynthetic &&
                    method.parameterCount == 0 &&
                    method.returnType == RoundedPolygon::class.java &&
                    method.name.startsWith("get")
            }
            .map { method -> method.name.removePrefix("get") }
            .toSet()

    if (explicitNames != reflectedNames) {
        val missing = reflectedNames - explicitNames
        val extra = explicitNames - reflectedNames
        throw IllegalStateException(
            "MaterialShapes coverage mismatch; missing=$missing extra=$extra"
        )
    }
}

private fun morphSequence(
    polygons: List<RoundedPolygon>,
    circularSequence: Boolean,
): List<Morph> {
    return buildList {
        for (i in polygons.indices) {
            if (i + 1 < polygons.size) {
                add(Morph(polygons[i].normalized(), polygons[i + 1].normalized()))
            } else if (circularSequence) {
                add(Morph(polygons[i].normalized(), polygons[0].normalized()))
            }
        }
    }
}

private fun endpoint(shape: String, polygon: RoundedPolygon): EndpointSpec =
    EndpointSpec(shape, emptyList(), polygon)

private fun sequenceEntries(): List<SequenceEntry> {
    val indeterminateEndpoints =
        listOf(
            endpoint("SoftBurst", MaterialShapes.SoftBurst),
            endpoint("Cookie9Sided", MaterialShapes.Cookie9Sided),
            endpoint("Pentagon", MaterialShapes.Pentagon),
            endpoint("Pill", MaterialShapes.Pill),
            endpoint("Sunny", MaterialShapes.Sunny),
            endpoint("Cookie4Sided", MaterialShapes.Cookie4Sided),
            endpoint("Oval", MaterialShapes.Oval),
        )
    val circleRotation = 360f / 20
    val determinateEndpoints =
        listOf(
            EndpointSpec(
                "Circle",
                listOf(TransformSpec("rotateZ", circleRotation)),
                MaterialShapes.Circle.transformed(
                    Matrix().apply { rotateZ(360f / 20) }
                ),
            ),
            endpoint("SoftBurst", MaterialShapes.SoftBurst),
        )

    return listOf(
        SequenceEntry(
            "indeterminate",
            "LoadingIndicatorDefaults.IndeterminateIndicatorPolygons",
            circular = true,
            endpoints = indeterminateEndpoints,
            morphs =
                morphSequence(
                    indeterminateEndpoints.map { it.polygon },
                    circularSequence = true,
                ),
        ),
        SequenceEntry(
            "determinate",
            "LoadingIndicatorDefaults.DeterminateIndicatorPolygons",
            circular = false,
            endpoints = determinateEndpoints,
            morphs =
                morphSequence(
                    determinateEndpoints.map { it.polygon },
                    circularSequence = false,
                ),
        ),
    )
}

private fun StringBuilder.appendJsonString(value: String) {
    append('"')
    for (character in value) {
        when (character) {
            '"' -> append("\\\"")
            '\\' -> append("\\\\")
            '\b' -> append("\\b")
            '\n' -> append("\\n")
            '\r' -> append("\\r")
            '\t' -> append("\\t")
            else -> {
                if (character < ' ') {
                    append("\\u")
                    append(character.code.toString(16).padStart(4, '0'))
                } else {
                    append(character)
                }
            }
        }
    }
    append('"')
}

private fun StringBuilder.appendNumber(value: Float) {
    if (value.isNaN() || value.isInfinite()) {
        throw IllegalStateException("cannot serialize non-finite vector coordinate $value")
    }
    append(value.toString())
}

private fun StringBuilder.appendStringField(
    name: String,
    value: String,
    indent: String,
    trailingComma: Boolean,
) {
    append(indent)
    appendJsonString(name)
    append(": ")
    appendJsonString(value)
    if (trailingComma) append(',')
    append('\n')
}

private fun StringBuilder.appendBooleanField(
    name: String,
    value: Boolean,
    indent: String,
    trailingComma: Boolean,
) {
    append(indent)
    appendJsonString(name)
    append(": ")
    append(if (value) "true" else "false")
    if (trailingComma) append(',')
    append('\n')
}

private fun StringBuilder.appendNumberField(
    name: String,
    value: Float,
    indent: String,
    trailingComma: Boolean,
) {
    append(indent)
    appendJsonString(name)
    append(": ")
    appendNumber(value)
    if (trailingComma) append(',')
    append('\n')
}

private fun cubicJson(cubic: Cubic, indent: String): String {
    val fieldIndent = indent + "  "
    return buildString {
        append(indent)
        append("{\n")
        appendNumberField("anchor0X", cubic.anchor0X, fieldIndent, trailingComma = true)
        appendNumberField("anchor0Y", cubic.anchor0Y, fieldIndent, trailingComma = true)
        appendNumberField("control0X", cubic.control0X, fieldIndent, trailingComma = true)
        appendNumberField("control0Y", cubic.control0Y, fieldIndent, trailingComma = true)
        appendNumberField("control1X", cubic.control1X, fieldIndent, trailingComma = true)
        appendNumberField("control1Y", cubic.control1Y, fieldIndent, trailingComma = true)
        appendNumberField("anchor1X", cubic.anchor1X, fieldIndent, trailingComma = true)
        appendNumberField("anchor1Y", cubic.anchor1Y, fieldIndent, trailingComma = false)
        append(indent)
        append('}')
    }
}

private fun cubicsArrayJson(cubics: List<Cubic>, indent: String): String {
    if (cubics.isEmpty()) return "[]"
    val itemIndent = indent + "  "
    return buildString {
        append("[\n")
        cubics.forEachIndexed { index, cubic ->
            append(cubicJson(cubic, itemIndent))
            if (index < cubics.lastIndex) append(',')
            append('\n')
        }
        append(indent)
        append(']')
    }
}

private fun transformsArrayJson(transforms: List<TransformSpec>, indent: String): String {
    if (transforms.isEmpty()) return "[]"
    val itemIndent = indent + "  "
    val fieldIndent = itemIndent + "  "
    return buildString {
        append("[\n")
        transforms.forEachIndexed { index, transform ->
            append(itemIndent)
            append("{\n")
            appendStringField("type", transform.type, fieldIndent, trailingComma = true)
            appendNumberField("degrees", transform.degrees, fieldIndent, trailingComma = false)
            append(itemIndent)
            append('}')
            if (index < transforms.lastIndex) append(',')
            append('\n')
        }
        append(indent)
        append(']')
    }
}

private fun endpointJson(endpoint: EndpointSpec, indent: String): String {
    val fieldIndent = indent + "  "
    return buildString {
        append(indent)
        append("{\n")
        appendStringField("shape", endpoint.shape, fieldIndent, trailingComma = true)
        append(fieldIndent)
        append("\"transforms\": ")
        append(transformsArrayJson(endpoint.transforms, fieldIndent))
        append(",\n")
        appendBooleanField("normalized", true, fieldIndent, trailingComma = false)
        append(indent)
        append('}')
    }
}

private fun endpointsArrayJson(endpoints: List<EndpointSpec>, indent: String): String {
    val itemIndent = indent + "  "
    return buildString {
        append("[\n")
        endpoints.forEachIndexed { index, endpoint ->
            append(endpointJson(endpoint, itemIndent))
            if (index < endpoints.lastIndex) append(',')
            append('\n')
        }
        append(indent)
        append(']')
    }
}

private fun shapeJson(entry: ShapeEntry, indent: String): String {
    val fieldIndent = indent + "  "
    return buildString {
        append(indent)
        append("{\n")
        appendStringField("name", entry.name, fieldIndent, trailingComma = true)
        append(fieldIndent)
        append("\"normalizedCenter\": {\n")
        appendNumberField("x", entry.polygon.centerX, fieldIndent + "  ", trailingComma = true)
        appendNumberField("y", entry.polygon.centerY, fieldIndent + "  ", trailingComma = false)
        append(fieldIndent)
        append("},\n")
        append(fieldIndent)
        append("\"cubics\": ")
        append(cubicsArrayJson(entry.polygon.cubics, fieldIndent))
        append('\n')
        append(indent)
        append('}')
    }
}

private fun shapesDocument(entries: List<ShapeEntry>): String {
    val itemIndent = "    "
    return buildString {
        append("{\n")
        append("  \"formatVersion\": ")
        append(FormatVersion)
        append(",\n")
        appendStringField("numberSerialization", NumberSerialization, "  ", trailingComma = true)
        append("  \"shapes\": [\n")
        entries.forEachIndexed { index, entry ->
            append(shapeJson(entry, itemIndent))
            if (index < entries.lastIndex) append(',')
            append('\n')
        }
        append("  ]\n")
        append("}\n")
    }
}

private fun sampleJson(cubics: List<Cubic>, progress: Float, indent: String): String {
    val fieldIndent = indent + "  "
    return buildString {
        append(indent)
        append("{\n")
        appendNumberField("progress", progress, fieldIndent, trailingComma = true)
        append(fieldIndent)
        append("\"cubics\": ")
        append(cubicsArrayJson(cubics, fieldIndent))
        append('\n')
        append(indent)
        append('}')
    }
}

private fun morphJson(
    morph: Morph,
    index: Int,
    start: EndpointSpec,
    end: EndpointSpec,
    indent: String,
): String {
    val fieldIndent = indent + "  "
    return buildString {
        append(indent)
        append("{\n")
        append(fieldIndent)
        append("\"index\": ")
        append(index)
        append(",\n")
        append(fieldIndent)
        append("\"start\": ")
        append(endpointJson(start, fieldIndent))
        append(",\n")
        append(fieldIndent)
        append("\"end\": ")
        append(endpointJson(end, fieldIndent))
        append(",\n")
        append(fieldIndent)
        append("\"samples\": [\n")
        ProgressSamples.forEachIndexed { sampleIndex, progress ->
            append(sampleJson(morph.asCubics(progress), progress, fieldIndent + "  "))
            if (sampleIndex < ProgressSamples.size - 1) append(',')
            append('\n')
        }
        append(fieldIndent)
        append("]\n")
        append(indent)
        append('}')
    }
}

private fun morphsArrayJson(sequence: SequenceEntry, indent: String): String {
    val itemIndent = indent + "  "
    return buildString {
        append("[\n")
        sequence.morphs.forEachIndexed { index, morph ->
            val endIndex = if (index + 1 < sequence.endpoints.size) index + 1 else 0
            append(morphJson(morph, index, sequence.endpoints[index], sequence.endpoints[endIndex], itemIndent))
            if (index < sequence.morphs.lastIndex) append(',')
            append('\n')
        }
        append(indent)
        append(']')
    }
}

private fun sequenceJson(sequence: SequenceEntry, indent: String): String {
    val fieldIndent = indent + "  "
    return buildString {
        append(indent)
        append("{\n")
        appendStringField("name", sequence.name, fieldIndent, trailingComma = true)
        appendStringField("sourceSymbol", sequence.sourceSymbol, fieldIndent, trailingComma = true)
        appendBooleanField("circular", sequence.circular, fieldIndent, trailingComma = true)
        append(fieldIndent)
        append("\"shapeOrder\": ")
        append(endpointsArrayJson(sequence.endpoints, fieldIndent))
        append(",\n")
        append(fieldIndent)
        append("\"morphs\": ")
        append(morphsArrayJson(sequence, fieldIndent))
        append('\n')
        append(indent)
        append('}')
    }
}

private fun progressSamplesJson(): String {
    return buildString {
        append("[")
        ProgressSamples.forEachIndexed { index, progress ->
            if (index > 0) append(", ")
            appendNumber(progress)
        }
        append("]")
    }
}

private fun morphsDocument(sequences: List<SequenceEntry>): String {
    val itemIndent = "    "
    return buildString {
        append("{\n")
        append("  \"formatVersion\": ")
        append(FormatVersion)
        append(",\n")
        appendStringField("numberSerialization", NumberSerialization, "  ", trailingComma = true)
        append("  \"progressSamples\": ")
        append(progressSamplesJson())
        append(",\n")
        append("  \"sequences\": [\n")
        sequences.forEachIndexed { index, sequence ->
            append(sequenceJson(sequence, itemIndent))
            if (index < sequences.lastIndex) append(',')
            append('\n')
        }
        append("  ]\n")
        append("}\n")
    }
}

private data class Counts(
    val shapes: Int,
    val shapeCubics: Int,
    val morphSequences: Int,
    val morphPairs: Int,
    val progressSamplesPerMorph: Int,
    val morphSamples: Int,
    val morphSampleCubics: Int,
)

private fun countsJson(counts: Counts): String {
    return buildString {
        append("{\"shapes\":")
        append(counts.shapes)
        append(",\"shapeCubics\":")
        append(counts.shapeCubics)
        append(",\"morphSequences\":")
        append(counts.morphSequences)
        append(",\"morphPairs\":")
        append(counts.morphPairs)
        append(",\"progressSamplesPerMorph\":")
        append(counts.progressSamplesPerMorph)
        append(",\"morphSamples\":")
        append(counts.morphSamples)
        append(",\"morphSampleCubics\":")
        append(counts.morphSampleCubics)
        append('}')
    }
}

fun main(args: Array<String>) {
    if (args.size != 1) {
        throw IllegalArgumentException("usage: ShapeVectorRunner <output-directory>")
    }

    val shapes = shapeEntries()
    verifyShapeCoverage(shapes)
    val sequences = sequenceEntries()
    val outputDirectory = File(args[0])
    if (!outputDirectory.isDirectory) {
        throw IllegalArgumentException("output directory does not exist: ${args[0]}")
    }

    File(outputDirectory, "shapes.json").writeText(shapesDocument(shapes), StandardCharsets.UTF_8)
    File(outputDirectory, "morphs.json").writeText(morphsDocument(sequences), StandardCharsets.UTF_8)

    val shapeCubics = shapes.sumOf { it.polygon.cubics.size }
    val morphPairs = sequences.sumOf { it.morphs.size }
    val morphSampleCubics =
        sequences.sumOf { sequence ->
            sequence.morphs.sumOf { morph ->
                ProgressSamples.sumOf { progress -> morph.asCubics(progress).size }
            }
        }
    val counts =
        Counts(
            shapes = shapes.size,
            shapeCubics = shapeCubics,
            morphSequences = sequences.size,
            morphPairs = morphPairs,
            progressSamplesPerMorph = ProgressSamples.size,
            morphSamples = morphPairs * ProgressSamples.size,
            morphSampleCubics = morphSampleCubics,
        )
    println(countsJson(counts))
}
