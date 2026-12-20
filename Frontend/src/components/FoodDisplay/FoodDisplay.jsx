import React, { useContext } from 'react'
import './FoodDisplay.css'
import { StoreContext } from '../context/StoreContext'
import FoodItem from '../FoodItem/FoodItem'


const FoodDisplay = ({ category }) => {
    const { food_list, searchQuery, setSearchQuery } = useContext(StoreContext)
    const query = searchQuery.trim().toLowerCase()

    // The chosen menu category and the navbar search both apply.
    const dishes = food_list.filter((item) =>
        (category === "All" || category === item.category) &&
        (!query || [item.name, item.description, item.category].some((text) => String(text ?? "").toLowerCase().includes(query)))
    )

    return (
        <div className='food-display' id='food-display'>
            <h2>{query ? `Results for "${searchQuery.trim()}"` : "Top Dishes Near You"}</h2>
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
