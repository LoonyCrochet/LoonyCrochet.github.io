import './ProductComponents.css'

function ProductListItem() {
    return (
        <article className="product-list-item">

            <img className="productPicture" alt="" />

            <div className="product-list-info">

                <h3 className="productName"></h3>

                <span className="productPrice">00</span>

            </div>

            <div className="product-list-actions">
                {/* WishlistActions or CartActions will go here */}
            </div>

        </article>
    )
}

export default ProductListItem
