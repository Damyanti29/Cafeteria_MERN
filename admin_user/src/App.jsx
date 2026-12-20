import React, { useCallback, useState } from 'react'
import {Navigate, Route, Routes} from 'react-router-dom'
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

  if (riderToken) return (
    <div>
       <Navbar onLogout={riderLogout}/>
       <hr/>
       <MyDeliveries url={url} token={riderToken} onLogout={riderLogout}/>
    </div>
  )

  if (!token) return (
    <div>
       <Navbar/>
       <hr/>
       <Login url={url} onLogin={login}/>
    </div>
  )

  return (
    <div>
       <Navbar onLogout={logout}/>
       <hr/>
       <div className="app-content">
      <SideBar/>
     <Routes>
      <Route path='/add' element={<Add  url={url} token={token} onLogout={logout}/>}/>
      <Route path='/list' element={<List url={url} token={token} onLogout={logout}/>}/>
      <Route path='/deleted' element={<Deleted url={url} token={token} onLogout={logout}/>}/>
      <Route path='/orders' element={<Orders url={url} token={token} onLogout={logout}/>}/>
      <Route path='/delivery' element={<Delivery url={url} token={token} onLogout={logout}/>}/>
      <Route path='/partners' element={<Partners url={url} token={token} onLogout={logout}/>}/>
      <Route path='/feedback' element={<Feedback url={url} token={token} onLogout={logout}/>}/>
      <Route path='/users' element={<Users url={url} token={token} onLogout={logout}/>}/>
      <Route path='/' element={<Navigate to='/orders' replace/>}/>
     </Routes>
       </div>
    </div>
  )
}

export default App
