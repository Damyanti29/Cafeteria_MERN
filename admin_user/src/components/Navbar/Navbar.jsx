import React, { useState } from 'react'
import './Navbar.css'
import {assets} from '../../assets/assets'
import Icon from '../Icon'
import { isSoundOn, playChime, saveSoundOn } from '../../utils/newOrderSound'

// Top bar. `role` names who is logged in ("Admin" or "Delivery partner").
// `showSound` adds the on/off button for the new order sound.
const Navbar = ({role,onLogout,showSound}) => {
  const [sound,setSound] = useState(isSoundOn)
  const toggleSound = () => {
    saveSoundOn(!sound)
    setSound(!sound)
    // Lets the admin hear what it sounds like.
    if (!sound) playChime()
  }
  return (
    <header className='navbar'>
      <img src={assets.logo} alt="" className='logo' />
      <p className='navbar-title'>Cafeteria</p>
      {onLogout && (
        <div className='navbar-account'>
          {showSound && (
            <button type='button' className='sound-btn' onClick={toggleSound} aria-pressed={sound} aria-label='New order sound' title={`New order sound is ${sound ? "on" : "off"}`}>
              <Icon name={sound ? "bell" : "bellOff"} />
            </button>
          )}
          <img src={assets.profile_image} alt="" className='profile'/>
          <span className='navbar-role'>{role}</span>
          <button type='button' className='logout-btn' onClick={onLogout}><Icon name='logout' size={18} />Log out</button>
        </div>
      )}
    </header>
  )
}

export default Navbar
