package org.ehviewer.mobile

import java.net.InetAddress

internal fun isPublicAddress(ip: InetAddress): Boolean =
    !ip.isAnyLocalAddress && !ip.isLoopbackAddress && !ip.isSiteLocalAddress &&
        !ip.isLinkLocalAddress && !ip.isMulticastAddress &&
        (ip.address.size != 16 || ip.address[0].toInt() and 0xFE != 0xFC) &&
        (ip.address.size != 4 || (ip.address[0].toInt() and 0xFF) in 1..223)

internal fun isPublicIpLiteral(host: String): Boolean {
    val v4 = host.split('.')
    val numeric4 = v4.size == 4 && v4.all { it.toIntOrNull() in 0..255 }
    val numeric6 = host.contains(':') && host.all { it in "0123456789abcdefABCDEF:." }
    return (numeric4 || numeric6) && runCatching { isPublicAddress(InetAddress.getByName(host)) }.getOrDefault(false)
}
