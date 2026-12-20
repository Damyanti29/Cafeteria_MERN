import React, { useState } from 'react'
import {Route, Routes} from 'react-router-dom'
import Navbar from './components/Navbar/Navbar'
import SideBar from './components/sideBar/SideBar'
import Add from './pages/Add/Add'
import List from './pages/List/List'
import Orders from './pages/Orders/Orders'
import Login from './pages/Login/Login'

const App = () => {
  // Local backend while developing; the hosted one in production builds.
  const url=import.meta.env.DEV ? "http://localhost:4000" : "https://cafeteria-mern-backend.onrender.com"
  const [token,setToken]=useState(localStorage.getItem("adminToken") || "")

  const login =(newToken)=>{
    localStorage.setItem("adminToken",newToken)
    setToken(newToken)
  }
  const logout =()=>{
    localStorage.removeItem("adminToken")
    setToken("")
  }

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
      <Route path='/orders' element={<Orders url={url} />}/>
     </Routes>
       </div>
    </div>
  )
}

export default App
