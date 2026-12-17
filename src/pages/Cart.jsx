import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

import { supabase } from '../lib/supabase'
import useCart from '../hooks/useCart'
import CartItem from '../components/products/CartItem'

import './Cart.css'

const initialCustomerDetails = {
    fullName: '',
    phone: '',
    email: '',
    locationId: '',
    affiliateCode: '',
    notes: ''
}

function getPublicImageUrl(imageUrl) {
    if (!imageUrl) return null

    if (imageUrl.startsWith('http')) {
        return imageUrl
    }

    return supabase.storage
        .from('product-images')
        .getPublicUrl(imageUrl).data.publicUrl
}

function formatPrice(amount) {
    return `₹${Number(amount).toFixed(2)}`
}

function Cart() {
    const {
        cartItems,
        removeFromCart,
        updateQuantity,
        emptyCart
    } = useCart()

    const [products, setProducts] = useState([])
    const [isLoading, setIsLoading] = useState(cartItems.length > 0)
    const [loadError, setLoadError] = useState('')
    const [refreshCount, setRefreshCount] = useState(0)

    const [activeSection, setActiveSection] = useState('products')

    const [customerDetails, setCustomerDetails] = useState(
        initialCustomerDetails
    )

    const [isSubmitting, setIsSubmitting] = useState(false)
    const [submitError, setSubmitError] = useState('')
    const [orderResult, setOrderResult] = useState(null)

    // Locations for the dropdown
    const [locations, setLocations] = useState([])
    const [locationsLoading, setLocationsLoading] = useState(true)
    const [locationsError, setLocationsError] = useState('')
    const [locationsRefreshCount, setLocationsRefreshCount] = useState(0)

    // Coupon preview. The real discount is always recalculated by the server
    // when the order is submitted; this is only what the bill shows.
    const [couponInput, setCouponInput] = useState('')
    const [appliedCoupon, setAppliedCoupon] = useState(null)
    const [isCheckingCoupon, setIsCheckingCoupon] = useState(false)
    const [couponMessage, setCouponMessage] = useState(null)
    const couponRequestRef = useRef(0)

    // Only refetch products when the IDs change, not when quantities change.
    const cartItemIds = cartItems
        .map((item) => item.id)
        .join(',')

    // Changes whenever a product or a quantity changes. A coupon is only
    // valid for the exact basket it was checked against.
    const cartSignature = cartItems
        .map((item) => `${item.id}:${item.quantity}`)
        .join(',')

    useEffect(() => {
        let isActive = true

        async function fetchProducts() {
            const productIds = cartItemIds
                ? cartItemIds.split(',')
                : []

            if (productIds.length === 0) {
                setProducts([])
                setLoadError('')
                setIsLoading(false)
                return
            }

            setIsLoading(true)
            setLoadError('')

            const { data, error } = await supabase
                .from('products')
                .select(`
                    id,
                    name,
                    slug,
                    description,
                    price,
                    image_url,
                    maker_id,
                    is_available
                `)
                .in('id', productIds)

            if (!isActive) return

            if (error) {
                console.error('Error fetching cart products:', error)
                setLoadError('We could not load your basket. Please try again.')
                setProducts([])
                setIsLoading(false)
                return
            }

            const formattedProducts = (data || []).map((product) => ({
                ...product,
                image_url: getPublicImageUrl(product.image_url)
            }))

            setProducts(formattedProducts)
            setIsLoading(false)
        }

        fetchProducts()

        return () => {
            isActive = false
        }
    }, [cartItemIds, refreshCount])

    useEffect(() => {
        let isActive = true

        async function fetchLocations() {
            setLocationsLoading(true)
            setLocationsError('')

            const { data, error } = await supabase
                .from('locations')
                .select('id, name')
                .eq('is_active', true)
                .order('name')

            if (!isActive) return

            if (error) {
                console.error('Error fetching locations:', error)
                setLocationsError('We could not load the locations.')
                setLocations([])
            } else {
                setLocations(data || [])
            }

            setLocationsLoading(false)
        }

        fetchLocations()

        return () => {
            isActive = false
        }
    }, [locationsRefreshCount])

    const cartProducts = useMemo(() => {
        return cartItems
            .map((item) => {
                const product = products.find(
                    (product) => product.id === item.id
                )

                return product
                    ? { ...product, quantity: item.quantity }
                    : null
            })
            .filter(Boolean)
    }, [cartItems, products])

    const missingCartItems = useMemo(() => {
        return cartItems.filter((item) => {
            return !products.some(
                (product) => product.id === item.id
            )
        })
    }, [cartItems, products])

    const itemCount = cartItems.reduce(
        (total, item) => total + item.quantity,
        0
    )

    // Calculate money in paise to avoid floating-point total errors.
    const subtotalInPaise = cartProducts.reduce(
        (total, product) => {
            const priceInPaise = Math.round(
                Number(product.price) * 100
            )

            return total + priceInPaise * product.quantity
        },
        0
    )

    const subtotal = subtotalInPaise / 100

    // The coupon only counts while the basket is unchanged since it was
    // checked. If the basket changes, it quietly becomes inactive.
    const activeCoupon =
        appliedCoupon && appliedCoupon.signature === cartSignature
            ? appliedCoupon
            : null

    // Never let a discount push the total below zero.
    const couponDiscountInPaise = activeCoupon
        ? Math.min(activeCoupon.discountInPaise, subtotalInPaise)
        : 0

    const couponDiscount = couponDiscountInPaise / 100
    const total = Math.max(0, subtotalInPaise - couponDiscountInPaise) / 100

    let couponNotice = couponMessage

    if (appliedCoupon && !activeCoupon) {
        couponNotice = {
            type: 'info',
            text: 'Your basket changed, so please apply your coupon again.'
        }
    }

    // V1 orders must contain products from exactly one maker.
    const makerIds = new Set(
        cartProducts.map((product) => product.maker_id)
    )

    const hasOneMaker =
        cartProducts.length > 0 &&
        cartProducts.every((product) => Boolean(product.maker_id)) &&
        makerIds.size === 1

    const hasValidQuantities = cartItems.every((item) => (
        Number.isInteger(item.quantity) &&
        item.quantity >= 1 &&
        item.quantity <= 99
    ))

    const hasValidPrices = cartProducts.every((product) => (
        Number.isFinite(Number(product.price)) &&
        Number(product.price) >= 0
    ))

    let cartValidationMessage = ''

    if (missingCartItems.length > 0) {
        cartValidationMessage =
            'Some products are no longer available. Remove them from your basket to continue.'
    } else if (cartProducts.some((product) => !product.is_available)) {
        cartValidationMessage =
            'One or more products are currently unavailable. Remove them to continue.'
    } else if (!hasValidQuantities) {
        cartValidationMessage =
            'Each product can have a maximum quantity of 99.'
    } else if (!hasValidPrices) {
        cartValidationMessage =
            'One or more products have an invalid price. Please contact us.'
    } else if (cartProducts.length > 0 && !hasOneMaker) {
        cartValidationMessage =
            'V1 orders can contain products from one maker only. Please adjust your basket.'
    }

    const isCartValid =
        cartItems.length > 0 &&
        cartProducts.length === cartItems.length &&
        !cartValidationMessage

    const selectedLocation = locations.find(
        (location) => location.id === customerDetails.locationId
    )

    const locationsUnavailable =
        locationsLoading ||
        Boolean(locationsError) ||
        locations.length === 0

    let locationPlaceholder = 'Choose your location'

    if (locationsLoading) {
        locationPlaceholder = 'Loading locations...'
    } else if (locationsError) {
        locationPlaceholder = 'Locations unavailable'
    } else if (locations.length === 0) {
        locationPlaceholder = 'No locations available'
    }

    const isCouponApplied =
        Boolean(activeCoupon) &&
        couponInput.trim().toLowerCase() === activeCoupon.code.toLowerCase()

    function toggleSection(section) {
        setActiveSection((current) => (
            current === section ? null : section
        ))
    }

    function handleCustomerChange(event) {
        const { name, value } = event.target

        setCustomerDetails((current) => ({
            ...current,
            [name]: value
        }))
    }

    async function getFunctionErrorMessage(error) {
        let message = error.message || 'Order submission failed.'

        // Supabase can include the Edge Function's JSON response here.
        if (
            error.context &&
            typeof error.context.json === 'function'
        ) {
            try {
                const responseBody = await error.context.json()

                if (responseBody?.error) {
                    message = responseBody.error
                }
            } catch {
                // Keep the original error message if the response isn't JSON.
            }
        }

        return message
    }

    // Cancels any coupon check in progress and forgets the applied coupon.
    function resetCoupon() {
        couponRequestRef.current += 1
        setIsCheckingCoupon(false)
        setAppliedCoupon(null)
        setCouponMessage(null)
    }

    function handleCouponChange(event) {
        setCouponInput(event.target.value)

        // Editing the code invalidates whatever was applied before.
        if (appliedCoupon || isCheckingCoupon || couponMessage) {
            resetCoupon()
        }
    }

    function handleCouponKeyDown(event) {
        // The coupon box isn't inside the order form, so Enter applies it.
        if (event.key === 'Enter') {
            event.preventDefault()
            handleApplyCoupon()
        }
    }

    function handleRemoveCoupon() {
        resetCoupon()
        setCouponInput('')
        setCouponMessage({ type: 'info', text: 'Coupon removed.' })
    }

    async function handleApplyCoupon() {
        if (isCheckingCoupon) return

        const code = couponInput.trim()

        if (!code) {
            setCouponMessage({
                type: 'error',
                text: 'Please enter a coupon code.'
            })
            return
        }

        if (!isCartValid) {
            setCouponMessage({
                type: 'error',
                text: 'Please fix your basket before applying a coupon.'
            })
            return
        }

        const requestId = couponRequestRef.current + 1
        couponRequestRef.current = requestId

        const requestSignature = cartSignature
        const requestSubtotalInPaise = subtotalInPaise

        setIsCheckingCoupon(true)
        setCouponMessage(null)

        try {
            const { data, error } = await supabase.functions.invoke(
                'validate-coupon',
                {
                    body: {
                        coupon_code: code,
                        items: cartItems.map((item) => ({
                            id: item.id,
                            quantity: item.quantity
                        }))
                    }
                }
            )

            // The code was edited or removed while this was running.
            if (requestId !== couponRequestRef.current) return

            if (error) {
                const message = await getFunctionErrorMessage(error)
                throw new Error(message)
            }

            const discountInPaise = Math.round(Number(data?.discount) * 100)

            const isValidResponse =
                data?.success === true &&
                Boolean(data.coupon?.code) &&
                Number.isFinite(discountInPaise) &&
                discountInPaise >= 0

            if (!isValidResponse) {
                throw new Error(
                    data?.error || 'That coupon could not be applied.'
                )
            }

            // If the server priced the basket differently, don't show a
            // preview that wouldn't match the final order.
            if (
                data.subtotal != null &&
                Math.round(Number(data.subtotal) * 100) !== requestSubtotalInPaise
            ) {
                throw new Error(
                    'Your basket total has changed. Please try applying the coupon again.'
                )
            }

            setAppliedCoupon({
                id: data.coupon.id,
                code: data.coupon.code,
                discountInPaise,
                signature: requestSignature
            })

            setCouponMessage({
                type: 'success',
                text: `Coupon applied. You're saving ${formatPrice(discountInPaise / 100)}.`
            })
        } catch (error) {
            if (requestId !== couponRequestRef.current) return

            console.error('Coupon validation error:', error)

            setAppliedCoupon(null)
            setCouponMessage({
                type: 'error',
                text: error.message || 'That coupon could not be applied.'
            })
        } finally {
            if (requestId === couponRequestRef.current) {
                setIsCheckingCoupon(false)
            }
        }
    }

    async function handleSubmit(event) {
        event.preventDefault()

        if (isSubmitting) return

        setSubmitError('')

        if (!isCartValid) {
            setSubmitError(
                cartValidationMessage || 'Please check your basket.'
            )
            setActiveSection('products')
            return
        }

        if (!selectedLocation) {
            setSubmitError('Please choose your location.')
            return
        }

        // A typed code that was never applied would otherwise be ignored.
        if (couponInput.trim() && !activeCoupon) {
            setSubmitError(
                "You've typed a coupon code but haven't applied it. Tap Apply, or clear the box."
            )
            return
        }

        setIsSubmitting(true)

        try {
            const { data, error } = await supabase.functions.invoke(
                'submit-order',
                {
                    body: {
                        customer_name: customerDetails.fullName.trim(),
                        customer_phone: customerDetails.phone.trim(),
                        customer_email: customerDetails.email.trim() || null,
                        // `city` stays for the current backend; location_id
                        // is what the updated backend will use.
                        city: selectedLocation.name,
                        location_id: selectedLocation.id,
                        affiliate_code: customerDetails.affiliateCode.trim(),
                        customer_notes: customerDetails.notes.trim() || null,
                        // Only the code is sent. The server recalculates the
                        // discount; no amount is trusted from the browser.
                        coupon_code: activeCoupon ? activeCoupon.code : null,
                        items: cartItems.map((item) => ({
                            id: item.id,
                            quantity: item.quantity
                        }))
                    }
                }
            )

            if (error) {
                const message = await getFunctionErrorMessage(error)
                throw new Error(message)
            }

            if (!data?.success) {
                throw new Error(
                    data?.error || 'Your order could not be submitted.'
                )
            }

            // Only clear the basket after the server confirms success.
            emptyCart()
            setProducts([])
            setCustomerDetails(initialCustomerDetails)
            resetCoupon()
            setCouponInput('')
            setOrderResult(data.order || {})
        } catch (error) {
            console.error('Order submission error:', error)

            setSubmitError(
                error.message || 'Something went wrong. Please try again.'
            )
        } finally {
            setIsSubmitting(false)
        }
    }

    if (isLoading) {
        return (
            <main className="cart-page">
                <div className="cart-status">
                    <p>Gathering your crochets...</p>
                </div>
            </main>
        )
    }

    if (loadError) {
        return (
            <main className="cart-page">
                <div className="cart-status">
                    <h1>Oh no!</h1>
                    <p>{loadError}</p>

                    <button
                        type="button"
                        className="cart-secondary-button"
                        onClick={() => setRefreshCount((count) => count + 1)}
                    >
                        Try again
                    </button>
                </div>
            </main>
        )
    }

    if (orderResult) {
        return (
            <main className="cart-page">
                <div className="cart-success">
                    <span className="cart-success-icon">♡</span>

                    <h1>Your request is in!</h1>

                    <p>
                        Thank you for choosing LOONYCROCHET.
                        Your order request has been submitted successfully.
                    </p>

                    {orderResult.order_number != null && (
                        <p className="cart-order-number">
                            Order number: #{orderResult.order_number}
                        </p>
                    )}

                    <p>
                        This is a request, not an instant purchase.
                        Your affiliate will help confirm the details with you.
                    </p>

                    <Link to="/" className="cart-primary-link">
                        Explore more crochets
                    </Link>
                </div>
            </main>
        )
    }

    if (cartItems.length === 0) {
        return (
            <main className="cart-page">
                <div className="cart-empty">
                    <span className="cart-empty-icon">♡</span>

                    <h1>Your basket is empty!</h1>

                    <p>
                        Looks like you haven't picked any crochets yet.
                        There's plenty of handmade goodness waiting for you.
                    </p>

                    <Link to="/" className="cart-primary-link">
                        Browse products
                    </Link>
                </div>
            </main>
        )
    }

    return (
        <main className="cart-page">
            <header className="cart-page-header">
                <p className="cart-eyebrow">A little handmade goodness</p>
                <h1>Your Basket</h1>
                <p>
                    Take a look at your picks before sending your order request.
                </p>
            </header>

            <div className="cart-layout">

                {/* PRODUCTS PAPER */}

                <section
                    className={`cart-paper cart-products ${
                        activeSection === 'products' ? 'is-open' : ''
                    }`}
                >
                    <button
                        className="cart-mobile-heading"
                        type="button"
                        aria-expanded={activeSection === 'products'}
                        onClick={() => toggleSection('products')}
                    >
                        <span>
                            Your Products ({itemCount})
                        </span>

                        <span>
                            {activeSection === 'products' ? '−' : '+'}
                        </span>
                    </button>

                    <div className="cart-paper-content">
                        <div className="cart-section-heading">
                            <h2>Your Products</h2>
                            <span>{itemCount} item{itemCount !== 1 ? 's' : ''}</span>
                        </div>

                        <div className="cart-product-list">
                            {cartProducts.map((product) => (
                                <CartItem
                                    key={product.id}
                                    product={product}
                                    quantity={product.quantity}
                                    onUpdateQuantity={updateQuantity}
                                    onRemove={removeFromCart}
                                />
                            ))}

                            {missingCartItems.map((item) => (
                                <div
                                    className="cart-missing-item"
                                    key={item.id}
                                >
                                    <div>
                                        <strong>Product unavailable</strong>
                                        <p>
                                            This product could not be found.
                                            Please remove it from your basket.
                                        </p>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => removeFromCart(item.id)}
                                    >
                                        Remove
                                    </button>
                                </div>
                            ))}
                        </div>

                        {cartValidationMessage && (
                            <p className="cart-validation-message" role="alert">
                                {cartValidationMessage}
                            </p>
                        )}

                        <p className="cart-small-note">
                            Your basket is saved on this device, so you can
                            come back to it later.
                        </p>
                    </div>
                </section>

                <div className="cart-divider" aria-hidden="true" />

                {/* BILLING PAPER */}

                <section
                    className={`cart-paper cart-billing ${
                        activeSection === 'billing' ? 'is-open' : ''
                    }`}
                >
                    <button
                        className="cart-mobile-heading"
                        type="button"
                        aria-expanded={activeSection === 'billing'}
                        onClick={() => toggleSection('billing')}
                    >
                        <span>Your Bill & Details</span>

                        <span>
                            {activeSection === 'billing' ? '−' : '+'}
                        </span>
                    </button>

                    <div className="cart-paper-content">
                        <div className="cart-section-heading">
                            <h2>Your Bill</h2>
                            <span>Order summary</span>
                        </div>

                        <div className="cart-bill-items">
                            {cartProducts.map((product) => (
                                <div
                                    className="cart-bill-row"
                                    key={product.id}
                                >
                                    <span>
                                        {product.name} × {product.quantity}
                                    </span>

                                    <span>
                                        {formatPrice(
                                            Number(product.price) * product.quantity
                                        )}
                                    </span>
                                </div>
                            ))}

                            {missingCartItems.length > 0 && (
                                <p className="cart-bill-warning">
                                    Unavailable products are excluded from this total.
                                </p>
                            )}
                        </div>

                        <div className="cart-bill-summary">
                            <div className="cart-bill-row cart-bill-subtotal">
                                <span>Subtotal</span>
                                <span>{formatPrice(subtotal)}</span>
                            </div>

                            <div className="cart-coupon">
                                <label
                                    className="cart-coupon-label"
                                    htmlFor="cart-coupon-code"
                                >
                                    Have a coupon?
                                </label>

                                <div className="cart-coupon-controls">
                                    <input
                                        id="cart-coupon-code"
                                        className="cart-coupon-input"
                                        type="text"
                                        value={couponInput}
                                        onChange={handleCouponChange}
                                        onKeyDown={handleCouponKeyDown}
                                        placeholder="Enter coupon code"
                                        maxLength={50}
                                        autoComplete="off"
                                        autoCapitalize="characters"
                                        spellCheck={false}
                                        disabled={isCheckingCoupon}
                                        aria-describedby={
                                            couponNotice
                                                ? 'cart-coupon-message'
                                                : undefined
                                        }
                                    />

                                    <button
                                        className="cart-coupon-apply"
                                        type="button"
                                        onClick={handleApplyCoupon}
                                        disabled={
                                            isCheckingCoupon ||
                                            isCouponApplied ||
                                            !isCartValid ||
                                            !couponInput.trim()
                                        }
                                        aria-busy={isCheckingCoupon}
                                    >
                                        {isCheckingCoupon
                                            ? 'Checking...'
                                            : isCouponApplied
                                                ? 'Applied'
                                                : 'Apply'}
                                    </button>
                                </div>

                                {couponNotice && (
                                    <p
                                        id="cart-coupon-message"
                                        className={`cart-coupon-message is-${couponNotice.type}`}
                                        role={
                                            couponNotice.type === 'error'
                                                ? 'alert'
                                                : 'status'
                                        }
                                    >
                                        {couponNotice.text}
                                    </p>
                                )}

                                {activeCoupon && (
                                    <div className="cart-coupon-applied">
                                        <span>
                                            <strong>{activeCoupon.code}</strong>{' '}
                                            applied
                                        </span>

                                        <button
                                            className="cart-coupon-remove"
                                            type="button"
                                            onClick={handleRemoveCoupon}
                                            aria-label={`Remove coupon ${activeCoupon.code}`}
                                        >
                                            Remove
                                        </button>
                                    </div>
                                )}
                            </div>

                            {activeCoupon && (
                                <div className="cart-bill-row cart-bill-discount">
                                    <span>{activeCoupon.code}</span>
                                    <span>−{formatPrice(couponDiscount)}</span>
                                </div>
                            )}
                        </div>

                        <div className="cart-bill-total">
                            <span>Estimated total</span>
                            <strong>{formatPrice(total)}</strong>
                        </div>

                        <p className="cart-payment-note">
                            No payment is collected here. This sends an order
                            request for your affiliate to help confirm.
                        </p>

                        <form
                            className="cart-customer-form"
                            onSubmit={handleSubmit}
                        >
                            <h3>Your Details</h3>

                            <label htmlFor="cart-full-name">
                                Full Name
                                <input
                                    id="cart-full-name"
                                    name="fullName"
                                    type="text"
                                    value={customerDetails.fullName}
                                    onChange={handleCustomerChange}
                                    placeholder="Your name"
                                    maxLength={100}
                                    autoComplete="name"
                                    required
                                />
                            </label>

                            <label htmlFor="cart-phone">
                                WhatsApp Number
                                <input
                                    id="cart-phone"
                                    name="phone"
                                    type="tel"
                                    value={customerDetails.phone}
                                    onChange={handleCustomerChange}
                                    placeholder="Your WhatsApp number"
                                    minLength={7}
                                    maxLength={20}
                                    pattern="[+]?[0-9() -]{7,20}"
                                    autoComplete="tel"
                                    required
                                />
                            </label>

                            <label htmlFor="cart-email">
                                Email <span>(optional)</span>
                                <input
                                    id="cart-email"
                                    name="email"
                                    type="email"
                                    value={customerDetails.email}
                                    onChange={handleCustomerChange}
                                    placeholder="you@example.com"
                                    maxLength={254}
                                    autoComplete="email"
                                />
                            </label>

                            <div className="cart-field">
                                <label htmlFor="cart-location">
                                    Location
                                    <select
                                        id="cart-location"
                                        name="locationId"
                                        value={customerDetails.locationId}
                                        onChange={handleCustomerChange}
                                        disabled={locationsUnavailable}
                                        required
                                    >
                                        <option value="">
                                            {locationPlaceholder}
                                        </option>

                                        {locations.map((location) => (
                                            <option
                                                key={location.id}
                                                value={location.id}
                                            >
                                                {location.name}
                                            </option>
                                        ))}
                                    </select>
                                </label>

                                {locationsError && (
                                    <p
                                        className="cart-field-note is-error"
                                        role="alert"
                                    >
                                        {locationsError}

                                        <button
                                            className="cart-field-retry"
                                            type="button"
                                            onClick={() => setLocationsRefreshCount(
                                                (count) => count + 1
                                            )}
                                        >
                                            Try again
                                        </button>
                                    </p>
                                )}

                                {!locationsLoading &&
                                    !locationsError &&
                                    locations.length === 0 && (
                                        <p className="cart-field-note">
                                            We aren't taking orders for any
                                            locations right now. Please check
                                            back soon.
                                        </p>
                                    )}
                            </div>

                            <label htmlFor="cart-affiliate-code">
                                Affiliate Code
                                <input
                                    id="cart-affiliate-code"
                                    name="affiliateCode"
                                    type="text"
                                    value={customerDetails.affiliateCode}
                                    onChange={handleCustomerChange}
                                    placeholder="Enter your affiliate code"
                                    maxLength={80}
                                    required
                                />
                            </label>

                            <label htmlFor="cart-notes">
                                Order Notes <span>(optional)</span>
                                <textarea
                                    id="cart-notes"
                                    name="notes"
                                    value={customerDetails.notes}
                                    onChange={handleCustomerChange}
                                    placeholder="Anything you'd like us to know?"
                                    rows={3}
                                    maxLength={1000}
                                />
                            </label>

                            {submitError && (
                                <p className="cart-submit-error" role="alert">
                                    {submitError}
                                </p>
                            )}

                            <button
                                className="cart-submit"
                                type="submit"
                                disabled={
                                    isSubmitting ||
                                    !isCartValid ||
                                    locationsUnavailable
                                }
                            >
                                {isSubmitting
                                    ? 'Sending your request...'
                                    : 'Submit Order Request'}
                            </button>

                            <p className="cart-submit-note">
                                By submitting, you're requesting an order.
                                Your affiliate will help confirm it with you.
                            </p>
                        </form>
                    </div>
                </section>

            </div>
        </main>
    )
}

export default Cart