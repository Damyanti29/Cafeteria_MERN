import React, { useCallback, useEffect, useMemo, useState } from 'react'
import axios from 'axios'
import { notify } from '../../utils/messages'
import './Feedback.css'

const Stars = ({value}) => (
  <span className='feedback-stars' aria-label={`${value} out of 5 stars`}>
    {"★★★★★".slice(0,Math.round(value))}<span className='feedback-stars-off'>{"★★★★★".slice(Math.round(value))}</span>
  </span>
)

// Ratings and notes customers left after delivery.
const Feedback = ({url,token,onLogout}) => {
  const [list,setList] = useState([])
  const [average,setAverage] = useState(null)
  const [loading,setLoading] = useState(true)
  const [rating,setRating] = useState("All")
  const [withNote,setWithNote] = useState(false)

  const fetchFeedback = useCallback(async()=>{
    try {
      const response = await axios.get(`${url}/api/order/feedback`,{headers:{token}})
      if (response.data.success) {
        setList(response.data.data)
        setAverage(response.data.average)
      } else {
        notify.error("Could not load feedback")
      }
    } catch (error) {
      if (error.response?.status===401) {
        notify.error("Please login again")
        onLogout()
      } else {
        notify.error("Could not load feedback")
      }
    } finally {
      setLoading(false)
    }
  },[url,token,onLogout])

  useEffect(()=>{ fetchFeedback() },[fetchFeedback])

  const counts = useMemo(()=>[5,4,3,2,1].map((stars)=>[stars,list.filter((order)=>order.feedback.rating===stars).length]),[list])
  const shown = list.filter((order)=>(rating==="All" || order.feedback.rating===Number(rating)) && (!withNote || order.feedback.note))

  return (
    <div className='feedback add flex-col'>
      <h1 className='page-title'>Feedback</h1>

      {list.length>0 && (
        <div className='feedback-summary'>
          <div>
            <p className='feedback-average'>{average.toFixed(1)}</p>
            <Stars value={average} />
            <p className='feedback-total'>{list.length} rating{list.length===1 ? "" : "s"}</p>
          </div>
          <div className='feedback-bars'>
            {counts.map(([stars,count])=>(
              <div key={stars} className='feedback-bar'>
                <span>{stars} ★</span>
                <div><div style={{width:`${(count/list.length)*100}%`}} /></div>
                <span>{count}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className='filters'>
        <select value={rating} onChange={(e)=>setRating(e.target.value)} aria-label='Rating'>
          <option value="All">All ratings</option>
          {[5,4,3,2,1].map((stars)=><option key={stars} value={stars}>{stars} star{stars===1 ? "" : "s"}</option>)}
        </select>
        <label className='filters-check'>
          <input type='checkbox' checked={withNote} onChange={(e)=>setWithNote(e.target.checked)} /> With a note only
        </label>
      </div>
      <p className='filters-count'>Showing {shown.length} of {list.length}</p>

      {loading && <p className='filters-empty'>Loading...</p>}
      {!loading && list.length===0 && <p className='filters-empty'>No feedback yet. Customers are asked after their order is delivered.</p>}
      {!loading && list.length>0 && shown.length===0 && <p className='filters-empty'>No feedback matches these filters.</p>}

      <div className='feedback-list'>
        {shown.map((order)=>(
          <div key={order._id} className='feedback-card'>
            <div className='feedback-card-head'>
              <Stars value={order.feedback.rating} />
              <span>{new Date(order.feedback.at).toLocaleString()}</span>
            </div>
            {order.feedback.note ? <p className='feedback-note'>“{order.feedback.note}”</p> : <p className='feedback-no-note'>No note</p>}
            <p><b>{order.customer?.name ?? "Deleted customer"}</b>{order.customer?.email ? ` · ${order.customer.email}` : ""}</p>
            <p className='feedback-order'>{order.items.map((item)=>`${item.name} x ${item.quantity}`).join(", ")} · Rs.{order.amount}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

export default Feedback
