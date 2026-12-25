import React, { useCallback, useEffect, useState } from 'react'
import axios from 'axios'
import { notify, ask } from '../../utils/messages'
import './MyDeliveries.css'

const REFRESH_MS = 20000

const formatAddress = (a) => [a?.street, a?.city, a?.state, a?.zipcode].filter(Boolean).join(", ")
const formatTime = (value) => (value ? new Date(value).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"}) : "")
const formatCountdown = (ms) => {
  const total = Math.round(Math.abs(ms)/1000)
  return `${Math.floor(total/60)}:${String(total%60).padStart(2,"0")}`
}
const mapLink = (address) => address?.location
  ? `https://www.google.com/maps?q=${address.location.latitude},${address.location.longitude}`
  : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(formatAddress(address))}`

// The delivery partner's page: orders given to them, with cash collection and "Mark delivered".
const MyDeliveries = ({url,token,onLogout}) => {
  const [orders,setOrders] = useState([])
  const [name,setName] = useState("")
  const [loading,setLoading] = useState(true)
  const [tab,setTab] = useState("active")
  const [busyId,setBusyId] = useState(null)
  const [clockOffset,setClockOffset] = useState(0)
  const [now,setNow] = useState(Date.now())

  const fetchOrders = useCallback(async()=>{
    try {
      const response = await axios.get(`${url}/api/delivery/orders`,{headers:{token}})
      if (response.data.success) {
        setOrders(response.data.data)
        setName(response.data.partner?.name ?? "")
        if (response.data.serverTime) setClockOffset(new Date(response.data.serverTime).getTime()-Date.now())
      }
    } catch (error) {
      if (error.response?.status===401) {
        notify.error("Please login again")
        onLogout()
      }
    } finally {
      setLoading(false)
    }
  },[url,token,onLogout])

  useEffect(()=>{
    fetchOrders()
    const refresh = setInterval(fetchOrders,REFRESH_MS)
    const tick = setInterval(()=>setNow(Date.now()),1000)
    return ()=>{ clearInterval(refresh); clearInterval(tick) }
  },[fetchOrders])

  const act = async(order,action)=>{
    const question = action==="cash"
      ? `Did you receive Rs.${order.amount} in cash from ${order.customer?.name ?? "the customer"}?`
      : `Mark the order for ${order.customer?.name ?? "this customer"} as delivered?`
    if (!await ask(question,action==="cash" ? {title:"Cash received?",confirm:"Yes, received"} : {title:"Mark as delivered?",confirm:"Mark delivered"})) return
    setBusyId(order._id)
    try {
      const response = await axios.post(`${url}/api/delivery/${action==="cash" ? "cash" : "delivered"}`,{orderId:order._id},{headers:{token}})
      if (response.data.success) notify.success(response.data.message)
      else notify.error(response.data.message || "Something went wrong")
    } catch (error) {
      if (error.response?.status===401) {
        notify.error("Please login again")
        return onLogout()
      }
      notify.error(error.response?.data?.message || "Something went wrong")
    } finally {
      await fetchOrders()
      setBusyId(null)
    }
  }

  const active = orders.filter((order)=>order.status==="Dispatched")
  const done = orders.filter((order)=>order.status==="Delivered")
  const cashToCollect = active.filter((order)=>order.paymentMethod==="cod" && !order.payment).reduce((sum,order)=>sum+order.amount,0)
  const cashCollected = orders.filter((order)=>order.paymentMethod==="cod" && order.payment).reduce((sum,order)=>sum+order.amount,0)
  const shown = tab==="active" ? active : done

  return (
    <div className='my-deliveries'>
      <div className='md-header'>
        <h2>{name ? `Hi, ${name}` : "My Deliveries"}</h2>
        <div className='md-summary'>
          <div><b>{active.length}</b><span>to deliver</span></div>
          <div><b>Rs.{cashToCollect}</b><span>cash to collect</span></div>
          <div><b>Rs.{cashCollected}</b><span>cash collected (24h)</span></div>
        </div>
      </div>

      <div className='md-tabs' role='tablist'>
        <button type='button' role='tab' aria-selected={tab==="active"} className={tab==="active" ? "active" : ""} onClick={()=>setTab("active")}>To deliver ({active.length})</button>
        <button type='button' role='tab' aria-selected={tab==="done"} className={tab==="done" ? "active" : ""} onClick={()=>setTab("done")}>Delivered today ({done.length})</button>
      </div>

      {loading && <p className='md-empty'>Loading...</p>}
      {!loading && shown.length===0 && (
        <p className='md-empty'>{tab==="active" ? "No deliveries right now. New orders appear here when the cafe dispatches them to you." : "Nothing delivered in the last 24 hours."}</p>
      )}

      <div className='md-list'>
        {shown.map((order)=>{
          const cod = order.paymentMethod==="cod"
          const cashDue = cod && !order.payment
          const left = order.etaAt ? new Date(order.etaAt).getTime()-(now+clockOffset) : null
          const busy = busyId===order._id
          const phone = order.address?.phone || order.customer?.phone
          return (
            <div key={order._id} className={`md-card ${order.status==="Delivered" ? "done" : ""}`}>
              {order.status==="Dispatched" ? (
                <p className={`md-countdown ${left<0 ? "late" : ""}`}>
                  {left>=0 ? `Due in ${formatCountdown(left)}` : `Late by ${formatCountdown(left)}`} <span>({formatTime(order.etaAt)})</span>
                </p>
              ) : (
                <p className='md-delivered'>✓ Delivered at {formatTime(order.deliveredAt)}</p>
              )}

              <p className='md-customer'>{[order.address?.firstName,order.address?.lastName].filter(Boolean).join(" ") || order.customer?.name || "Customer"}</p>
              {phone && <a className='md-link' href={`tel:${phone}`}>Call {phone}</a>}
              <p>{formatAddress(order.address)}</p>
              <a className='md-link' href={mapLink(order.address)} target='_blank' rel='noreferrer'>Open in maps</a>

              <ul className='md-items'>
                {order.items.map((item,index)=><li key={index}>{item.name} × {item.quantity}</li>)}
              </ul>

              <div className={`md-payment ${cashDue ? "due" : "paid"}`}>
                {!cod && <>Paid online · <b>do not collect cash</b></>}
                {cashDue && <>Collect <b>Rs.{order.amount}</b> in cash</>}
                {cod && order.payment && <>Cash Rs.{order.amount} received{order.cashCollectedAt ? ` at ${formatTime(order.cashCollectedAt)}` : ""}</>}
              </div>

              {order.status==="Dispatched" && (
                <div className='md-actions'>
                  {cashDue && (
                    <button type='button' className='md-cash' disabled={busy} onClick={()=>act(order,"cash")}>Cash received Rs.{order.amount}</button>
                  )}
                  <button type='button' className='md-deliver' disabled={busy || cashDue} onClick={()=>act(order,"delivered")}>Mark delivered</button>
                  {cashDue && <p className='md-hint'>Collect the cash first. Then you can mark the order delivered.</p>}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default MyDeliveries
