import React, { useEffect, useRef } from 'react'
import './sideBar.css'
import { NavLink, useLocation } from 'react-router-dom'
import Icon from '../Icon'

const LINKS = [
  {to:"/dashboard",icon:"dashboard",label:"Dashboard"},
  {to:"/orders",icon:"orders",label:"Orders"},
  {to:"/delivery",icon:"delivery",label:"Delivery"},
  {to:"/partners",icon:"partner",label:"Delivery Partners"},
  {to:"/list",icon:"menu",label:"Food List"},
  {to:"/add",icon:"add",label:"Add Items"},
  {to:"/deleted",icon:"trash",label:"Recently Deleted"},
  {to:"/feedback",icon:"feedback",label:"Feedback"},
  {to:"/users",icon:"users",label:"Users"},
]

// `waiting` is the number of new orders not accepted yet, shown next to Delivery.
const SideBar = ({waiting}) => {
  const nav = useRef(null)
  const {pathname} = useLocation()

  // On phones the links are a sliding row: bring the current page's link into view.
  useEffect(()=>{
    const row = nav.current
    const link = row.querySelector(".active")
    if (link) row.scrollLeft = link.offsetLeft-(row.clientWidth-link.offsetWidth)/2
  },[pathname])

  return (
  <nav ref={nav} className='sidebar' aria-label='Admin pages'>
    {LINKS.map(({to,icon,label})=>(
      <NavLink key={to} to={to} className='sidebar-option'>
        <Icon name={icon} />
        <span>{label}</span>
        {to==="/delivery" && waiting>0 && <b className='sidebar-count' aria-label={`${waiting} waiting to be accepted`}>{waiting>99 ? "99+" : waiting}</b>}
      </NavLink>
    ))}
  </nav>
  )
}

export default SideBar
