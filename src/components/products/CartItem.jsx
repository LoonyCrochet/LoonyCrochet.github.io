import './ProductComponents.css'

import removeIcon from '../../assets/icons/remove.svg'

function CartItem({
    product,
    quantity,
    onUpdateQuantity,
    onRemove
}) {
    const isAvailable = product.is_available !== false
    const price = Number(product.price)

    return (
        <div className="cart-item">
            {product.image_url ? (
                <img
                    src={product.image_url}
                    alt={product.name}
                    className="cart-item-image"
                />
            ) : (
                <div className="cart-item-image-placeholder">
                    ♡
                </div>
            )}

            <div className="cart-item-details">
                <h3>{product.name}</h3>

                <p>
                    ₹{Number.isFinite(price) ? price.toFixed(2) : '—'}
                </p>

                {isAvailable ? (
                    <div className="cart-item-quantity">
                        <button
                            type="button"
                            onClick={() => onUpdateQuantity(
                                product.id,
                                quantity - 1
                            )}
                            disabled={quantity <= 1}
                            aria-label={`Decrease ${product.name} quantity`}
                        >
                            −
                        </button>

                        <span>{quantity}</span>

                        <button
                            type="button"
                            onClick={() => onUpdateQuantity(
                                product.id,
                                quantity + 1
                            )}
                            disabled={quantity >= 99}
                            aria-label={`Increase ${product.name} quantity`}
                        >
                            +
                        </button>
                    </div>
                ) : (
                    <p className="cart-item-unavailable">
                        Currently unavailable
                    </p>
                )}
            </div>

            <div className="cart-item-actions">
                <strong>
                    ₹{(
                        (Number.isFinite(price) ? price : 0) * quantity
                    ).toFixed(2)}
                </strong>

                <button
                    type="button"
                    onClick={() => onRemove(product.id)}
                    title="Remove from Cart"
                    aria-label={`Remove ${product.name} from cart`}
                >
                    <img src={removeIcon} alt="" />
                </button>
            </div>
        </div>
    )
}

export default CartItem