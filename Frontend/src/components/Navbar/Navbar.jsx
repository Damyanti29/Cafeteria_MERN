import React, { useRef, useContext, useEffect, useState } from 'react'
import './Navbar.css'
import { assets } from '../../assets/frontend_assets/assets'
import { Link, useLocation, useNavigate, useNavigationType } from 'react-router-dom'
import { StoreContext } from '../context/StoreContext'
import SearchBar from './SearchBar'
import { useGoToSection } from '../../utils/useGoToSection'

// Each link scrolls to a part of the home page.
const LINKS = [
  {label:"Home",target:"top"},
  {label:"Menu",target:"Explore"},
  {label:"Mobile App",target:"app-download"},
  {label:"Contact Us",target:"footer"},
]

const Navbar = ({setShowLogin}) => {
  const [active,setActive] = useState("top")
  const [menuOpen,setMenuOpen] = useState(false)
  const {cartItem,token,setToken} = useContext(StoreContext)
  const navigate = useNavigate()
  const {pathname} = useLocation()
  const lastPage = useRef(pathname)
  const navigationType = useNavigationType()

  // A newly opened page starts at the top. The browser's Back button keeps its own position.
  useEffect(()=>{
    // Opening a dish changes the address but not the page, so the menu stays where it was.
    if (lastPage.current===pathname) return
    lastPage.current = pathname
    if (navigationType!=="POP") window.scrollTo({top:0,behavior:"instant"})
  },[pathname,navigationType])

  const itemCount = Object.values(cartItem ?? {}).reduce((total,quantity)=>total+Math.max(Number(quantity) || 0,0),0)

  // Goes to a part of the home page, opening the home page first when needed.
  const goToSection = useGoToSection()
  const goTo = (target)=>{
    setMenuOpen(false)
    goToSection(target)
  }

  const openPage = (path)=>{
    setMenuOpen(false)
    navigate(path)
  }

  const logout = ()=>{
    localStorage.removeItem("token")
    setToken("")
    openPage("/")
  }

  return (
    <header className='navBar'>
      <div className='navbar-inner'>
        <button type='button' className='navbar-toggle' onClick={()=>setMenuOpen((open)=>!open)}
          aria-expanded={menuOpen} aria-controls='navbar-menu' aria-label={menuOpen ? "Close menu" : "Open menu"}>
          <span /><span /><span />
        </button>

        <Link to='/' className='navbar-logo' onClick={()=>{ setActive("top"); goTo("top") }}><img src={assets.logo} alt='Cafeteria home' /></Link>

        <nav id='navbar-menu' className={`navbar-menu ${menuOpen ? "open" : ""}`} aria-label='Main menu'>
          {LINKS.map(({label,target})=>(
            <button key={target} type='button' onClick={()=>{ setActive(target); goTo(target) }}
              className={pathname==="/" && active===target ? "selected" : ""}>{label}</button>
          ))}
          {token && (
            <div className='navbar-menu-account'>
              <button type='button' onClick={()=>openPage("/account")}>My Account</button>
              <button type='button' onClick={logout}>Log out</button>
            </div>
          )}
        </nav>

        <div className='navbar-search'>
          <SearchBar onSearch={()=>goTo("food-display")} />
        </div>

        <div className='navbar-right'>
          <Link to='/cart' className='navbar-basket' onClick={()=>setMenuOpen(false)}
            aria-label={`Basket, ${itemCount} ${itemCount===1 ? "item" : "items"}`}>
            <img src={assets.basket_icon} alt='' />
            {itemCount>0 && <span className='navbar-count'>{itemCount>99 ? "99+" : itemCount}</span>}
          </Link>
          {!token ? <button type='button' className='navbar-signup' onClick={()=>{ setMenuOpen(false); setShowLogin(true) }}>Sign up</button> :
            <div className='navbar-profile'>
              <button type='button' className='navbar-profile-button' onClick={()=>openPage("/account")} aria-label='My account'>
                <img src={assets.profile_icon} alt='' />
              </button>
              <div className='nav-dropdown'>
                <button type='button' onClick={()=>openPage("/account")}><img src={assets.profile_icon} alt='' />My Account</button>
                <button type='button' onClick={()=>openPage("/account#my-orders")}><img src={assets.bag_icon} alt='' />Orders</button>
                <button type='button' onClick={logout}><img src={assets.logout_icon} alt='' />Log out</button>
              </div>
            </div>
          }
        </div>
      </div>
    </header>
  )
}

export default Navbar
