import shoppingBagIcon from '../../assets/icons/shoppingBag.svg'
import favouriteMinusIcon from '../../assets/icons/favouriteMinus.svg'

import './ProductComponents.css'

function WishlistActions() {
    return (
        <div className="wishlist-actions">

            <button className="favouriteButton" title="Remove from wishlist" type="button">
                <img src = {favouriteMinusIcon} className = "buttonIcon" alt = ""/>
            </button>

            <button className="cartButton" title="Add to cart" type="button">
                <img src = {shoppingBagIcon} className = "buttonIcon" alt = ""/>
            </button>

        </div>
    )
}

export default WishlistActions