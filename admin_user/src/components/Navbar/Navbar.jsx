import React from 'react'
import './Navbar.css'
import {assets} from '../../assets/assets'
const Navbar = ({onLogout}) => {
  return (
    <div className='navbar'>
      <img src={assets.logo} alt="" className='logo' />
      {onLogout && <button type='button' className='logout-btn' onClick={onLogout}>Logout</button>}
      <img src={assets.profile_image} alt="" className='profile'/>
      
    </div>
  )
}

export default Navbar
