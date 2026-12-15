
import './ProductComponents.css'

import fullFavouriteIcon from '../../assets/icons/fullFavourite.svg'
import favouriteIcon from '../../assets/icons/favourite.svg'
import shoppingBagIcon from '../../assets/icons/shoppingBag.svg'

import useWishlist from '../../hooks/useWishlist'

function ProductDetail({ product, onClose }) {
    const { toggleWishlist, isWishlisted } = useWishlist()

    if (!product) return null

    const isFavourite = isWishlisted(product.id)

    return (
        <section className="product-detail">
            <button
                type="button"
                className="product-detail-close"
                title="Close product"
                onClick={onClose}
            >
                ×
            </button>

            <div className="product-detail-gallery">
                {product.image_url ? (
                    <img
                        className="product-detail-image"
                        src={product.image_url}
                        alt={product.name}
                    />
                ) : (
                    <div className="product-detail-image" />
                )}
            </div>

            <div className="product-detail-info">
                <h1 className="product-detail-name">
                    {product.name}
                </h1>

                <p className="product-detail-description">
                    {product.description}
                </p>

                <span className="product-detail-price">
                    {product.price !== null && product.price !== undefined
                        ? `₹${Number(product.price).toLocaleString('en-IN')}`
                        : 'Price unavailable'}
                </span>

                <div className="product-detail-actions">
                    <button
                        type="button"
                        className={`favouriteButton${isFavourite ? ' is-favourited' : ''}`}
                        title={isFavourite ? 'Remove from wishlist' : 'Add to wishlist'}
                        aria-pressed={isFavourite}
                        onClick={() => toggleWishlist(product.id)}
                    >
                        <img
                            src={isFavourite ? fullFavouriteIcon : favouriteIcon}
                            className="buttonIcon"
                            alt=""
                        />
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
