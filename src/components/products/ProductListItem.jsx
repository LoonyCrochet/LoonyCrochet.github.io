
import WishlistActions from './WishlistActions'

import './ProductComponents.css'

function ProductListItem({
    product,
    onRemove,
    onClick,
    onAddToCart
}) {
    if (!product) return null

    return (
        <article
            className="product-list-item"
            onClick={onClick}
            onKeyDown={(event) => {
                if (event.target !== event.currentTarget) return

                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    onClick?.()
                }
            }}
            tabIndex={0}
            role="group"
            aria-label={`${product.name}, view details`}
        >
            {product.image_url ? (
                <img
                    className="productPicture"
                    src={product.image_url}
                    alt={product.name}
                />
            ) : (
                <div
                    className="productPicture"
                    role="img"
                    aria-label={`${product.name} image unavailable`}
                />
            )}

            <div className="product-list-info">
                <h3 className="productName">{product.name}</h3>

                <span className="productPrice">
                    {product.price !== null && product.price !== undefined
                        ? `₹${Number(product.price).toLocaleString('en-IN')}`
                        : 'Price unavailable'}
                </span>
            </div>

            <div className="product-list-actions">
                <WishlistActions
                    onRemove={onRemove}
                    onAddToCart={onAddToCart}
                />
            </div>
        </article>
    )
}

export default ProductListItem
