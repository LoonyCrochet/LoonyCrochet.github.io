import fullFavouriteIcon from '../../assets/icons/fullFavourite.svg'
import favouriteIcon from '../../assets/icons/favourite.svg'
import shoppingBagIcon from '../../assets/icons/shoppingBag.svg'

import useWishlist from '../../hooks/useWishlist'
import useCart from '../../hooks/useCart'

import './ProductComponents.css'

function ProductSquare({ id, name, description, price, imageUrl, onClick }) {
    const { toggleWishlist, isWishlisted } = useWishlist()
    const { addToCart } = useCart()

    const isFavourite = isWishlisted(id)

    function handleFavouriteClick(event) {
        event.stopPropagation()
        toggleWishlist(id)
    }

    return (
        <article className="product-square" onClick={onClick}>
            {imageUrl ? (
                <img
                    className="productPicture"
                    src={imageUrl}
                    alt={name}
                />
            ) : (
                <div
                    className="productPicture"
                    role="img"
                    aria-label={`${name} image unavailable`}
                />
            )}

            <h2 className="productName">{name}</h2>

            <p className="productDescription">
                {description}
            </p>

            <span className="productPrice">
                {price !== null && price !== undefined
                    ? `₹${Number(price).toLocaleString('en-IN')}`
                    : 'Price unavailable'}
            </span>

            <div className="productActions">
                <button
                    className={`favouriteButton${isFavourite ? ' is-favourited' : ''}`}
                    title={isFavourite ? 'Remove from wishlist' : 'Add to wishlist'}
                    type="button"
                    aria-pressed={isFavourite}
                    onClick={handleFavouriteClick}
                >
                    <img
                        src={isFavourite ? fullFavouriteIcon : favouriteIcon}
                        className="buttonIcon"
                        alt=""
                    />
                </button>

                <button
                    className="cartButton"
                    title="Add to cart"
                    type="button"
                    onClick={(event) => {
                        event.stopPropagation()
                        addToCart(id)
                    }}
                >
                    <img src={shoppingBagIcon} className="buttonIcon" alt="" />
                </button>
            </div>
        </article>
    )
}

export default ProductSquare
