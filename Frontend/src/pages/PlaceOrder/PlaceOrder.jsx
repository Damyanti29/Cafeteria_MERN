import React, { useContext, useEffect, useState } from 'react'
import './Placeorder.css'
import { StoreContext } from '../../components/context/StoreContext'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'
import DemoPayment from './DemoPayment'

const FIELDS = [
  {name:"firstName",label:"First name",autoComplete:"given-name",required:true},
  {name:"lastName",label:"Last name",autoComplete:"family-name",required:true},
  {name:"email",label:"Email (optional)",type:"email",autoComplete:"email",wide:true},
  {name:"phone",label:"Phone",type:"tel",autoComplete:"tel",required:true,wide:true},
  {name:"street",label:"House number and street (optional)",autoComplete:"street-address",wide:true},
  {name:"city",label:"City",autoComplete:"address-level2",required:true},
  {name:"state",label:"State",autoComplete:"address-level1",required:true},
  {name:"zipcode",label:"PIN code",autoComplete:"postal-code",required:true},
  {name:"country",label:"Country",autoComplete:"country-name",required:true},
]

const PlaceOrder = ({setShowLogin}) => {
  const {getTotalCartAmount,token,setToken,food_list,cartItem,cartReady,url}=useContext(StoreContext)
  const navigate = useNavigate()

  // This page is only for signed-in customers with something in the cart.
  // After a refresh the cart needs a moment to load, so "empty" counts only once it has.
  const cartIsEmpty = getTotalCartAmount()===0
  useEffect(()=>{
    if (!token) {
      setShowLogin(true)
      navigate('/cart')
    } else if (cartReady && cartIsEmpty) {
      navigate('/cart')
    }
  },[token,cartReady,cartIsEmpty,navigate,setShowLogin])

  const [locationStatus,setLocationStatus]=useState("")
  // "cod" = cash on delivery, "online" = simulated online payment.
  const [paymentMethod,setPaymentMethod]=useState("cod")
  const [showPayment,setShowPayment]=useState(false)
  const [placing,setPlacing]=useState(false)

  // Fill empty fields from the account's saved delivery details.
  useEffect(()=>{
    if (!token) return
    axios.get(url+"/api/user/profile",{headers:{token}})
      .then((response)=>{
        const profile=response.data.data
        if (!response.data.success || !profile) return
        const saved={...(profile.address || {}),email:profile.address?.email || profile.email}
        setData((current)=>{
          const next={...current}
          for (const key of Object.keys(current)) if (!current[key] && saved[key]) next[key]=saved[key]
          if (!current.location && saved.location) next.location=saved.location
          return next
        })
      })
      .catch(()=>{})
  },[token,url])

  // Gets the device location, then looks up the address with OpenStreetMap so the fields fill in.
  const useCurrentLocation=()=>{
    if (!navigator.geolocation) {
      setLocationStatus("Your browser cannot share its location. Please type your address.")
      return
    }
    setLocationStatus("Finding your location...")
    navigator.geolocation.getCurrentPosition(async(position)=>{
      const {latitude,longitude}=position.coords
      const location={latitude,longitude}
      try {
        const response=await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&accept-language=en&lat=${latitude}&lon=${longitude}`)
        if (!response.ok) throw new Error("Address lookup failed")
        const a=(await response.json()).address || {}
        const found={
          street:[a.house_number,a.road,a.neighbourhood || a.suburb].filter(Boolean).join(", "),
          city:a.city || a.town || a.village || a.county || "",
          state:a.state || "",
          zipcode:a.postcode || "",
          country:a.country || "",
        }
        setData((current)=>{
          const next={...current,location}
          for (const [key,value] of Object.entries(found)) if (value) next[key]=value
          return next
        })
        setLocationStatus("Address filled from your location. Please check it before paying.")
      } catch {
        setData((current)=>({...current,location}))
        setLocationStatus("Location saved, but the address could not be found. Please type it.")
      }
    },(error)=>{
      setLocationStatus(error.code===error.PERMISSION_DENIED
        ? "Location permission was denied. Allow it in your browser, or type your address."
        : "Could not get your location. Please try again or type your address.")
    },{enableHighAccuracy:true,timeout:15000})
  }

const [data,setData]= useState({
  firstName:"",
  lastName:"",
  email:"",
  street:"",
  city:"",
  state:"",
  zipcode:"",
  country:"",
  phone:""

})

const onChangeHandler =(event)=>{
  const name = event.target.name;
  const value = event.target.value;
  setData(data=>({...data,[name]:value}))
}

const total = getTotalCartAmount()===0 ? 0 : getTotalCartAmount()+20

// Sends the order. Returns { ok, paymentId } or { ok:false, message }.
const submitOrder = async (method) => {
  let orderItems =[];
  food_list.map((item)=>{
    if (cartItem[item._id]) {
      let itemInfo = item;
      itemInfo["quantity"] = cartItem[item._id];
      orderItems.push(itemInfo);
    }
  })

  let orderData={
    address:data,
    items:orderItems,
    amount:getTotalCartAmount()+20,
    paymentMethod:method,
  }
  let response
  try {
    response=await axios.post(url+"/api/order/placeOrder",orderData,{headers:{token}});
  } catch (error) {
    response=error.response
  }
  if (response?.data?.success) return {ok:true,paymentId:response.data.paymentId}
  if (response?.status===401) {
    // The saved login is no longer valid, for example the account does not exist.
    localStorage.removeItem("token");
    setToken("");
    return {ok:false,message:"Please login again to place your order",loggedOut:true}
  }
  return {ok:false,message:response?.data?.message || "Could not place the order. Please try again."}
}

// The full page reload also refreshes the (now empty) cart.
const goToMyOrders = () => window.location.replace("/account#my-orders")

const placeOrder = async (event) => {
  event.preventDefault();
  if (paymentMethod==="online") {
    setShowPayment(true)
    return
  }
  setPlacing(true)
  const result = await submitOrder("cod")
  setPlacing(false)
  if (result.ok) {
    alert("Order placed! Please keep Rs."+total+" ready to pay in cash on delivery.")
    goToMyOrders()
  } else {
    alert(result.message)
  }
}

  if (!cartReady) return <p className='order-loading' role='status'>Loading your order...</p>

  return (

      <form onSubmit={placeOrder} className="order">
    <div className="order-left">
      <h1 className="title">Delivery information</h1>
      <button type='button' className='location-btn' onClick={useCurrentLocation}>Use current location</button>
      {locationStatus && <p className='location-status' role='status'>{locationStatus}</p>}
      <div className='order-fields'>
        {FIELDS.map(({name,label,wide,...input})=>(
          <label key={name} className={wide ? "wide" : ""}>{label}
            <input name={name} value={data[name]} onChange={onChangeHandler} type='text' {...input} />
          </label>
        ))}
      </div>
      </div>
    <div className="order-right">
    <div className="cart-total">
            <h2>Order summary</h2>
            <div>
              <div className="cart-total-details">
                <p>Subtotal</p>
                <p>Rs.{getTotalCartAmount()}</p>
              </div>
              <div className="cart-total-details">
                <p>Delivery Fee</p>
                <p>Rs.{getTotalCartAmount()===0?0:20}</p>
              </div>
              <hr/>
              <div className="cart-total-details">
               <b>Total</b>
                <b>Rs.{getTotalCartAmount()===0?0:getTotalCartAmount()+20}</b>
              </div>
            </div>
            <fieldset className='payment-options'>
              <legend>Payment method</legend>
              <label className={paymentMethod==="cod" ? "selected" : ""}>
                <input type='radio' name='paymentMethod' value='cod' checked={paymentMethod==="cod"} onChange={()=>setPaymentMethod("cod")} />
                <span><b>Cash on Delivery</b><small>Pay Rs.{total} in cash when your food arrives</small></span>
              </label>
              <label className={paymentMethod==="online" ? "selected" : ""}>
                <input type='radio' name='paymentMethod' value='online' checked={paymentMethod==="online"} onChange={()=>setPaymentMethod("online")} />
                <span><b>Pay Online</b><small>Card payment (demo, no real money is charged)</small></span>
              </label>
            </fieldset>
            <button type='submit' disabled={placing}>{placing ? "Placing order..." : paymentMethod==="online" ? `Pay Rs.${total}` : "Place order"}</button>
          </div>

    </div>
      {showPayment && (
        <DemoPayment
          amount={total}
          onPay={async()=>{
            const result = await submitOrder("online")
            if (result.loggedOut) { setShowPayment(false); alert(result.message) }
            return result
          }}
          onCancel={()=>setShowPayment(false)}
          onDone={goToMyOrders}
        />
      )}
   </form>


  )
}

export default PlaceOrder
