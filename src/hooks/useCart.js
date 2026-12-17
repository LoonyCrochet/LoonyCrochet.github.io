
import { useCallback, useEffect, useState } from 'react'

import {
    getCartItems,
    addCartItem,
    removeCartItem,
    updateCartItemQuantity,
    clearCart
} from '../lib/cart'

function useCart() {
    const [cartItems, setCartItems] = useState(getCartItems)

    useEffect(() => {
        function syncCart() {
            setCartItems(getCartItems())
        }

        window.addEventListener('cartUpdated', syncCart)

        return () => {
            window.removeEventListener('cartUpdated', syncCart)
        }
    }, [])

    const addToCart = useCallback((id) => {
        addCartItem(id)
    }, [])

    const removeFromCart = useCallback((id) => {
        removeCartItem(id)
    }, [])

    const updateQuantity = useCallback((id, quantity) => {
        updateCartItemQuantity(id, quantity)
    }, [])

    const emptyCart = useCallback(() => {
        clearCart()
    }, [])

    const getCartQuantity = useCallback(() => {
        return cartItems.reduce(
            (total, item) => total + item.quantity,
            0
        )
    }, [cartItems])

    return {
        cartItems,
        addToCart,
        removeFromCart,
        updateQuantity,
        emptyCart,
        getCartQuantity
    }
}

export default useCart
