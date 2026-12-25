import React, { useContext, useEffect, useRef, useState } from 'react'
import './DishDetails.css'
import { StoreContext } from '../context/StoreContext'
import { useDishDetails } from '../../utils/useDishDetails'

const MAX_QUANTITY = 20

const DishDetails = ({dishId,onClose}) => {
  const {food_list,menuLoading,menuError,cartItem,addToCart,url} = useContext(StoreContext)
  const [quantity,setQuantity] = useState(1)
  const dialog = useRef(null)
  const closing = useRef(false)
  const dish = food_list.find((item)=>item._id===dishId)
  const inBasket = cartItem?.[dishId] || 0

  useEffect(()=>{
    if (!dialog.current.open) dialog.current.showModal()
    // Keeps the page behind from scrolling.
    document.body.style.overflow = "hidden"
    return ()=>{ document.body.style.overflow = "" }
  },[])

  // Closing goes back one page, so a second quick click must not do it again.
  const close = () => {
    if (closing.current) return
    closing.current = true
    onClose()
  }

  const add = () => {
    if (closing.current) return
    addToCart(dishId,quantity)
    close()
  }

  return (
    <dialog ref={dialog} className='dish' aria-label={dish?.name ?? "Dish details"}
      onCancel={(e)=>{ e.preventDefault(); close() }}
      onClick={(e)=>{ if (e.target===dialog.current) close() }}>
      <div className='dish-box'>
        <button type='button' className='dish-close' onClick={close} aria-label='Close'>&times;</button>
        {dish ? (
          <>
            <img src={`${url}/images/${dish.image}`} alt={dish.name} className='dish-image' />
            <div className='dish-info'>
              <p className='dish-category'>{dish.category}</p>
              <h2>{dish.name}</h2>
              <p className='dish-price'>Rs.{dish.price}</p>
              <p className='dish-description'>{dish.description}</p>
              {inBasket>0 && <p className='dish-in-basket'>{inBasket} already in your basket</p>}
              <div className='dish-actions'>
                <div className='dish-quantity'>
                  <button type='button' onClick={()=>setQuantity((n)=>n-1)} disabled={quantity===1} aria-label='One less'>&minus;</button>
                  <span aria-live='polite'>{quantity}</span>
                  <button type='button' onClick={()=>setQuantity((n)=>n+1)} disabled={quantity===MAX_QUANTITY} aria-label='One more'>+</button>
                </div>
                <button type='button' className='dish-add' onClick={add}>Add to basket · Rs.{Number((dish.price*quantity).toFixed(2))}</button>
              </div>
            </div>
          </>
        ) : (
          <p className='dish-message' role='status'>
            {menuLoading ? "Loading the dish..." : menuError ? "Could not load the menu. Please try again." : "This dish is no longer on the menu."}
          </p>
        )}
      </div>
    </dialog>
  )
}

// Shows the dish named in the address, on top of whichever page is open.
const DishDetailsHost = () => {
  const {dishId,closeDish} = useDishDetails()
  return dishId ? <DishDetails key={dishId} dishId={dishId} onClose={closeDish} /> : null
}

export default DishDetailsHost
