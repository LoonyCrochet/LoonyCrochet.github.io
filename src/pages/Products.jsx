
import { useEffect, useState } from 'react'

import { supabase } from '../lib/supabase'
import ProductSquare from '../components/products/ProductSquare'
import ProductDetail from '../components/products/ProductDetail'

import './Products.css'
import logo from '../../loonycrochet.png'

function Products() {
    const [products, setProducts] = useState([])
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState(null)
    const [selectedProduct, setSelectedProduct] = useState(null)

    useEffect(() => {
        let isMounted = true

        async function fetchProducts() {
            try {
                const { data, error } = await supabase
                    .from('products')
                    .select('id, name, slug, description, price, image_url, maker_id, is_available, created_at')
                    .eq('is_available', true)
                    .order('created_at', { ascending: false })

                if (!isMounted) return

                if (error) {
                    setError(error.message)
                } else {
                    setProducts(data ?? [])
                }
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

        fetchProducts()

        return () => {
            isMounted = false
        }
    }, [])

    return (
        <main className="products-page">
            <section className="products-header">
                <img
                    src={logo}
                    alt="LOONYCROCHET"
                    className="site-logo site-logo--hero"
                />

                <p className="products-subtitle">
                    Thoughtfully crocheted, stitch by stitch.
                </p>
            </section>

            <section className="products-section">
                <div className="products-section-heading">
                    <h2>Our Collection</h2>

                    <p className="products-count">
                        {products.length} lovely creations
                    </p>
                </div>

                {isLoading && (
                    <p>Gathering our little creations...</p>
                )}

                {error && (
                    <p role="alert">
                        Couldn't load products: {error}
                    </p>
                )}

                {!isLoading && !error && products.length === 0 && (
                    <p>No products are available just yet.</p>
                )}

                {!isLoading && !error && products.length > 0 && (
                    <div className="products-grid">
                        {products.map((product) => (
                            <ProductSquare
                                key={product.id}
                                id={product.id}
                                name={product.name}
                                description={product.description}
                                price={product.price}
                                imageUrl={
                                    supabase.storage
                                        .from('product-images')
                                        .getPublicUrl(product.image_url).data.publicUrl
                                }
                                onClick={() => setSelectedProduct(product)}
                            />

                        ))}
                    </div>
                )}
            </section>

            {selectedProduct && (
                <ProductDetail
                    product={selectedProduct}
                    onClose={() => setSelectedProduct(null)}
                />
            )}
            <div style = {{textAlign: 'center'}}>
            <h3 style={{ fontWeight: '250', fontSize: '12px'}}>
                <b>Disclaimer:</b> Product images may differ slightly from the actual crochet you receive. Don't worry though, it's still gonna be peak!
            </h3>
            </div>
        </main>
    )
}

export default Products
