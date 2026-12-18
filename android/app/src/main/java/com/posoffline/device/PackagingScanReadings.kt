package com.posoffline.device

class PackagingScanReadings {
  private val readings = mutableListOf<String>()

  fun add(text: String) {
    if (text.isNotBlank() && readings.size < 12) readings.add(text.take(2000))
  }

  fun snapshot(): ArrayList<String> = ArrayList(readings)

  fun clear() {
    readings.clear()
  }
}
