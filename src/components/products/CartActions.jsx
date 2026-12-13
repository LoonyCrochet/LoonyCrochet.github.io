import removeIcon from '../../assets/icons/remove.svg'
import favouriteIcon from '../../assets/icons/favourite.svg'

import './ProductComponents.css'

function CartActions() {
    return (
        <div className="cart-actions">

            <button className="favouriteButton" title="Add to wishlist" type="button">
                <img src = {favouriteIcon} className = "buttonIcon" alt = ""/>
            </button>

            <button className="removeButton" title="Remove from Cart" type="button">
                <img src = {removeIcon} className = "buttonIcon" alt = ""/>
            </button>

        </div>
    )
}

export default CartActions