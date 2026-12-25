import React, { useEffect, useMemo, useState } from 'react'
import './orders.css'
import axios from 'axios'
import { notify } from '../../utils/messages'
import PaymentBadge from '../../utils/payment'
import { assets } from '../../assets/assets'

const Orders = ({url,token,onLogout}) => {
  const [orders,setOrders]=useState([])
  const [loading,setLoading]=useState(true)
  const [error,setError]=useState("")

  useEffect(()=>{
    const fetchOrders =async()=>{
      try {
        const response =await axios.get(`${url}/api/order/list`,{headers:{token}})
        if (response.data.success) setOrders(response.data.data)
        else setError("Could not load orders")
      } catch (error) {
        if (error.response?.status===401) {
          notify.error("Please login again")
          onLogout()
        } else {
          setError("Could not load orders")
        }
      } finally {
        setLoading(false)
      }
    }
    fetchOrders()
  },[url,token,onLogout])

  const address =(a={})=>[a.street,a.city,a.state,a.country,a.zipcode].filter(Boolean).join(", ")

  const [search,setSearch]=useState("")
  const [status,setStatus]=useState("All")
  const [fromDate,setFromDate]=useState("")
  const [toDate,setToDate]=useState("")
  const [minAmount,setMinAmount]=useState("")
  const [maxAmount,setMaxAmount]=useState("")
  const [sort,setSort]=useState("newest")

  const statuses = useMemo(()=>[...new Set(orders.map((order)=>order.status))].sort(),[orders])

  const shown = useMemo(()=>{
    const query = search.trim().toLowerCase()
    // Dates from the pickers are whole days in the admin's own time zone.
    const from = fromDate ? new Date(`${fromDate}T00:00:00`) : null
    const to = toDate ? new Date(`${toDate}T23:59:59.999`) : null
    const items = orders.filter((order)=>{
      const date = new Date(order.date)
      const text = [
        ...order.items.map((item)=>item.name),
        order.customer?.name, order.customer?.email,
        order.address?.firstName, order.address?.lastName, order.address?.email,
        order.address?.phone, address(order.address), order._id,
      ]
      return (!query || text.some((value)=>String(value ?? "").toLowerCase().includes(query))) &&
        (status==="All" || order.status===status) &&
        (!from || date>=from) && (!to || date<=to) &&
        (minAmount==="" || order.amount>=Number(minAmount)) &&
        (maxAmount==="" || order.amount<=Number(maxAmount))
    })
    const sorters = {
      "newest":(a,b)=>new Date(b.date)-new Date(a.date),
      "oldest":(a,b)=>new Date(a.date)-new Date(b.date),
      "amount-desc":(a,b)=>b.amount-a.amount,
      "amount-asc":(a,b)=>a.amount-b.amount,
    }
    return [...items].sort(sorters[sort])
  },[orders,search,status,fromDate,toDate,minAmount,maxAmount,sort])

  const clearFilters =()=>{
    setSearch(""); setStatus("All"); setFromDate(""); setToDate(""); setMinAmount(""); setMaxAmount(""); setSort("newest")
  }

  return (
    <div className='orders add'>
      <h1 className='page-title'>Orders ({orders.length})</h1>
      {loading && <p>Loading...</p>}
      {error && <p className='orders-error' role='alert'>{error}</p>}
      {!loading && !error && orders.length===0 && <p>No orders yet.</p>}
      <div className="filters">
        <input type="search" value={search} onChange={(e)=>setSearch(e.target.value)} placeholder="Search food, customer, phone, address" aria-label="Search orders" />
        <select value={status} onChange={(e)=>setStatus(e.target.value)} aria-label="Status">
          <option value="All">All statuses</option>
          {statuses.map((name)=><option key={name} value={name}>{name}</option>)}
        </select>
        <label>From <input type="date" value={fromDate} onChange={(e)=>setFromDate(e.target.value)} /></label>
        <label>To <input type="date" value={toDate} onChange={(e)=>setToDate(e.target.value)} /></label>
        <input type="number" min="0" value={minAmount} onChange={(e)=>setMinAmount(e.target.value)} placeholder="Min Rs." aria-label="Minimum amount" />
        <input type="number" min="0" value={maxAmount} onChange={(e)=>setMaxAmount(e.target.value)} placeholder="Max Rs." aria-label="Maximum amount" />
        <select value={sort} onChange={(e)=>setSort(e.target.value)} aria-label="Sort by">
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="amount-desc">Amount: high to low</option>
          <option value="amount-asc">Amount: low to high</option>
        </select>
        <button type="button" onClick={clearFilters}>Clear</button>
      </div>
      <p className="filters-count">
        Showing {shown.length} of {orders.length} · Total Rs.{shown.reduce((sum,order)=>sum+(Number(order.amount)||0),0)}
      </p>
      <div className="order-list">
        {!loading && orders.length>0 && shown.length===0 && <p className="filters-empty">No orders match these filters.</p>}
        {shown.map((order)=>(
          <div key={order._id} className="order-item">
            <img src={assets.parcel_icon} alt="" />
            <div>
              <p className='order-item-food'>
                {order.items.map((item)=>`${item.name} x ${item.quantity}`).join(", ")}
              </p>
              <p className='order-item-name'>
                {[order.address?.firstName,order.address?.lastName].filter(Boolean).join(" ") || order.customer?.name || "Unknown customer"}
              </p>
              {order.customer && <p>Account: {order.customer.name} ({order.customer.email})</p>}
              {address(order.address) && <p>{address(order.address)}</p>}
              {order.address?.phone && <p>Phone: {order.address.phone}</p>}
              {order.address?.location && (
                <a className='order-map-link' href={`https://www.google.com/maps?q=${order.address.location.latitude},${order.address.location.longitude}`} target='_blank' rel='noreferrer'>
                  View location on map
                </a>
              )}
            </div>
            <p>Items: {order.items.length}</p>
            <p>Rs.{order.amount}</p>
            <div>
              <p className='order-status'>{order.status}</p>
              <PaymentBadge order={order} />
              {order.paymentId && <p className='order-date'>Ref: {order.paymentId}</p>}
              {order.rider && <p className='order-date'>Partner: {order.rider.name}</p>}
              <p className='order-date'>{new Date(order.date).toLocaleString()}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default Orders
