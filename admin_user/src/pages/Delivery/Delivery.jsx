import React, { useCallback, useEffect, useMemo, useState } from 'react'
import axios from 'axios'
import { notify, ask } from '../../utils/messages'
import './Delivery.css'
import PaymentBadge from '../../utils/payment'

const STAGES = ["Placed","Accepted","Dispatched","Delivered"]
const REFRESH_MS = 20000

const formatAddress = (a) => [a?.street, a?.city, a?.state, a?.zipcode].filter(Boolean).join(", ")
const formatTime = (value) => (value ? new Date(value).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"}) : "")
const formatCountdown = (ms) => {
  const total = Math.round(Math.abs(ms)/1000)
  return `${Math.floor(total/60)}:${String(total%60).padStart(2,"0")}`
}

// Orders that are not delivered yet, with the next step for each: Accept, Dispatch (with a delivery time) or Mark delivered.
// `waiting` is the site-wide count of new orders; `onOrdersChanged` refreshes it after a change made here.
const Delivery = ({url,token,onLogout,waiting,onOrdersChanged}) => {
  const [orders,setOrders] = useState([])
  const [loading,setLoading] = useState(true)
  const [stage,setStage] = useState("All")
  const [minutes,setMinutes] = useState({})
  const [busyId,setBusyId] = useState(null)
  const [clockOffset,setClockOffset] = useState(0)
  const [now,setNow] = useState(Date.now())
  const [partners,setPartners] = useState([])
  const [riderChoice,setRiderChoice] = useState({})

  const handleError = useCallback((error,message)=>{
    if (error.response?.status===401) {
      notify.error("Please login again")
      onLogout()
    } else {
      notify.error(error.response?.data?.message || message)
    }
  },[onLogout])

  const fetchOrders = useCallback(async()=>{
    try {
      const [response,partnerResponse] = await Promise.all([
        axios.get(`${url}/api/order/list`,{headers:{token}}),
        axios.get(`${url}/api/delivery/partners`,{headers:{token}}),
      ])
      if (response.data.success) {
        setOrders(response.data.data.filter((order)=>order.status!=="Delivered"))
        if (response.data.serverTime) setClockOffset(new Date(response.data.serverTime).getTime()-Date.now())
      }
      if (partnerResponse.data.success) setPartners(partnerResponse.data.data.filter((partner)=>partner.active))
    } catch (error) {
      if (error.response?.status===401) handleError(error)
    } finally {
      setLoading(false)
    }
  },[url,token,handleError])

  useEffect(()=>{
    fetchOrders()
    const refresh = setInterval(fetchOrders,REFRESH_MS)
    const tick = setInterval(()=>setNow(Date.now()),1000)
    return ()=>{ clearInterval(refresh); clearInterval(tick) }
  },[fetchOrders])

  // A new order was announced: show it here at once.
  useEffect(()=>{ if (waiting) fetchOrders() },[waiting,fetchOrders])

  const counts = useMemo(()=>Object.fromEntries(STAGES.map((name)=>[name,orders.filter((order)=>order.status===name).length])),[orders])
  // Oldest first, so the order waiting longest is at the top.
  const shown = useMemo(()=>orders
    .filter((order)=>stage==="All" || order.status===stage)
    .sort((a,b)=>new Date(a.date)-new Date(b.date)),[orders,stage])

  const send = async(order,status,extra={})=>{
    if (status==="Delivered" && !await ask(`Mark the order for ${order.customer?.name ?? "this customer"} as delivered?`,{title:"Mark as delivered?",confirm:"Mark delivered"})) return
    setBusyId(order._id)
    try {
      const response = await axios.post(`${url}/api/order/status`,{orderId:order._id,status,...extra},{headers:{token}})
      if (response.data.success) notify.success(response.data.message)
      else notify.error(response.data.message || "Could not update the order")
      await fetchOrders()
    } catch (error) {
      handleError(error,"Could not update the order")
      await fetchOrders()
    } finally {
      onOrdersChanged()
      setBusyId(null)
    }
  }

  const minutesFor = (order) => minutes[order._id] ?? "10"
  // The partner picked for an order; empty means the cafe delivers it itself.
  const riderFor = (order) => riderChoice[order._id] ?? order.riderId ?? ""
  const dispatch = (order) => {
    const value = Number(minutesFor(order))
    if (!Number.isInteger(value) || value<1 || value>240) return notify.error("Please enter the delivery time in whole minutes, from 1 to 240")
    send(order,"Dispatched",{minutes:value,riderId:riderFor(order)})
  }

  // For orders the cafe delivers itself: record the cash before marking delivered.
  const recordCash = async(order)=>{
    if (!await ask(`Confirm Rs.${order.amount} cash was received from ${order.customer?.name ?? "the customer"}?`,{title:"Cash received?",confirm:"Cash received"})) return
    setBusyId(order._id)
    try {
      const response = await axios.post(`${url}/api/order/cash`,{orderId:order._id},{headers:{token}})
      if (response.data.success) notify.success(response.data.message)
      else notify.error(response.data.message || "Could not record the cash")
    } catch (error) {
      handleError(error,"Could not record the cash")
    } finally {
      onOrdersChanged()
      await fetchOrders()
      setBusyId(null)
    }
  }

  const partnerSelect = (order) => (
    <label className='delivery-minutes'>
      Partner
      <select value={riderFor(order)} onChange={(e)=>setRiderChoice((current)=>({...current,[order._id]:e.target.value}))} aria-label={`Delivery partner for ${order.customer?.name ?? "order"}`}>
        <option value="">Cafe delivers itself</option>
        {partners.map((partner)=><option key={partner._id} value={partner._id}>{partner.name} ({partner.phone})</option>)}
        {/* Keep showing a partner who was switched off after being given this order. */}
        {order.riderId && !partners.some((partner)=>partner._id===order.riderId) && <option value={order.riderId}>{order.rider?.name ?? "Switched-off partner"}</option>}
      </select>
    </label>
  )

  const minutesInput = (order,label) => (
    <label className='delivery-minutes'>
      {label}
      <input type="number" min="1" max="240" step="1" value={minutesFor(order)}
        onChange={(e)=>setMinutes((current)=>({...current,[order._id]:e.target.value}))} aria-label={`${label} for ${order.customer?.name ?? "order"}`} />
      min
    </label>
  )

  return (
    <div className='delivery add flex-col'>
      <h1 className='page-title'>Delivery</h1>
      <div className='delivery-tabs' role='tablist'>
        {["All","Placed","Accepted","Dispatched"].map((name)=>(
          <button key={name} type='button' role='tab' aria-selected={stage===name} className={stage===name ? "active" : ""} onClick={()=>setStage(name)}>
            {name==="All" ? "All active" : name} ({name==="All" ? orders.length : counts[name]})
          </button>
        ))}
      </div>

      {loading && <p className='filters-empty'>Loading...</p>}
      {!loading && shown.length===0 && <p className='filters-empty'>No orders waiting here.</p>}

      <div className='delivery-list'>
        {shown.map((order)=>{
          const location = order.address?.location
          const left = order.etaAt ? new Date(order.etaAt).getTime()-(now+clockOffset) : null
          const busy = busyId===order._id
          return (
            <div key={order._id} className='delivery-card'>
              <div className='delivery-head'>
                <span className={`delivery-badge stage-${order.status.toLowerCase()}`}>{order.status}</span>
                <span className='delivery-placed'>Placed {formatTime(order.date)}</span>
              </div>
              <ol className='delivery-steps' aria-label='Progress'>
                {STAGES.map((name)=>(
                  <li key={name} className={STAGES.indexOf(name)<=STAGES.indexOf(order.status) ? "done" : ""}>{name}</li>
                ))}
              </ol>
              <p className='delivery-items'>{order.items.map((item)=>`${item.name} x ${item.quantity}`).join(", ")}</p>
              <p><b>{order.customer?.name ?? `${order.address?.firstName ?? ""} ${order.address?.lastName ?? ""}`}</b> · {order.address?.phone}</p>
              <p>{formatAddress(order.address)}</p>
              {location && <a className='order-map-link' href={`https://www.google.com/maps?q=${location.latitude},${location.longitude}`} target='_blank' rel='noreferrer'>Open on map</a>}
              <p className='delivery-amount'>Rs.{order.amount}</p>
              <PaymentBadge order={order} />

              <div className='delivery-actions'>
                {order.status==="Placed" && (
                  <button type='button' className='delivery-primary' disabled={busy} onClick={()=>send(order,"Accepted")}>Accept order</button>
                )}
                {order.status==="Accepted" && (
                  <>
                    {partnerSelect(order)}
                    {minutesInput(order,"Delivery in")}
                    <button type='button' className='delivery-primary' disabled={busy} onClick={()=>dispatch(order)}>Dispatch</button>
                  </>
                )}
                {order.status==="Dispatched" && (
                  <>
                    <p className={`delivery-countdown ${left<0 ? "late" : ""}`} aria-live='polite'>
                      {left>=0 ? `Arrives in ${formatCountdown(left)}` : `Late by ${formatCountdown(left)}`}
                      <span> (due {formatTime(order.etaAt)})</span>
                    </p>
                    <p className='delivery-partner'>
                      {order.rider ? <>Partner: <b>{order.rider.name}</b> · {order.rider.phone}</> : "Cafe delivers itself"}
                    </p>
                    {partnerSelect(order)}
                    <div className='delivery-row'>
                      {minutesInput(order,"New time")}
                      <button type='button' disabled={busy} onClick={()=>dispatch(order)}>Update</button>
                    </div>
                    {order.paymentMethod==="cod" && !order.payment && (
                      <button type='button' disabled={busy} onClick={()=>recordCash(order)}>Cash received Rs.{order.amount}</button>
                    )}
                    <button type='button' className='delivery-primary' disabled={busy || (order.paymentMethod==="cod" && !order.payment)}
                      title={order.paymentMethod==="cod" && !order.payment ? "Mark the cash received first" : undefined}
                      onClick={()=>send(order,"Delivered")}>Mark delivered</button>
                    {order.paymentMethod==="cod" && !order.payment && <p className='delivery-hint'>Cash orders can be marked delivered after the cash is received{order.rider ? ` (${order.rider.name} marks this on their phone)` : ""}.</p>}
                  </>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default Delivery
