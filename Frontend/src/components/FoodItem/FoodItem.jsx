import React, { useContext } from 'react'
import './FoodItem.css'
import { assets } from '../../assets/frontend_assets/assets'
import { StoreContext } from '../context/StoreContext'
import { useDishDetails } from '../../utils/useDishDetails'

const FoodItem = ({id,name,price,description,image}) => {
  const {cartItem,addToCart,removeFromCart,url} = useContext(StoreContext)
  const {openDish} = useDishDetails()
  const quantity = cartItem?.[id] || 0

  return (
    <article className='food-item'>
      <img src={url+"/images/"+image} alt={name} className='food-item-image' loading='lazy' />
      <div className='food-item-info'>
        {/* This button stretches over the whole card (see the CSS), so the picture opens the dish too. */}
        <h3 className='food-item-name'><button type='button' onClick={()=>openDish(id)} aria-haspopup='dialog'>{name}</button></h3>
        <img src={assets.rating_starts} alt='' className='food-item-stars' />
        <p className='food-item-descp'>{description}</p>
        <div className='food-item-bottom'>
          <p className='food-item-price'>Rs.{price}</p>
          {quantity===0 ? (
            <button type='button' className='food-item-add' onClick={()=>addToCart(id)} aria-label={`Add ${name} to basket`}>Add</button>
          ) : (
            <div className='food-item-counter'>
              <button type='button' onClick={()=>removeFromCart(id)} aria-label={`Remove one ${name}`}>&minus;</button>
              <span aria-live='polite'>{quantity}</span>
              <button type='button' onClick={()=>addToCart(id)} aria-label={`Add one more ${name}`}>+</button>
            </div>
          )}
        </div>
      </div>
    </article>
  )
}

export default FoodItem
