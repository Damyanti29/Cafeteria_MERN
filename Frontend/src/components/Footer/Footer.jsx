import React from 'react'
import './Footer.css'
import { useNavigate } from 'react-router-dom'
import { assets } from '../../assets/frontend_assets/assets'
import { useGoToSection } from '../../utils/useGoToSection'
const Footer = () => {
  const navigate = useNavigate()
  const goToSection = useGoToSection()
  return (
    <div className='footer' id='footer'>
      <div className="footer-content">
        <div className="footer-content-left">
       <img src={assets.logo_footer} alt=""  className='logo-footer'/>
       <p>Browse the menu, order in a few clicks, and follow your food from our kitchen to your door.</p>
       <div className="footer-social-icon">
       <img src={assets.linkedin_icon} alt="" />
       <img src={assets.facebook_icon} alt="" />
       <img src={assets.twitter_icon} alt="" />
       </div>
     
        </div>
        <div className="footer-content-center">
         <h2>Damyanti's Company</h2>
         <ul>
          <li><button type='button' onClick={()=>goToSection("top")}>Home</button></li>
          <li><button type='button' onClick={()=>goToSection("Explore")}>Menu</button></li>
          <li><button type='button' onClick={()=>navigate("/cart")}>My basket</button></li>
          <li><button type='button' onClick={()=>navigate("/account#my-orders")}>My orders</button></li>
         </ul>
        </div>
        <div className="footer-content-right">
         <h2>Get In Touch</h2>
         <ul>
          <li>+91-77389XXXXX</li>
          <li>contact@Delivery.com</li>
        
         </ul>
        </div>
      </div>
      <hr/>
      <p className="footer-copyright">
       Copyright © {new Date().getFullYear()} Cafeteria Billing System. All Rights Reserved.
      </p>
    </div>
  )
}

export default Footer
