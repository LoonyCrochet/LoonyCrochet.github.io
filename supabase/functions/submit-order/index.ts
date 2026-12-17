
import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers':
        'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS'
}

function respond(body: object, status = 200) {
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
    if (request.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders })
    }

    if (request.method !== 'POST') {
        return respond({ error: 'Method not allowed.' }, 405)
    }

    try {
        const supabaseUrl = Deno.env.get('SUPABASE_URL')
        const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

        if (!supabaseUrl || !serviceRoleKey) {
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
            return respond({ error: 'Invalid email.' }, 400)
        }

        if (
            customer_notes != null &&
            (
                typeof customer_notes !== 'string' ||
                customer_notes.length > 1000
            )
        ) {
            return respond({ error: 'Invalid order notes.' }, 400)
        }

        if (
            coupon_code != null &&
            (
                typeof coupon_code !== 'string' ||
                coupon_code.length > 50
            )
        ) {
            return respond({ error: 'Invalid coupon code.' }, 400)
        }

        if (
            !Array.isArray(items) ||
            items.length === 0 ||
            items.length > 50
        ) {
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

        if (affiliateError) throw affiliateError

        if (!affiliate) {
            return respond({
                error: 'Invalid or inactive affiliate code.'
            }, 400)
        }

        // Validate location.
        const { data: location, error: locationError } = await supabase
            .from('locations')
            .select('id, name')
            .eq('id', location_id)
            .eq('is_active', true)
            .maybeSingle()

        if (locationError) throw locationError

        if (!location) {
            return respond({
                error: 'This location is no longer available.'
            }, 400)
        }

        // Fetch real product information.
        const productIds = [...quantities.keys()]

        const { data: products, error: productsError } = await supabase
            .from('products')
            .select('id, name, price, image_url, maker_id, is_available')
            .in('id', productIds)

        if (productsError) throw productsError

        if (!products || products.length !== productIds.length) {
            return respond({
                error: 'One or more products no longer exist.'
            }, 400)
        }

        if (products.some((product) => !product.is_available)) {
            return respond({
                error: 'One or more products are unavailable.'
            }, 400)
        }

        // V1 allows only one maker per order.
        const makerIds = new Set(
            products.map((product) => product.maker_id)
        )

        if (makerIds.size !== 1 || makerIds.has(null)) {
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
            console.error('Order transaction error:', orderError)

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
            throw new Error('The order could not be created.')
        }

        // Send ntfy notification after successful order creation.
        try {
            const ntfyTopic = Deno.env.get('NTFY_TOPIC')
            const ntfyServer = Deno.env.get('NTFY_SERVER')

            if (ntfyTopic && ntfyServer) {
                const notificationBody =
                    `New LOONYCROCHET order #${order.order_number} received!\n` +
                    `Total: ₹${Number(order.total_cost).toFixed(2)}`

                const notificationResponse = await fetch(
                    `${ntfyServer.replace(/\/+$/, '')}/${encodeURIComponent(ntfyTopic)}`,
                    {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'text/plain',
                            'Title': 'New LOONYCROCHET Order',
                            'Priority': 'high',
                            'Tags': 'shopping_bags'
                        },
                        body: notificationBody,
                        signal: AbortSignal.timeout(5000)
                    }
                )

                if (!notificationResponse.ok) {
                    console.error(
                        'ntfy notification failed:',
                        notificationResponse.status
                    )
                }
            }
        } catch (notificationError) {
            console.error(
                'Could not send ntfy notification:',
                notificationError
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
        console.error('Order submission error:', error)

        return respond({
            error: 'Something went wrong while submitting your order.'
        }, 500)
    }
})
