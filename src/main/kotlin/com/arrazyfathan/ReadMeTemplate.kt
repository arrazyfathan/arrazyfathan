package com.arrazyfathan

import java.time.LocalDate
import java.time.ZoneId
import java.time.temporal.ChronoUnit

private val DAILY_BANNER_COLORS = listOf(
    "green",
    "blue",
    "sand",
    "espresso",
    "maroon",
    "black",
)

private val ROTATION_EPOCH = LocalDate.of(2026, 11, 30)
private val JAKARTA_ZONE = ZoneId.of("Asia/Jakarta")

fun dailyBannerColor(date: LocalDate = LocalDate.now(JAKARTA_ZONE)): String {
    val daysSinceEpoch = ChronoUnit.DAYS.between(ROTATION_EPOCH, date)
    val index = Math.floorMod(daysSinceEpoch, DAILY_BANNER_COLORS.size.toLong()).toInt()
    return DAILY_BANNER_COLORS[index]
}

fun createReadMe(
    githubActivity: List<ActivityItem>,
    bannerColor: String = dailyBannerColor()
): String {
    return """
<a href="https://arrazyfathan.com">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="media/banners/banner-$bannerColor-dark.webp">
    <source media="(prefers-color-scheme: light)" srcset="media/banners/banner-$bannerColor-light.webp">
    <img alt="Ar Razy Fathan Rabbani — Mobile Engineer (Android &amp; iOS)" src="media/banners/banner-$bannerColor-light.webp">
  </picture>
</a>

## Recent GitHub Activity

${githubActivity.joinToString("\n\n") { it.toString() }}
                
<sub>Auto-updated from GitHub activity. Inspired by <a href="https://github.com/ZacSweers/ZacSweers/">Zac Sweers' auto-updating profile README</a>.</sub>

## Coding Activity

<!--START_SECTION:waka-->
<!--END_SECTION:waka-->

---
© 2026 — Ar Razy Fathan Rabbani
  """.trimIndent()
}
