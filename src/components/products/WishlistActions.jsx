
import shoppingBagIcon from '../../assets/icons/shoppingBag.svg'
import favouriteMinusIcon from '../../assets/icons/favouriteMinus.svg'

import './ProductComponents.css'

function WishlistActions({ onRemove, onAddToCart }) {
    return (
        <div className="wishlist-actions">

            <button
                className="favouriteButton"
                title="Remove from wishlist"
                type="button"
                onClick={(event) => {
                    event.stopPropagation()
                    onRemove?.()
                }}
            >
                <img src={favouriteMinusIcon} className="buttonIcon" alt="" />
            </button>

            <button
                className="cartButton"
                title="Add to cart"
                type="button"
                onClick={(event) => {
                    event.stopPropagation()
                    onAddToCart?.()
                }}
            >
                <img src={shoppingBagIcon} className="buttonIcon" alt="" />
            </button>

        </div>
    )
}

export default WishlistActions
