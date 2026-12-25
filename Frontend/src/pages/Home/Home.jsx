import React, { useContext, useEffect, useState } from 'react'
import './Home.css'
import Header from '../../components/Header/Header'
import Explore from '../../components/Explore/Explore'
import FoodDisplay from '../../components/FoodDisplay/FoodDisplay'
import AppDownload from '../../components/AppDownload/AppDownload'
import { StoreContext } from '../../components/context/StoreContext'
const Home = () => {
  const [category,setCategory]=useState("All")
  const {searchQuery}=useContext(StoreContext)
  // A new search looks through the whole menu; picking a category afterwards narrows it down.
  useEffect(()=>{ if (searchQuery) setCategory("All") },[searchQuery])
  return (
    <div>
      <Header/>
      <Explore category={category} setCategory={setCategory}/>
      <FoodDisplay category={category} />
      <AppDownload/>
    </div>
  )
}

export default Home
