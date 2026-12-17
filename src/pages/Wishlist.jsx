
import { useEffect, useState } from 'react'

import { supabase } from '../lib/supabase'
import useWishlist from '../hooks/useWishlist'
import useCart from '../hooks/useCart'
import ProductListItem from '../components/products/ProductListItem'
import ProductDetail from '../components/products/ProductDetail'

import './Wishlist.css'

function Wishlist() {
    const [selectedProduct, setSelectedProduct] = useState(null)
    const { wishlistIds, removeFromWishlist } = useWishlist()
    const { addToCart } = useCart()

    const [products, setProducts] = useState([])
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState(null)
    const [missingCount, setMissingCount] = useState(0)

    useEffect(() => {
        let isMounted = true

        async function fetchWishlistProducts() {
            setIsLoading(true)
            setError(null)

            if (wishlistIds.length === 0) {
                setProducts([])
                setMissingCount(0)
                setIsLoading(false)
                return
            }

            try {
                const { data, error } = await supabase
                    .from('products')
                    .select('id, name, slug, description, price, image_url, maker_id, is_available, created_at')
                    .in('id', wishlistIds)

                if (!isMounted) return

                if (error) {
                    setError(error.message)
                    return
                }

                const fetchedProducts = data ?? []

                // Keep products in the same order as their saved IDs.
                const orderedProducts = wishlistIds
                    .map((id) => fetchedProducts.find(
                        (product) => String(product.id) === id
                    ))
                    .filter(Boolean)

                // Convert image filenames into public Supabase Storage URLs.
                const productsWithImages = orderedProducts.map((product) => ({
                    ...product,
                    image_url: product.image_url
                        ? supabase.storage
                            .from('product-images')
                            .getPublicUrl(product.image_url).data.publicUrl
                        : null
                }))

                setProducts(productsWithImages)
                setMissingCount(wishlistIds.length - orderedProducts.length)
            } catch (err) {
                if (isMounted) {
                    setError(err.message || 'Something went wrong.')
                }
            } finally {
                if (isMounted) {
                    setIsLoading(false)
                }
            }
        }

        fetchWishlistProducts()

        return () => {
            isMounted = false
        }
    }, [wishlistIds])

    return (
        <main className="wishlist-page">
            <section className="wishlist-header">
                <h1 className="wishlist-title">Your Wishlist</h1>
            </section>

            <section className="wishlist-section">
                <div className="wishlist-section-heading">
                    <h2>Your Favourites</h2>

                    <p className="wishlist-count">
                        {wishlistIds.length} saved
                    </p>
                </div>

                {isLoading && (
                    <p className="wishlist-message">
                        Gathering your favourites...
                    </p>
                )}

                {error && (
                    <p className="wishlist-message" role="alert">
                        Couldn't load your wishlist: {error}
                    </p>
                )}

                {!isLoading && !error && products.length === 0 && (
                    <div className="wishlist-empty">
                        <h3>Nothing here just yet!</h3>
                        <p>
                            When you find something lovely, tap its heart
                            and it'll be waiting for you here.
                        </p>
                    </div>
                )}

                {!isLoading && !error && products.length > 0 && (
                    <div className="wishlist-list">
                        {products.map((product) => (
                            <ProductListItem
                                key={product.id}
                                product={product}
                                onRemove={() => removeFromWishlist(product.id)}
                                onClick={() => setSelectedProduct(product)}
                                onAddToCart={() => addToCart(product.id)}
                            />
                        ))}
                    </div>
                )}

                {!isLoading && !error && missingCount > 0 && (
                    <p className="wishlist-message">
                        {missingCount} saved {missingCount === 1 ? 'item is' : 'items are'} no longer available.
                    </p>
                )}
            </section>

            {selectedProduct && (
                <ProductDetail
                    product={selectedProduct}
                    onClose={() => setSelectedProduct(null)}
                />
            )}
        </main>
    )
}

export default Wishlist
