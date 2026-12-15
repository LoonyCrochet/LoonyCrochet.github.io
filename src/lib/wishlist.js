
const wishlistCookieName = 'loonycrochet_wishlist'
const cookieDuration = 30 * 24 * 60 * 60

export function getWishlistIds() {
    if (typeof document === 'undefined') return []

    const cookie = document.cookie
        .split('; ')
        .find((item) => item.startsWith(`${wishlistCookieName}=`))

    if (!cookie) return []

    try {
        const value = cookie.substring(wishlistCookieName.length + 1)
        const ids = JSON.parse(decodeURIComponent(value))

        return Array.isArray(ids)
            ? [...new Set(ids.map(String))]
            : []
    } catch {
        return []
    }
}

export function saveWishlistIds(ids) {
    if (typeof document === 'undefined') return

    const uniqueIds = [...new Set(ids.map(String))]
    const value = encodeURIComponent(JSON.stringify(uniqueIds))

    let cookie = `${wishlistCookieName}=${value}; Max-Age=${cookieDuration}; Path=/; SameSite=Lax`

    if (window.location.protocol === 'https:') {
        cookie += '; Secure'
    }

    document.cookie = cookie

    window.dispatchEvent(new Event('wishlistUpdated'))
}

export function toggleWishlistId(id) {
    const ids = getWishlistIds()
    const productId = String(id)

    const updatedIds = ids.includes(productId)
        ? ids.filter((item) => item !== productId)
        : [...ids, productId]

    saveWishlistIds(updatedIds)

    return updatedIds
}

export function removeWishlistId(id) {
    const productId = String(id)
    const updatedIds = getWishlistIds().filter(
        (item) => item !== productId
    )

    saveWishlistIds(updatedIds)

    return updatedIds
}
