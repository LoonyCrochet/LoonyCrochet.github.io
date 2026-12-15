
import { useCallback, useEffect, useState } from 'react'

import {
    getWishlistIds,
    toggleWishlistId,
    removeWishlistId
} from '../lib/wishlist'

function useWishlist() {
    const [wishlistIds, setWishlistIds] = useState(getWishlistIds)

    useEffect(() => {
        function syncWishlist() {
            setWishlistIds(getWishlistIds())
        }

        window.addEventListener('wishlistUpdated', syncWishlist)

        return () => {
            window.removeEventListener('wishlistUpdated', syncWishlist)
        }
    }, [])

    const toggleWishlist = useCallback((id) => {
        toggleWishlistId(id)
    }, [])

    const removeFromWishlist = useCallback((id) => {
        removeWishlistId(id)
    }, [])

    const isWishlisted = useCallback((id) => {
        return wishlistIds.includes(String(id))
    }, [wishlistIds])

    return {
        wishlistIds,
        toggleWishlist,
        removeFromWishlist,
        isWishlisted
    }
}

export default useWishlist
