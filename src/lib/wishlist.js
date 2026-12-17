
const wishlistStorageKey = 'loonycrochet_wishlist'

export function getWishlistIds() {
    if (typeof window === 'undefined') return []

    try {
        const savedItems = localStorage.getItem(wishlistStorageKey)

        if (savedItems !== null) {
            const items = JSON.parse(savedItems)

            return Array.isArray(items)
                ? [...new Set(
                    items
                        .filter((id) => id != null && String(id).trim())
                        .map(String)
                )]
                : []
        }

        // Migrate the old cookie if one exists
        const oldCookie = document.cookie
            .split('; ')
            .find((cookie) => cookie.startsWith(`${wishlistStorageKey}=`))

        if (!oldCookie) return []

        const items = JSON.parse(
            decodeURIComponent(oldCookie.split('=').slice(1).join('='))
        )

        const validItems = Array.isArray(items)
            ? [...new Set(
                items
                    .filter((id) => id != null && String(id).trim())
                    .map(String)
            )]
            : []

        localStorage.setItem(
            wishlistStorageKey,
            JSON.stringify(validItems)
        )

        document.cookie = `${wishlistStorageKey}=; Max-Age=0; Path=/`

        return validItems
    } catch {
        return []
    }
}

export function saveWishlistIds(ids) {
    if (typeof window === 'undefined') return

    const validIds = [...new Set(
        ids
            .filter((id) => id != null && String(id).trim())
            .map(String)
    )]

    localStorage.setItem(
        wishlistStorageKey,
        JSON.stringify(validIds)
    )

    window.dispatchEvent(new Event('wishlistUpdated'))
}

export function toggleWishlistId(id) {
    if (id == null || !String(id).trim()) return

    const productId = String(id)
    const items = getWishlistIds()

    const updatedItems = items.includes(productId)
        ? items.filter((item) => item !== productId)
        : [...items, productId]

    saveWishlistIds(updatedItems)

    return updatedItems
}

export function removeWishlistId(id) {
    const productId = String(id)

    saveWishlistIds(
        getWishlistIds().filter((item) => item !== productId)
    )
}
