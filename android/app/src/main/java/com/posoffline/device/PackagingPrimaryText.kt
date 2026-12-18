package com.posoffline.device

import com.google.mlkit.vision.text.Text

object PackagingPrimaryText {
  data class Line(val text: String, val height: Int)

  fun read(result: Text): String = select(result.textBlocks.flatMap { block ->
    block.lines.map { line -> Line(line.text, line.boundingBox?.height() ?: 0) }
  })

  fun select(lines: List<Line>): String {
    val readable = lines.filter { it.height > 0 && it.text.isNotBlank() }
    val largest = readable.maxOfOrNull { it.height } ?: return ""
    // Text size is a visual hint, not proof of a brand: the cashier still chooses a candidate.
    val selected = readable.withIndex()
      .filter { it.value.height >= largest * 0.5 }
      .sortedByDescending { it.value.height }
      .take(5)
      .sortedBy { it.index }
      .joinToString("\n") { it.value.text }
      .take(2000)
    return if (selected.any(Char::isLetter)) selected else ""
  }
}
