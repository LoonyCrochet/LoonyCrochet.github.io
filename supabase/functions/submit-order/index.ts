import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers':
        'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS'
}

function respond(body: unknown, status = 200) {
    return new Response(JSON.stringify(body), {
        status,
        headers: {
            ...corsHeaders,
            'Content-Type': 'application/json'
        }
    })
}

const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

Deno.serve(async (request) => {
    console.log('[submit-order] Request received:', request.method)

    if (request.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders })
    }

    if (request.method !== 'POST') {
        console.warn('[submit-order] Rejected non-POST request.')
        return respond({ error: 'Method not allowed.' }, 405)
    }

    try {
        const supabaseUrl = Deno.env.get('SUPABASE_URL')
        const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

        if (!supabaseUrl || !serviceRoleKey) {
            console.error('[submit-order] Supabase server configuration is missing.')
            throw new Error('Server configuration is missing.')
        }

        const supabase = createClient(
            supabaseUrl,
            serviceRoleKey,
            {
                auth: {
                    persistSession: false,
                    autoRefreshToken: false
                }
            }
        )

        const body = await request.json()

        const {
            customer_name,
            customer_phone,
            customer_email,
            location_id,
            affiliate_code,
            customer_notes,
            coupon_code,
            items
        } = body

        console.log('[submit-order] Payload received:', {
            itemCount: Array.isArray(items) ? items.length : 0,
            couponProvided: Boolean(coupon_code)
        })

        if (
            typeof customer_name !== 'string' ||
            !customer_name.trim() ||
            customer_name.length > 100 ||
            typeof customer_phone !== 'string' ||
            !customer_phone.trim() ||
            customer_phone.length > 20 ||
            typeof affiliate_code !== 'string' ||
            !affiliate_code.trim() ||
            affiliate_code.length > 80 ||
            typeof location_id !== 'string' ||
            !uuidPattern.test(location_id)
        ) {
            console.warn('[submit-order] Required customer or checkout details are invalid.')
            return respond({
                error: 'Please complete all required details.'
            }, 400)
        }

        if (
            customer_email != null &&
            (
                typeof customer_email !== 'string' ||
                customer_email.length > 254
            )
        ) {
            console.warn('[submit-order] Email validation failed.')
            return respond({ error: 'Invalid email.' }, 400)
        }

        if (
            customer_notes != null &&
            (
                typeof customer_notes !== 'string' ||
                customer_notes.length > 1000
            )
        ) {
            console.warn('[submit-order] Customer notes validation failed.')
            return respond({ error: 'Invalid order notes.' }, 400)
        }

        if (
            coupon_code != null &&
            (
                typeof coupon_code !== 'string' ||
                coupon_code.length > 50
            )
        ) {
            console.warn('[submit-order] Coupon code validation failed.')
            return respond({ error: 'Invalid coupon code.' }, 400)
        }

        if (
            !Array.isArray(items) ||
            items.length === 0 ||
            items.length > 50
        ) {
            console.warn('[submit-order] Basket validation failed.')
            return respond({
                error: 'Your basket is empty or invalid.'
            }, 400)
        }

        const quantities = new Map<string, number>()

        for (const item of items) {
            if (
                !item ||
                typeof item.id !== 'string' ||
                !uuidPattern.test(item.id)
            ) {
                console.warn('[submit-order] Invalid product ID in basket.')
                return respond({
                    error: 'Invalid product in basket.'
                }, 400)
            }

            const quantity = Number(item.quantity)

            if (
                !Number.isInteger(quantity) ||
                quantity < 1 ||
                quantity > 99
            ) {
                console.warn('[submit-order] Invalid product quantity.')
                return respond({
                    error: 'Invalid product quantity.'
                }, 400)
            }

            quantities.set(
                item.id,
                (quantities.get(item.id) || 0) + quantity
            )
        }

        for (const quantity of quantities.values()) {
            if (quantity > 99) {
                console.warn('[submit-order] Combined product quantity exceeds the limit.')
                return respond({
                    error: 'Product quantity is too high.'
                }, 400)
            }
        }

        // Validate affiliate.
        const { data: affiliate, error: affiliateError } = await supabase
            .from('people')
            .select('id')
            .eq('affiliate_code', affiliate_code.trim())
            .eq('is_affiliate', true)
            .eq('is_active', true)
            .maybeSingle()

        if (affiliateError) {
            console.error('[submit-order] Affiliate lookup failed:', affiliateError)
            throw affiliateError
        }

        if (!affiliate) {
            console.warn('[submit-order] Affiliate code was not found or is inactive.')
            return respond({
                error: 'Invalid or inactive affiliate code.'
            }, 400)
        }

        console.log('[submit-order] Affiliate validated.')

        // Validate location.
        const { data: location, error: locationError } = await supabase
            .from('locations')
            .select('id, name')
            .eq('id', location_id)
            .eq('is_active', true)
            .maybeSingle()

        if (locationError) {
            console.error('[submit-order] Location lookup failed:', locationError)
            throw locationError
        }

        if (!location) {
            console.warn('[submit-order] Location was not found or is inactive.')
            return respond({
                error: 'This location is no longer available.'
            }, 400)
        }

        console.log('[submit-order] Location validated:', location.name)

        // Fetch real product information.
        const productIds = [...quantities.keys()]

        const { data: products, error: productsError } = await supabase
            .from('products')
            .select('id, name, price, image_url, maker_id, is_available')
            .in('id', productIds)

        if (productsError) {
            console.error('[submit-order] Product lookup failed:', productsError)
            throw productsError
        }

        if (!products || products.length !== productIds.length) {
            console.warn('[submit-order] One or more products no longer exist.')
            return respond({
                error: 'One or more products no longer exist.'
            }, 400)
        }

        if (products.some((product) => !product.is_available)) {
            console.warn('[submit-order] At least one product is unavailable.')
            return respond({
                error: 'One or more products are unavailable.'
            }, 400)
        }

        // V1 allows only one maker per order.
        const makerIds = new Set(
            products.map((product) => product.maker_id)
        )

        if (makerIds.size !== 1 || makerIds.has(null)) {
            console.warn('[submit-order] Basket contains products from multiple makers.')
            return respond({
                error: 'All products in an order must belong to the same maker.'
            }, 400)
        }

        // Calculate subtotal using database prices.
        const orderItems = products.map((product) => {
            const quantity = quantities.get(product.id)!
            const price = Number(product.price)

            if (!Number.isFinite(price) || price < 0) {
                throw new Error('A product has an invalid price.')
            }

            return {
                product_id: product.id,
                name: product.name,
                price,
                quantity,
                image_url: product.image_url
            }
        })

        const subtotalInPaise = orderItems.reduce(
            (total, item) =>
                total + Math.round(item.price * 100) * item.quantity,
            0
        )

        const subtotal = subtotalInPaise / 100

        const normalizedCouponCode =
            coupon_code?.trim().toUpperCase() || null

        console.log('[submit-order] Validated basket. Creating order transaction...')

        // Create order and apply coupon transactionally.
        const { data: orderData, error: orderError } = await supabase
            .rpc('create_order_with_coupon', {
                p_customer_name: customer_name.trim(),
                p_customer_phone: customer_phone.trim(),
                p_customer_email: customer_email?.trim() || null,
                p_city: location.name,
                p_location_id: location.id,
                p_items: orderItems,
                p_subtotal: subtotal,
                p_maker_id: products[0].maker_id,
                p_affiliate_id: affiliate.id,
                p_customer_notes: customer_notes?.trim() || null,
                p_coupon_code: normalizedCouponCode
            })

        if (orderError) {
            console.error('[submit-order] Order transaction failed:', orderError)

            const message = orderError.message || ''

            if (
                message.toLowerCase().includes('coupon') ||
                message.toLowerCase().includes('location')
            ) {
                return respond({ error: message }, 400)
            }

            throw orderError
        }

        const order = Array.isArray(orderData)
            ? orderData[0]
            : orderData

        if (!order) {
            console.error('[submit-order] Order transaction returned no order data.')
            throw new Error('The order could not be created.')
        }

        console.log('[submit-order] Order created successfully:', {
            orderNumber: order.order_number,
            total: order.total_cost
        })

        // Send a detailed Telegram notification after the order has been saved.
        // Telegram failures must never turn a successful order into a failed checkout.
        try {
            const telegramBotToken = Deno.env.get('TELEGRAM_BOT_TOKEN')?.trim()
            const telegramChatId = Deno.env.get('TELEGRAM_CHAT_ID')?.trim()

            console.log('[telegram] Configuration check:', {
                botTokenConfigured: Boolean(telegramBotToken),
                chatIdConfigured: Boolean(telegramChatId)
            })

            if (!telegramBotToken || !telegramChatId) {
                console.error('[telegram] Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID secret. Notification skipped.')
            } else {
                const formatMoney = (value: unknown) =>
                    `₹${Number(value ?? 0).toFixed(2)}`

                const cleanText = (value: unknown, fallback = 'Not provided') => {
                    if (value == null || String(value).trim() === '') return fallback
                    return String(value).replace(/\r\n/g, '\n').trim()
                }

                const orderSubtotal = Number(order.subtotal ?? subtotal)
                const orderDiscount = Number(order.discount ?? 0)
                const orderTotal = Number(order.total_cost ?? 0)
                const orderCouponCode = order.coupon_code || normalizedCouponCode

                const itemLines = orderItems.map((item) => {
                    const lineTotal = item.price * item.quantity
                    return `• ${item.name}\n  ${item.quantity} × ${formatMoney(item.price)} = ${formatMoney(lineTotal)}`
                })

                const orderHeader = [
                    `🧶 NEW LOONYCROCHET ORDER #${order.order_number}`,
                    '',
                    '👤 CUSTOMER DETAILS',
                    `Name: ${cleanText(customer_name)}`,
                    `Phone: ${cleanText(customer_phone)}`,
                    `Email: ${cleanText(customer_email)}`,
                    '',
                    '📍 ORDER DETAILS',
                    `Pickup location: ${cleanText(location.name)}`,
                    `Affiliate code: ${cleanText(affiliate_code)}`,
                    `Order ID: ${cleanText(order.id)}`,
                    `Received: ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} (IST)`,
                    '',
                    '🛍️ ITEMS'
                ].join('\n')

                const orderSummary = [
                    '',
                    '💰 PAYMENT SUMMARY',
                    `Subtotal: ${formatMoney(orderSubtotal)}`,
                    `Discount: ${formatMoney(orderDiscount)}`,
                    `Coupon: ${cleanText(orderCouponCode, 'None')}`,
                    `TOTAL: ${formatMoney(orderTotal)}`,
                    '',
                    '📝 CUSTOMER NOTES',
                    cleanText(customer_notes, 'No notes added.')
                ].join('\n')

                // Telegram limits each message to 4096 characters. Split long item lists
                // into additional messages rather than silently dropping order details.
                const messageLimit = 1800
                const itemSections: string[] = []
                let currentItemSection = ''

                for (const itemLine of itemLines) {
                    const candidate = currentItemSection
                        ? `${currentItemSection}\n\n${itemLine}`
                        : itemLine

                    if (candidate.length > messageLimit && currentItemSection) {
                        itemSections.push(currentItemSection)
                        currentItemSection = itemLine
                    } else {
                        currentItemSection = candidate
                    }
                }

                if (currentItemSection) itemSections.push(currentItemSection)
                if (itemSections.length === 0) itemSections.push('No items found.')

                const messages = itemSections.map((section, index) => {
                    const heading = itemSections.length > 1
                        ? ` (Items ${index + 1}/${itemSections.length})`
                        : ''
                    const prefix = index === 0
                        ? orderHeader.replace('🛍️ ITEMS', `🛍️ ITEMS${heading}`)
                        : `🧶 ORDER #${order.order_number}${heading}`
                    const suffix = index === itemSections.length - 1
                        ? orderSummary
                        : ''
                    return `${prefix}\n${section}${suffix}`
                })

                console.log('[telegram] Sending detailed order notification:', {
                    orderNumber: order.order_number,
                    itemCount: orderItems.length,
                    messageCount: messages.length,
                    includesCustomerEmail: Boolean(customer_email),
                    includesCustomerNotes: Boolean(customer_notes),
                    includesCoupon: Boolean(orderCouponCode)
                })

                for (let index = 0; index < messages.length; index++) {
                    const telegramResponse = await fetch(
                        `https://api.telegram.org/bot${telegramBotToken}/sendMessage`,
                        {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json'
                            },
                            body: JSON.stringify({
                                chat_id: telegramChatId,
                                text: messages[index],
                                disable_web_page_preview: true
                            }),
                            signal: AbortSignal.timeout(8000)
                        }
                    )

                    const telegramResponseText = await telegramResponse.text()

                    let telegramResult: {
                        ok?: boolean
                        description?: string
                        result?: { message_id?: number }
                    } = {}

                    try {
                        telegramResult = JSON.parse(telegramResponseText)
                    } catch {
                        console.error('[telegram] Response was not valid JSON:', {
                            messagePart: index + 1,
                            httpStatus: telegramResponse.status,
                            responsePreview: telegramResponseText.slice(0, 300)
                        })
                    }

                    if (!telegramResponse.ok || telegramResult.ok !== true) {
                        console.error('[telegram] Notification message failed:', {
                            orderNumber: order.order_number,
                            messagePart: index + 1,
                            messageCount: messages.length,
                            httpStatus: telegramResponse.status,
                            telegramDescription: telegramResult.description || 'No error description returned.'
                        })
                        break
                    }

                    console.log('[telegram] Notification message sent:', {
                        orderNumber: order.order_number,
                        messagePart: index + 1,
                        messageCount: messages.length,
                        messageId: telegramResult.result?.message_id ?? null
                    })
                }
            }
        } catch (notificationError) {
            console.error('[telegram] Could not send detailed notification. Order remains successful:',
                notificationError instanceof Error
                    ? notificationError.message
                    : String(notificationError)
            )
        }

        return respond({
            success: true,
            message: 'Your order request has been submitted!',
            order: {
                id: order.id,
                order_number: order.order_number,
                subtotal: order.subtotal,
                discount: order.discount,
                total_cost: order.total_cost,
                coupon_code: order.coupon_code
            }
        }, 201)

    } catch (error) {
        console.error('[submit-order] Order submission error:',
            error instanceof Error ? error.message : String(error)
        )

        return respond({
            error: 'Something went wrong while submitting your order.'
        }, 500)
    }
})
