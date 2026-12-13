import favouriteIcon from '../../assets/icons/favourite.svg'
import shoppingBagIcon from '../../assets/icons/shoppingBag.svg'

import './ProductComponents.css'

function ProductSquare() {
    return (
        <article className="product-square">

            <img className="productPicture" alt="" />

            <h2 className="productName"></h2>

            <p className="productDescription">nil</p>

            <span className="productPrice">00</span>

            <div className="productActions">
                <button className="favouriteButton" title="Add to wishlist" type="button">
                    <img src = {favouriteIcon} className = "buttonIcon" alt = ""/>
                </button>

                <button className="cartButton" title="Add to cart" type="button">
                    <img src = {shoppingBagIcon} className = "buttonIcon" alt = ""/>
                </button>
            </div>

        </article>
    )
}

export default ProductSquare