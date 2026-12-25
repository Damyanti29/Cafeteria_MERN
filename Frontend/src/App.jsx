import React, { useState } from 'react'
import Navbar from './components/Navbar/Navbar'
import { Routes,Route } from 'react-router-dom'
import Home from './pages/Home/Home'
import Cart from './pages/Cart/Cart'
import PlaceOrder from './pages/PlaceOrder/PlaceOrder'
import Footer from './components/Footer/Footer'
import Login from './components/Login/Login'
import Account from './pages/Account/Account'
import DishDetails from './components/DishDetails/DishDetails'

const App = () => {
  const [showLogin,setShowLogin]=useState(false)
  return (
    <>
    {showLogin?<Login setShowLogin={setShowLogin}/>:<>
    </>}
     <Navbar setShowLogin={setShowLogin}/>
     <div className='App'>
      <Routes>
        <Route path='/' element={<Home/>}/>
        <Route path='/cart' element={<Cart setShowLogin={setShowLogin}/>}/>
        <Route path='/order' element={<PlaceOrder setShowLogin={setShowLogin}/>}/>
        <Route path='/account' element={<Account setShowLogin={setShowLogin}/>}/>
      </Routes>
      
    </div>
    <Footer/>
    <DishDetails/>
   
    </>
   
  )
}

export default App
