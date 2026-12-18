package com.posoffline.device

import org.junit.Assert.assertEquals
import org.junit.Test

class PackagingPrimaryTextTest {
  @Test fun prefersProminentBrandOverSmallWarningText() {
    val result = PackagingPrimaryText.select(listOf(
      PackagingPrimaryText.Line("SAMPOERNA", 40),
      PackagingPrimaryText.Line("A MILD", 60),
      PackagingPrimaryText.Line("16 BATANG", 30),
      PackagingPrimaryText.Line("PERINGATAN 18+", 12),
      PackagingPrimaryText.Line("komposisi dan informasi lain", 10),
    ))
    assertEquals("SAMPOERNA\nA MILD\n16 BATANG", result)
  }

  @Test fun keepsVariantsAsCandidatesWhenSmallCountCannotBeRead() {
    assertEquals("SAMPOERNA\nMILD", PackagingPrimaryText.select(listOf(
      PackagingPrimaryText.Line("SAMPOERNA", 40),
      PackagingPrimaryText.Line("MILD", 60),
      PackagingPrimaryText.Line("16 BATANG", 15),
    )))
  }

  @Test fun blankOrNumericOnlyFrameHasNoProductIdentity() {
    assertEquals("", PackagingPrimaryText.select(emptyList()))
    assertEquals("", PackagingPrimaryText.select(listOf(PackagingPrimaryText.Line("16", 40))))
    assertEquals("", PackagingPrimaryText.select(listOf(PackagingPrimaryText.Line("MILD", 0))))
  }

  @Test fun limitsBusyPackagingToFiveLargestLinesInReadingOrder() {
    val lines = (1..8).map { PackagingPrimaryText.Line("Line $it", 30 + it) }
    assertEquals("Line 4\nLine 5\nLine 6\nLine 7\nLine 8", PackagingPrimaryText.select(lines))
  }
}
