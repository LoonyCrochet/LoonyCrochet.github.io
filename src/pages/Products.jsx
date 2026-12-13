
import ProductSquare from '../components/products/ProductSquare'

import './Products.css'

function Products() {
    return (
        <main className="products-page">

            <section className="products-header">
                <h1 className="products-title">
                    A Little Handmade Magic
                </h1>

                <p className="products-subtitle">
                    Thoughtfully crocheted, stitch by stitch.
                </p>
            </section>

            <section className="products-section">

                <div className="products-section-heading">
                    <h2>Our Collection</h2>

                    <p className="products-count">
                        Discover something lovely
                    </p>
                </div>

                <div className="products-grid">
                    <ProductSquare />
                    <ProductSquare />
                    <ProductSquare />
                    <ProductSquare />
                    <ProductSquare />
                    <ProductSquare />
                </div>

            </section>

        </main>
    )
}

export default Products
