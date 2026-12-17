import { supabase } from '../../lib/supabase'
import './ProductComponents.css'

import fullFavouriteIcon from '../../assets/icons/fullFavourite.svg'
import favouriteIcon from '../../assets/icons/favourite.svg'
import shoppingBagIcon from '../../assets/icons/shoppingBag.svg'

import useWishlist from '../../hooks/useWishlist'
import useCart from '../../hooks/useCart'

function ProductDetail({ product, onClose }) {
    const { toggleWishlist, isWishlisted } = useWishlist()
    const { addToCart } = useCart()

    if (!product) return null

    const isFavourite = isWishlisted(product.id)

    const imageUrl = product.image_url
    ? product.image_url.startsWith('http')
        ? product.image_url
        : supabase.storage
            .from('product-images')
            .getPublicUrl(product.image_url).data.publicUrl
    : null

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
                {imageUrl ? (
                    <img
                        className="product-detail-image"
                        src={imageUrl}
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
                        onClick={() => addToCart(product.id)}
                    >
                        <img src={shoppingBagIcon} className="buttonIcon" alt="" />
                    </button>
                </div>
            </div>
        </section>
    )
}

export default ProductDetail
