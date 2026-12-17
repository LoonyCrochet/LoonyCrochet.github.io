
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

type Product = {
    id: string
    name: string
    price: number | string
    is_available: boolean
    maker_id: string | null
}

Deno.serve(async (request: Request) => {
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
        const { coupon_code, items } = body

        if (
            typeof coupon_code !== 'string' ||
            !coupon_code.trim() ||
            coupon_code.length > 50
        ) {
            return respond({ error: 'Please enter a valid coupon code.' }, 400)
        }

        if (
            !Array.isArray(items) ||
            items.length === 0 ||
            items.length > 50
        ) {
            return respond({ error: 'Your basket is empty or invalid.' }, 400)
        }

        const quantities = new Map<string, number>()

        for (const item of items) {
            if (
                !item ||
                typeof item.id !== 'string' ||
                !uuidPattern.test(item.id)
            ) {
                return respond({ error: 'Invalid product in basket.' }, 400)
            }

            const quantity = Number(item.quantity)

            if (
                !Number.isInteger(quantity) ||
                quantity < 1 ||
                quantity > 99
            ) {
                return respond({ error: 'Invalid product quantity.' }, 400)
            }

            quantities.set(
                item.id,
                (quantities.get(item.id) || 0) + quantity
            )
        }

        for (const quantity of quantities.values()) {
            if (quantity > 99) {
                return respond({ error: 'Product quantity is too high.' }, 400)
            }
        }

        const productIds = [...quantities.keys()]

        const { data, error: productsError } = await supabase
            .from('products')
            .select('id, name, price, is_available, maker_id')
            .in('id', productIds)

        if (productsError) throw productsError

        const products = (data || []) as Product[]

        if (products.length !== productIds.length) {
            return respond({
                error: 'One or more products no longer exist.'
            }, 400)
        }

        if (products.some((product) => !product.is_available)) {
            return respond({
                error: 'One or more products are unavailable.'
            }, 400)
        }

        const makerIds = new Set(
            products.map((product) => product.maker_id)
        )

        if (makerIds.size !== 1 || makerIds.has(null)) {
            return respond({
                error: 'All products must belong to the same maker.'
            }, 400)
        }

        const subtotalInPaise = products.reduce((total, product) => {
            const price = Number(product.price)

            if (!Number.isFinite(price) || price < 0) {
                throw new Error('A product has an invalid price.')
            }

            const priceInPaise = Math.round(price * 100)
            const quantity = quantities.get(product.id)!

            return total + priceInPaise * quantity
        }, 0)

        const subtotal = subtotalInPaise / 100

        const normalizedCode = coupon_code.trim().toUpperCase()

        const { data: coupon, error: couponError } = await supabase
            .from('coupons')
            .select(
                'id, code, discount_type, discount_value, is_active, expires_at, max_uses, times_used'
            )
            .eq('code', normalizedCode)
            .maybeSingle()

        if (couponError) throw couponError

        if (!coupon) {
            return respond({ error: 'That coupon code is not valid.' }, 400)
        }

        if (!coupon.is_active) {
            return respond({ error: 'This coupon is inactive.' }, 400)
        }

        if (
            coupon.expires_at &&
            new Date(coupon.expires_at).getTime() <= Date.now()
        ) {
            return respond({ error: 'This coupon has expired.' }, 400)
        }

        if (
            coupon.max_uses !== null &&
            coupon.times_used >= coupon.max_uses
        ) {
            return respond({
                error: 'This coupon has reached its usage limit.'
            }, 400)
        }

        const discountValue = Number(coupon.discount_value)

        if (!Number.isFinite(discountValue) || discountValue <= 0) {
            throw new Error('The coupon has an invalid discount.')
        }

        let discountInPaise = 0

        if (coupon.discount_type === 'percentage') {
            discountInPaise = Math.round(
                subtotalInPaise * discountValue / 100
            )
        } else if (coupon.discount_type === 'fixed') {
            discountInPaise = Math.round(discountValue * 100)
        } else {
            throw new Error('The coupon has an unsupported discount type.')
        }

        discountInPaise = Math.min(
            discountInPaise,
            subtotalInPaise
        )

        const discount = discountInPaise / 100
        const total = (subtotalInPaise - discountInPaise) / 100

        return respond({
            success: true,
            coupon: {
                id: coupon.id,
                code: coupon.code
            },
            subtotal,
            discount,
            total
        })

    } catch (error) {
        console.error('Coupon validation error:', error)

        return respond({
            error: 'Something went wrong while checking your coupon.'
        }, 500)
    }
})
