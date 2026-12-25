import React, { useContext } from 'react'
import './Cart.css'
import { StoreContext } from '../../components/context/StoreContext'
import { useNavigate } from 'react-router-dom'
import { useGoToSection } from '../../utils/useGoToSection'

const DELIVERY_FEE = 20

const Cart = ({setShowLogin}) => {
  const {cartItem,food_list,addToCart,removeFromCart,removeAllFromCart,getTotalCartAmount,cartReady,url,token} = useContext(StoreContext)
  const navigate = useNavigate()
  const goToSection = useGoToSection()

  const dishes = food_list.filter((dish)=>cartItem[dish._id]>0)
  const subtotal = getTotalCartAmount()

  if (!cartReady) return <p className='cart-message' role='status'>Loading your basket...</p>

  if (dishes.length===0) {
    return (
      <div className='cart-message'>
        <h1>Your basket is empty</h1>
        <p>Add a few dishes and they will show up here.</p>
        <button type='button' onClick={()=>goToSection("Explore")}>Browse the menu</button>
      </div>
    )
  }

  return (
    <div className='cart'>
      <section className='cart-items'>
        <h1>Your basket</h1>
        <ul>
          {dishes.map((dish)=>{
            const quantity = cartItem[dish._id]
            return (
              <li key={dish._id} className='cart-item'>
                <img src={`${url}/images/${dish.image}`} alt='' />
                <div className='cart-item-text'>
                  <p className='cart-item-name'>{dish.name}</p>
                  <p className='cart-item-price'>Rs.{dish.price} each</p>
                  <button type='button' className='cart-item-remove' onClick={()=>removeAllFromCart(dish._id)} aria-label={`Remove ${dish.name}`}>Remove</button>
                </div>
                <div className='cart-item-counter'>
                  <button type='button' onClick={()=>removeFromCart(dish._id)} aria-label={`Remove one ${dish.name}`}>&minus;</button>
                  <span aria-live='polite'>{quantity}</span>
                  <button type='button' onClick={()=>addToCart(dish._id)} aria-label={`Add one more ${dish.name}`}>+</button>
                </div>
                <p className='cart-item-total'>Rs.{dish.price*quantity}</p>
              </li>
            )
          })}
        </ul>
      </section>

      <section className='cart-total'>
        <h2>Order summary</h2>
        <div>
          <div className='cart-total-details'><p>Subtotal</p><p>Rs.{subtotal}</p></div>
          <div className='cart-total-details'><p>Delivery fee</p><p>Rs.{DELIVERY_FEE}</p></div>
          <hr/>
          <div className='cart-total-details'><b>Total</b><b>Rs.{subtotal+DELIVERY_FEE}</b></div>
        </div>
        {/* Only signed-in customers can check out. */}
        <button type='button' onClick={()=>token ? navigate("/order") : setShowLogin(true)}>
          {token ? "Go to checkout" : "Log in to check out"}
        </button>
      </section>
    </div>
  )
}

export default Cart
