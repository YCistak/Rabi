package com.fluxifyinteractive.rabi.cokme

import java.net.URI

private val PAKET_DOSYASI = Regex("""^/_next/static/(?:chunks|css|media)/([A-Za-z0-9_~.-]{1,120}\.(?:js|css|woff2?))$""")

/** Tanı için yalnızca uygulama paketindeki statik varlığın dosya adını döndürür. */
internal fun yerelRaporDosyasi(adres: String?): String? {
    if (adres.isNullOrBlank() || adres.length > 2048) return null
    val uri = runCatching { URI(adres) }.getOrNull() ?: return null
    if (uri.scheme !in setOf("http", "https") || uri.host != "localhost" || uri.rawUserInfo != null) return null

    // rawPath: kodlanmış karakterler gizlice kabul edilmesin; sorgu/fragman çıkmaz.
    return PAKET_DOSYASI.matchEntire(uri.rawPath.orEmpty())?.groupValues?.get(1)
}
