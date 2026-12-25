import React from 'react'
import'./Header.css'
import { useGoToSection } from '../../utils/useGoToSection'
const Header = () => {
  const goToSection = useGoToSection()
  return (
    <div className='header'>
      <div className="header-contents">
        <h1>Order your favourite food here</h1>
        <button type='button' onClick={()=>goToSection("Explore")}>View menu</button>
      </div>
    </div>
  )
}

export default Header
