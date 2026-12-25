import React, { useContext, useEffect, useState } from 'react'
import './FoodDisplay.css'
import { StoreContext } from '../context/StoreContext'
import FoodItem from '../FoodItem/FoodItem'
import { searchDishes } from '../../utils/searchDishes'


const SLOW_AFTER_MS = 5000

// Grey card shapes shown while the menu loads.
const LoadingCards = () => {
    // A server that has been idle can take up to a minute to answer the first visitor.
    const [slow, setSlow] = useState(false)
    useEffect(() => {
        const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS)
        return () => clearTimeout(timer)
    }, [])
    return (
        <>
            <p className='food-display-info' role='status'>{slow ? "Still loading. The first visit can take up to a minute." : "Loading the menu..."}</p>
            <div className='food-display-list' aria-hidden='true'>
                {Array.from({ length: 8 }, (_, index) => (
                    <div key={index} className='loading-card'>
                        <div className='loading-picture' />
                        <div className='loading-line' />
                        <div className='loading-line short' />
                        <div className='loading-line button' />
                    </div>
                ))}
            </div>
        </>
    )
}

const FoodDisplay = ({ category }) => {
    const { food_list, menuLoading, menuError, reloadMenu, searchQuery, setSearchQuery } = useContext(StoreContext)
    const query = searchQuery.trim()

    // The chosen menu category and the navbar search both apply.
    const dishes = searchDishes(food_list, query).filter((item) => category === "All" || category === item.category)

    if (menuLoading || menuError) return (
        <div className='food-display' id='food-display'>
            <h2>Top Dishes Near You</h2>
            {menuLoading ? <LoadingCards /> : (
                <p className='food-display-info' role='alert'>
                    Could not load the menu.{" "}
                    <button type='button' onClick={reloadMenu}>Try again</button>
                </p>
            )}
        </div>
    )

    return (
        <div className='food-display' id='food-display'>
            <h2>{query ? `Results for "${query}"` : "Top Dishes Near You"}</h2>
            {query && (
                <p className='food-display-info'>
                    {dishes.length} {dishes.length === 1 ? "dish" : "dishes"} found{category !== "All" ? ` in ${category}` : ""}.{" "}
                    <button type='button' onClick={() => setSearchQuery("")}>Clear search</button>
                </p>
            )}
            {dishes.length === 0 && !query && category !== "All" && <p className='food-display-info'>No dishes in this category yet.</p>}
            {dishes.length === 0 && query && <p className='food-display-info'>No dishes match your search. Try another word.</p>}
            <div className="food-display-list">
                {dishes.map((item) => (
                    <FoodItem key={item._id} id={item._id} name={item.name}
                        price={item.price} description={item.description} image={item.image} />
                ))}
            </div>
        </div>
    )
}

export default FoodDisplay
