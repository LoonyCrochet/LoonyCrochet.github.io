
import './ProductComponents.css'

import favouriteIcon from '../../assets/icons/favourite.svg'
import shoppingBagIcon from '../../assets/icons/shoppingBag.svg'

function ProductDetail() {
    return (
        <section className="product-detail">

            <button
                type="button"
                className="product-detail-close"
                title="Close product"
            >
                ×
            </button>

            <div className="product-detail-gallery">
                <img
                    className="product-detail-image"
                    alt=""
                />
            </div>

            <div className="product-detail-info">

                <h1 className="product-detail-name"></h1>

                <p className="product-detail-description"></p>

                <span className="product-detail-price"></span>

                <div className="product-detail-actions">

                    <button
                        type="button"
                        className="favouriteButton"
                        title="Add to wishlist"
                    >
                        <img src={favouriteIcon} className="buttonIcon" alt="" />
                    </button>

                    <button
                        type="button"
                        className="cartButton"
                        title="Add to cart"
                    >
                        <img src={shoppingBagIcon} className="buttonIcon" alt="" />
                    </button>

                </div>

            </div>

        </section>
    )
}

export default ProductDetail
