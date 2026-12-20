import React, { useState } from 'react'
import axios from 'axios'
import './OrderTracking.css'

const STAGES = ["Placed","Accepted","Dispatched","Delivered"]
const STAGE_TEXT = {
  Placed:"Waiting for the cafe to accept your order",
  Accepted:"Your food is being prepared",
  Dispatched:"Your order is on the way",
  Delivered:"Delivered. Enjoy your meal!",
}
// Until the admin marks the order delivered, the scooter stops just short of the house.
const MAX_BEFORE_DELIVERY = 0.92

const ShopIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9l1.5-5h15L21 9v1a3 3 0 01-6 0 3 3 0 01-6 0 3 3 0 01-6 0V9z" fill="tomato"/><path d="M5 12.5V20h14v-7.5M10 20v-5h4v5" fill="none" stroke="#49557e" strokeWidth="1.8"/></svg>
)
const HomeIcon = ({reached}) => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11l9-7 9 7" fill="none" stroke={reached ? "#27ae60" : "#49557e"} strokeWidth="2"/><path d="M5 10v10h14V10" fill={reached ? "#e8f8ee" : "white"} stroke={reached ? "#27ae60" : "#49557e"} strokeWidth="1.8"/><path d="M10 20v-5h4v5" fill={reached ? "#27ae60" : "tomato"}/></svg>
)
const ScooterIcon = () => (
  <svg viewBox="0 0 48 32" aria-hidden="true">
    <rect x="22" y="4" width="11" height="9" rx="2" fill="tomato"/>
    <path d="M10 22h20l5-9h4" fill="none" stroke="#49557e" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M12 22c0-5 4-8 9-8h6" fill="none" stroke="#49557e" strokeWidth="3" strokeLinecap="round"/>
    <circle cx="25" cy="7" r="0" />
    <g className="wheel"><circle cx="11" cy="25" r="5" fill="#333"/><circle cx="11" cy="25" r="1.6" fill="#ccc"/></g>
    <g className="wheel"><circle cx="38" cy="25" r="5" fill="#333"/><circle cx="38" cy="25" r="1.6" fill="#ccc"/></g>
  </svg>
)

const minutesText = (ms) => {
  const minutes = Math.ceil(ms/60000)
  return minutes<=1 ? "less than a minute" : `${minutes} minutes`
}

// Road from the cafe to the customer's home. The scooter moves with the time the admin set when dispatching.
const DeliveryRoad = ({order,now}) => {
  const delivered = order.status==="Delivered"
  const start = new Date(order.dispatchedAt).getTime()
  const end = new Date(order.etaAt).getTime()
  const progress = delivered ? 1 : Math.min(MAX_BEFORE_DELIVERY,Math.max(0,(now-start)/Math.max(end-start,1)))
  const left = end-now

  let message
  if (delivered) message = `Arrived at ${new Date(order.deliveredAt).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}`
  else if (left>0) message = `Arriving in ${minutesText(left)} (around ${new Date(end).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})})`
  else message = "Almost there, running a little late"

  return (
    <div className='delivery-road-wrap'>
      <div className={`delivery-road ${delivered ? "arrived" : "moving"}`}
        role='progressbar' aria-label='Delivery progress' aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress*100)}>
        <span className='road-end road-shop'><ShopIcon /></span>
        <div className='road-track'>
          <div className='road-line' />
          <div className='road-done' style={{width:`${progress*100}%`}} />
          <span className='road-scooter' style={{left:`${progress*100}%`}}><ScooterIcon /></span>
        </div>
        <span className='road-end road-home'><HomeIcon reached={delivered} /></span>
      </div>
      <p className={`road-message ${delivered ? "arrived" : ""}`} aria-live='polite'>{message}</p>
    </div>
  )
}

export const OrderTracker = ({order,now}) => {
  const current = STAGES.indexOf(order.status)
  return (
    <div className='order-tracker'>
      <ol className='tracker-steps'>
        {STAGES.map((name,index)=>(
          <li key={name} className={index<current ? "done" : index===current ? "current" : ""} aria-current={index===current ? "step" : undefined}>
            <span className='tracker-dot'>{index<current || order.status==="Delivered" ? "✓" : index+1}</span>
            <span>{name}</span>
          </li>
        ))}
      </ol>
      <p className='tracker-text'>{STAGE_TEXT[order.status]}</p>
      {order.dispatchedAt && order.etaAt && <DeliveryRoad order={order} now={now} />}
    </div>
  )
}

const LABELS = ["","Poor","Okay","Good","Very good","Excellent"]

export const StarRating = ({value,onChange,size="normal"}) => {
  const [hover,setHover] = useState(0)
  const shown = hover || value
  if (!onChange) {
    return <span className={`star-rating ${size}`} aria-label={`${value} out of 5 stars`}>{[1,2,3,4,5].map((n)=><span key={n} className={n<=value ? "on" : ""}>★</span>)}</span>
  }
  return (
    <div className={`star-rating input ${size}`} role='radiogroup' aria-label='Rating' onMouseLeave={()=>setHover(0)}>
      {[1,2,3,4,5].map((n)=>(
        <button key={n} type='button' role='radio' aria-checked={value===n} aria-label={`${n} star${n===1 ? "" : "s"}`}
          className={n<=shown ? "on" : ""} onMouseEnter={()=>setHover(n)} onFocus={()=>setHover(n)} onBlur={()=>setHover(0)} onClick={()=>onChange(n)}>★</button>
      ))}
      <span className='star-label'>{LABELS[shown]}</span>
    </div>
  )
}

// Star rating (required) and a note (optional) for a delivered order. Can be sent once.
export const FeedbackForm = ({order,url,token,onDone,onUnauthorized}) => {
  const [rating,setRating] = useState(0)
  const [note,setNote] = useState("")
  const [sending,setSending] = useState(false)
  const [error,setError] = useState("")

  const submit = async(event)=>{
    event.preventDefault()
    if (!rating) return setError("Please choose 1 to 5 stars")
    setSending(true)
    setError("")
    try {
      const response = await axios.post(url+"/api/order/feedback",{orderId:order._id,rating,note},{headers:{token}})
      if (response.data.success) onDone()
      else setError(response.data.message || "Could not send your feedback")
    } catch (err) {
      if (err.response?.status===401) onUnauthorized()
      else setError(err.response?.data?.message || "Could not send your feedback")
    } finally {
      setSending(false)
    }
  }

  return (
    <form className='feedback-form' onSubmit={submit}>
      <p className='feedback-form-title'>How was your order?</p>
      <StarRating value={rating} onChange={(n)=>{ setRating(n); setError("") }} size='large' />
      <textarea value={note} onChange={(e)=>setNote(e.target.value)} maxLength={500} rows={3}
        placeholder='Tell us more (optional)' aria-label='Note (optional)' />
      {error && <p className='feedback-form-error' role='alert'>{error}</p>}
      <button type='submit' disabled={sending}>{sending ? "Sending..." : "Send feedback"}</button>
    </form>
  )
}
