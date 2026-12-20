import React from 'react'
import './sideBar.css'
import { assets } from '../../assets/assets'
import { NavLink } from 'react-router-dom'
const SideBar = () => {
  return (
    <div className='sidebar'>
      <div className="sidebar-options">
        <NavLink  to="/add"className="sidebar-option">
          <img src={assets.add_icon} alt="" />
          <p>Add Items</p>
        </NavLink>
        <NavLink  to="/list" className="sidebar-option">
          <img src={assets.order_icon} alt="" />
          <p>List Items</p>
        </NavLink >
        <NavLink  to="/deleted" className="sidebar-option">
          <img src={assets.order_icon} alt="" />
          <p>Recently Deleted</p>
        </NavLink >
        <NavLink  to="/orders"className="sidebar-option">
          <img src={assets.order_icon} alt="" />
          <p> Orders</p>
        </NavLink >
        <NavLink  to="/delivery" className="sidebar-option">
          <img src={assets.order_icon} alt="" />
          <p>Delivery</p>
        </NavLink >
        <NavLink  to="/partners" className="sidebar-option">
          <img src={assets.order_icon} alt="" />
          <p>Delivery Partners</p>
        </NavLink >
        <NavLink  to="/feedback" className="sidebar-option">
          <img src={assets.order_icon} alt="" />
          <p>Feedback</p>
        </NavLink >
        <NavLink  to="/users" className="sidebar-option">
          <img src={assets.profile_image} alt="" className='sidebar-user-icon' />
          <p>Users</p>
        </NavLink >
      </div>


    </div>
  )
}

export default SideBar
