import React, { useCallback, useState } from 'react'
import {Navigate, Route, Routes, useNavigate} from 'react-router-dom'
import Navbar from './components/Navbar/Navbar'
import SideBar from './components/sideBar/SideBar'
import Add from './pages/Add/Add'
import List from './pages/List/List'
import Orders from './pages/Orders/Orders'
import Login from './pages/Login/Login'
import Users from './pages/Users/Users'
import Deleted from './pages/Deleted/Deleted'
import Delivery from './pages/Delivery/Delivery'
import Feedback from './pages/Feedback/Feedback'
import Partners from './pages/Partners/Partners'
import MyDeliveries from './pages/MyDeliveries/MyDeliveries'
import Dashboard from './pages/Dashboard/Dashboard'
import { useOrderWatch } from './utils/useOrderWatch'

const App = () => {
  // Local backend while developing; the hosted one in production builds.
  const url=import.meta.env.DEV ? "http://localhost:4000" : "https://cafeteria-mern-backend.onrender.com"
  const [token,setToken]=useState(localStorage.getItem("adminToken") || "")
  // Delivery partners log in on the same website but only ever see their own deliveries.
  const [riderToken,setRiderToken]=useState(localStorage.getItem("riderToken") || "")

  const login =(role,newToken)=>{
    if (role==="delivery") {
      localStorage.setItem("riderToken",newToken)
      setRiderToken(newToken)
    } else {
      localStorage.setItem("adminToken",newToken)
      setToken(newToken)
    }
  }
  // Stable, so pages can list it as an effect dependency without refetching on every render.
  const logout =useCallback(()=>{
    localStorage.removeItem("adminToken")
    setToken("")
  },[])
  const riderLogout =useCallback(()=>{
    localStorage.removeItem("riderToken")
    setRiderToken("")
  },[])

  const navigate = useNavigate()
  // Does nothing until an admin is logged in.
  const watch = useOrderWatch({url,token:riderToken ? "" : token,onLogout:logout,onOpen:()=>navigate("/delivery")})

  if (riderToken) return (
    <div>
       <Navbar role='Delivery partner' onLogout={riderLogout}/>
       <MyDeliveries url={url} token={riderToken} onLogout={riderLogout}/>
    </div>
  )

  if (!token) return (
    <div>
       <Navbar/>
       <Login url={url} onLogin={login}/>
    </div>
  )

  return (
    <div>
       <Navbar role='Admin' onLogout={logout} showSound/>
       <div className="app-content">
      <SideBar waiting={watch.waiting}/>
     <Routes>
      <Route path='/dashboard' element={<Dashboard orders={watch.orders} loading={watch.loading} error={watch.error}/>}/>
      <Route path='/add' element={<Add  url={url} token={token} onLogout={logout}/>}/>
      <Route path='/list' element={<List url={url} token={token} onLogout={logout}/>}/>
      <Route path='/deleted' element={<Deleted url={url} token={token} onLogout={logout}/>}/>
      <Route path='/orders' element={<Orders url={url} token={token} onLogout={logout}/>}/>
      <Route path='/delivery' element={<Delivery url={url} token={token} onLogout={logout} waiting={watch.waiting} onOrdersChanged={watch.refresh}/>}/>
      <Route path='/partners' element={<Partners url={url} token={token} onLogout={logout}/>}/>
      <Route path='/feedback' element={<Feedback url={url} token={token} onLogout={logout}/>}/>
      <Route path='/users' element={<Users url={url} token={token} onLogout={logout}/>}/>
      <Route path='/' element={<Navigate to='/dashboard' replace/>}/>
     </Routes>
       </div>
    </div>
  )
}

export default App
