
import { Link } from 'react-router-dom'

import storefrontIcon from '../assets/icons/storefront.svg'
import favouriteIcon from '../assets/icons/favourite.svg'
import shoppingBagIcon from '../assets/icons/shoppingBag.svg'
import groupIcon from '../assets/icons/group.svg'

import './Navbar.css'

function Navbar() {
    return (
        <nav className="navbar">
            <Link to="/" className="navbar-item" title="Products">
                <img src={storefrontIcon} alt="Products" />
            </Link>

            <Link to="/wishlist" className="navbar-item" title="Wishlist">
                <img src={favouriteIcon} alt="Wishlist" />
            </Link>

            <Link to="/cart" className="navbar-item" title="Cart">
                <img src={shoppingBagIcon} alt="Cart" />
            </Link>

            <Link to="/about" className="navbar-item" title="About">
                <img src={groupIcon} alt="About" />
            </Link>
        </nav>
    )
}

export default Navbar
