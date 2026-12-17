
const cartStorageKey = 'loonycrochet_cart'

function isValidProductId(id) {
    if (id == null) return false

    const productId = String(id).trim()

    return (
        productId !== '' &&
        productId !== 'undefined' &&
        productId !== 'null'
    )
}

function cleanCartItems(items) {
    if (!Array.isArray(items)) return []

    const cleanedItems = []

    items.forEach((item) => {
        if (!item || !isValidProductId(item.id)) return

        const id = String(item.id).trim()
        const quantity = Math.max(
            1,
            Math.floor(Number(item.quantity) || 1)
        )

        const existingItem = cleanedItems.find(
            (cartItem) => cartItem.id === id
        )

        if (existingItem) {
            existingItem.quantity += quantity
        } else {
            cleanedItems.push({ id, quantity })
        }
    })

    return cleanedItems
}

export function getCartItems() {
    if (typeof window === 'undefined') return []

    try {
        const storedItems = localStorage.getItem(cartStorageKey)
        return cleanCartItems(JSON.parse(storedItems || '[]'))
    } catch (error) {
        console.error('Error loading cart:', error)
        return []
    }
}

export function saveCartItems(items) {
    if (typeof window === 'undefined') return

    const cleanedItems = cleanCartItems(items)

    try {
        localStorage.setItem(
            cartStorageKey,
            JSON.stringify(cleanedItems)
        )

        window.dispatchEvent(new Event('cartUpdated'))
    } catch (error) {
        console.error('Error saving cart:', error)
    }
}

export function addCartItem(id) {
    if (!isValidProductId(id)) return getCartItems()

    const productId = String(id).trim()
    const items = getCartItems()

    const existingItem = items.find(
        (item) => item.id === productId
    )

    const updatedItems = existingItem
        ? items.map((item) =>
            item.id === productId
                ? { ...item, quantity: item.quantity + 1 }
                : item
        )
        : [...items, { id: productId, quantity: 1 }]

    saveCartItems(updatedItems)

    return updatedItems
}

export function removeCartItem(id) {
    if (!isValidProductId(id)) return getCartItems()

    const productId = String(id).trim()

    const updatedItems = getCartItems().filter(
        (item) => item.id !== productId
    )

    saveCartItems(updatedItems)

    return updatedItems
}

export function updateCartItemQuantity(id, quantity) {
    if (!isValidProductId(id)) return getCartItems()

    const productId = String(id).trim()
    const newQuantity = Math.floor(Number(quantity))

    if (!Number.isFinite(newQuantity) || newQuantity < 1) {
        return removeCartItem(productId)
    }

    const updatedItems = getCartItems().map((item) =>
        item.id === productId
            ? { ...item, quantity: newQuantity }
            : item
    )

    saveCartItems(updatedItems)

    return updatedItems
}

export function clearCart() {
    saveCartItems([])
}
