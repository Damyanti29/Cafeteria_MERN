import React, { useState } from 'react'
import './Navbar.css'
import { assets } from '../../assets/frontend_assets/assets'
import { Link ,useLocation,useNavigate} from 'react-router-dom';
import { useContext } from 'react';
import { StoreContext } from '../context/StoreContext';


const Navbar = ({setShowLogin}) => {

    const [menu,setMenu]=useState("menu");
    const {getTotalCartAmount,token,setToken,searchQuery,setSearchQuery}=useContext(StoreContext)
    const [searchOpen,setSearchOpen]=useState(false);

    const navigate = useNavigate();
    const {pathname} = useLocation();

    // Results appear in the dish list on the home page, so go there and scroll to it.
    const showResults =()=>{
      const scroll =()=>document.getElementById("food-display")?.scrollIntoView({behavior:"smooth"});
      if (pathname!=="/") {
        navigate("/");
        setTimeout(scroll,300);
      } else {
        scroll();
      }
    }
    const onSearchChange =(event)=>{
      setSearchQuery(event.target.value);
      if (pathname!=="/") showResults();
    }
    const closeSearch =()=>{
      setSearchQuery("");
      setSearchOpen(false);
    }

    const logout =()=>{
      localStorage.removeItem("token");
      setToken("");
      navigate("/");

    }

  return (
    <div className="navBar">
       <Link to="/"><img src={assets.logo} alt="" className="logo" /></Link>
      <ul className="navbar-menu">
        <Link to="/" onClick={()=>setMenu("home")}className={menu==="home"?"active":""}>Home</Link>
        <a  href="#Explore" onClick={()=>setMenu("menu")} className={menu==="menu"?"active":""}>Menu</a>
        <a href="#app-download" onClick={()=>setMenu("mobile")}className={menu==="mobile"?"active":""}>Mobile-Download</a>
        <a href="#footer" onClick={()=>setMenu("contact-us")}className={menu==="contact-us"?"active":""}>Contact Us</a>
      </ul>
      <div className="navbar-right">
        <form className="navbar-search-box" role="search" onSubmit={(e)=>{e.preventDefault();showResults();}}>
          {searchOpen && (
            <>
              <input
                type="search"
                value={searchQuery}
                onChange={onSearchChange}
                onKeyDown={(e)=>{ if (e.key==="Escape") closeSearch(); }}
                placeholder="Search dishes..."
                aria-label="Search dishes"
                autoFocus
              />
              <button type="button" className="navbar-search-clear" onClick={closeSearch} aria-label="Close search">&times;</button>
            </>
          )}
          <button
            type={searchOpen?"submit":"button"}
            className="navbar-search-toggle"
            onClick={(e)=>{ if (!searchOpen) { e.preventDefault(); setSearchOpen(true); } }}
            aria-label="Search"
          >
            <img src={assets.search_icon} alt="" />
          </button>
        </form>
        <div className="navbar-search">
           <Link to="/cart"><img src={assets.basket_icon} alt=""  /></Link> 
            <div className={getTotalCartAmount()===0?"":"dot"}></div>
        </div>
        {!token?<button onClick={()=>setShowLogin(true)}>sign up</button>:
        <div className="navbar-profile">
          <img src={assets.profile_icon} alt="My account" onClick={()=>navigate('/account')} />
          <ul className="nav-dropdown">
            <li onClick={()=>navigate('/account')}><img src={assets.profile_icon} alt="" /><p>My Account</p></li>
            <hr/>
            <li onClick={()=>navigate('/account#my-orders')}> <img src={assets.bag_icon} alt="" /><p>Orders</p></li>
            <hr/>
            <li onClick={logout}><img src={assets.logout_icon} alt="" /><p>LogOut</p></li>
          
          </ul>

        </div>  
        }
        
      </div>
    </div>
  )
}

export default Navbar
