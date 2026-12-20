import React, { useCallback, useContext, useEffect, useState } from 'react'
import './Account.css'
import axios from 'axios'
import { useLocation, useNavigate } from 'react-router-dom'
import { StoreContext } from '../../components/context/StoreContext'
import { assets } from '../../assets/frontend_assets/assets'
import { FeedbackForm, OrderTracker, StarRating } from './OrderTracking'

const formatAddress = (a) => [a?.street, a?.city, a?.state, a?.zipcode, a?.country].filter(Boolean).join(", ")
const formatDate = (value) => (value ? new Date(value).toLocaleString() : "")
const REFRESH_MS = 15000
// Orders whose feedback popup was already shown, so it is not shown again (the form stays on the order).
const ASKED_KEY = "feedbackAsked"
const askedIds = () => { try { return JSON.parse(localStorage.getItem(ASKED_KEY)) || [] } catch { return [] } }

const Account = ({setShowLogin}) => {
  const {url,token,setToken} = useContext(StoreContext)
  const navigate = useNavigate()
  const {hash} = useLocation()
  const [profile,setProfile] = useState(null)
  const [orders,setOrders] = useState([])
  const [loading,setLoading] = useState(true)
  const [error,setError] = useState("")
  const [clockOffset,setClockOffset] = useState(0)
  const [now,setNow] = useState(Date.now())
  const [promptOrder,setPromptOrder] = useState(null)

  const signOut = useCallback(()=>{
    localStorage.removeItem("token")
    setToken("")
  },[setToken])

  // After delivery, ask once for feedback with a popup (newest delivered order without a rating).
  const showOrders = useCallback((list,serverTime)=>{
    setOrders(list)
    if (serverTime) setClockOffset(new Date(serverTime).getTime()-Date.now())
    const asked = askedIds()
    setPromptOrder((current)=>current ?? list.find((order)=>order.status==="Delivered" && !order.feedback && !asked.includes(order._id)) ?? null)
  },[])

  const refreshOrders = useCallback(async()=>{
    try {
      const response = await axios.get(url+"/api/order/my",{headers:{token}})
      if (response.data.success) showOrders(response.data.data,response.data.serverTime)
    } catch (err) {
      if (err.response?.status===401) signOut()
    }
  },[url,token,showOrders,signOut])

  const closePrompt = ()=>{
    if (promptOrder) localStorage.setItem(ASKED_KEY,JSON.stringify([...askedIds(),promptOrder._id].slice(-50)))
    setPromptOrder(null)
  }

  useEffect(()=>{
    // The account page is only for signed-in customers.
    if (!token) {
      setShowLogin(true)
      navigate('/')
      return
    }
    const load = async()=>{
      try {
        const headers = {token}
        const [profileResponse,ordersResponse] = await Promise.all([
          axios.get(url+"/api/user/profile",{headers}),
          axios.get(url+"/api/order/my",{headers}),
        ])
        if (profileResponse.data.success && ordersResponse.data.success) {
          setProfile(profileResponse.data.data)
          showOrders(ordersResponse.data.data,ordersResponse.data.serverTime)
        } else {
          setError("Could not load your account. Please try again.")
        }
      } catch (err) {
        if (err.response?.status===401) {
          signOut()
        } else {
          setError("Could not load your account. Please try again.")
        }
      } finally {
        setLoading(false)
      }
    }
    load()
  },[token,url,navigate,setShowLogin,signOut,showOrders])

  // While an order is on its way, check for updates every 15 seconds and move the scooter every second.
  const active = orders.some((order)=>order.status!=="Delivered")
  useEffect(()=>{
    if (!active) return
    const refresh = setInterval(refreshOrders,REFRESH_MS)
    const tick = setInterval(()=>setNow(Date.now()),1000)
    return ()=>{ clearInterval(refresh); clearInterval(tick) }
  },[active,refreshOrders])

  useEffect(()=>{
    if (!promptOrder) return
    const onKey = (event)=>{ if (event.key==="Escape") closePrompt() }
    window.addEventListener("keydown",onKey)
    return ()=>window.removeEventListener("keydown",onKey)
  })

  // "Orders" in the menu links to #my-orders: scroll there once the page has loaded.
  useEffect(()=>{
    if (!loading && hash) document.getElementById(hash.slice(1))?.scrollIntoView({behavior:"smooth"})
  },[loading,hash])

  if (loading) return <div className='account'><p>Loading your account...</p></div>
  if (error) return <div className='account'><p className='account-error' role='alert'>{error}</p></div>
  if (!profile) return null

  const location = profile.address?.location

  return (
    <div className='account'>
      <h2>My Account</h2>

      <section className='account-card' aria-labelledby='profile-title'>
        <img src={assets.profile_icon} alt="" className='account-avatar' />
        <div className='account-details'>
          <h3 id='profile-title'>{profile.name}</h3>
          <p><b>Email:</b> {profile.email}</p>
          <p><b>Phone:</b> {profile.phone || "Not added yet"}</p>
          <p><b>Delivery address:</b> {formatAddress(profile.address) || "Added when you place your first order"}</p>
          {location && (
            <p>
              <a href={`https://www.google.com/maps?q=${location.latitude},${location.longitude}`} target='_blank' rel='noreferrer'>
                View saved location on map
              </a>
            </p>
          )}
          {profile.createdAt && <p><b>Member since:</b> {new Date(profile.createdAt).toLocaleDateString()}</p>}
          <p><b>Orders placed:</b> {orders.length}</p>
        </div>
      </section>

      <h2 id='my-orders'>My Orders</h2>
      {orders.length===0 ? (
        <p>You have not placed any orders yet.</p>
      ) : (
        <div className='account-orders'>
          {orders.map((order)=>(
            <div key={order._id} className='account-order'>
              <img src={assets.parcel_icon} alt="" />
              <div>
                <p className='account-order-items'>
                  {order.items.map((item)=>`${item.name} x ${item.quantity}`).join(", ")}
                </p>
                <p>{formatAddress(order.address)}</p>
                <p className='account-order-date'>{formatDate(order.date)}</p>
              </div>
              <p>Rs.{order.amount}</p>
              <p>Items: {order.items.length}</p>
              <p className='account-order-status'>{order.status}</p>
              <div className='account-order-meta'>
                <span className={`account-pay ${order.payment ? "paid" : "due"}`}>
                  {order.paymentMethod==="online" ? `Paid online${order.paymentId ? ` · Ref ${order.paymentId}` : ""}`
                    : order.payment ? "Paid in cash" : `Cash on delivery · pay Rs.${order.amount}`}
                </span>
                {order.rider && order.status==="Dispatched" && (
                  <span>Delivery partner: <b>{order.rider.name}</b> · <a href={`tel:${order.rider.phone}`}>{order.rider.phone}</a></span>
                )}
              </div>
              <OrderTracker order={order} now={now+clockOffset} />
              {order.status==="Delivered" && (
                <div className='account-order-feedback'>
                  {order.feedback ? (
                    <p>Your rating: <StarRating value={order.feedback.rating} />{order.feedback.note && <span className='account-feedback-note'> “{order.feedback.note}”</span>}</p>
                  ) : (
                    <FeedbackForm order={order} url={url} token={token} onUnauthorized={signOut}
                      onDone={()=>{ if (promptOrder?._id===order._id) closePrompt(); refreshOrders() }} />
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {promptOrder && (
        <div className='feedback-popup-backdrop' onClick={closePrompt}>
          <div className='feedback-popup' role='dialog' aria-modal='true' aria-labelledby='feedback-popup-title' onClick={(e)=>e.stopPropagation()}>
            <button type='button' className='feedback-popup-close' onClick={closePrompt} aria-label='Close'>×</button>
            <h3 id='feedback-popup-title'>Your order was delivered!</h3>
            <p className='feedback-popup-items'>{promptOrder.items.map((item)=>`${item.name} x ${item.quantity}`).join(", ")}</p>
            <FeedbackForm order={promptOrder} url={url} token={token} onUnauthorized={signOut}
              onDone={()=>{ closePrompt(); refreshOrders() }} />
            <button type='button' className='feedback-popup-later' onClick={closePrompt}>Maybe later</button>
          </div>
        </div>
      )}
    </div>
  )
}

export default Account
