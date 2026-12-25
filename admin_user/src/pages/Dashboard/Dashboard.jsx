import React, { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import './Dashboard.css'
import { summarise } from './summary'

const rupees = (value) => `Rs.${Number(value.toFixed(2)).toLocaleString("en-IN")}`
const dayName = (date) => date.toLocaleDateString([], {weekday:"short"})
const fullDay = (date) => date.toLocaleDateString([], {weekday:"long",day:"numeric",month:"long"})
const waitedFor = (value) => {
  const minutes = Math.max(0,Math.floor((Date.now()-new Date(value))/60000))
  if (minutes<1) return "just now"
  if (minutes<60) return `${minutes} min ago`
  if (minutes<1440) return `${Math.floor(minutes/60)} h ago`
  const days = Math.floor(minutes/1440)
  return `${days} day${days===1 ? "" : "s"} ago`
}

const Tile = ({to,label,value,note,alert}) => (
  <Link to={to} className={`tile ${alert ? "alert" : ""}`}>
    <span className='tile-label'>{label}</span>
    <strong>{value}</strong>
    <span className='tile-note'>{note}</span>
  </Link>
)

// One bar per day. The chosen day's numbers are written under the title, so they work by mouse, touch and keyboard.
const SalesChart = ({days,weekSales}) => {
  const [chosen,setChosen] = useState(null)
  const highest = Math.max(...days.map((day)=>day.sales),1)
  const day = chosen===null ? null : days[chosen]
  return (
    <section className='panel'>
      <h2>Sales, last 7 days</h2>
      <p className='panel-note' aria-live='polite'>
        {day ? `${fullDay(day.date)}: ${rupees(day.sales)} from ${day.orders} order${day.orders===1 ? "" : "s"}` : `${rupees(weekSales)} in total`}
      </p>
      <div className='sales-chart' onMouseLeave={()=>setChosen(null)}>
        {days.map((item,index)=>(
          <button key={item.date.toISOString()} type='button' className={chosen===index ? "chosen" : ""}
            onMouseEnter={()=>setChosen(index)} onFocus={()=>setChosen(index)} onBlur={()=>setChosen(null)} onClick={()=>setChosen(index)}
            aria-label={`${fullDay(item.date)}: ${rupees(item.sales)} from ${item.orders} orders`}>
            <span className='sales-value'>{item.sales>0 ? rupees(item.sales) : ""}</span>
            <span className='sales-bar' style={{height:`${(item.sales/highest)*150}px`}} />
            <span className='sales-day'>{index===days.length-1 ? "Today" : dayName(item.date)}</span>
          </button>
        ))}
      </div>
    </section>
  )
}

const Dashboard = ({orders,loading,error}) => {
  const data = useMemo(()=>summarise(orders),[orders])

  if (loading) return (
    <div className='add' role='status' aria-label='Loading the dashboard'>
      <h1 className='page-title'>Dashboard</h1>
      <div className='tiles'>{[1,2,3,4].map((n)=><div key={n} className='tile placeholder' />)}</div>
      <div className='panels'>{[1,2,3].map((n)=><div key={n} className='panel placeholder' />)}</div>
    </div>
  )

  const {today,yesterday,waiting,bestSellers} = data
  return (
    <div className='add'>
      <h1 className='page-title'>Dashboard</h1>
      {error && <p className='dashboard-error' role='alert'>{error}</p>}
      {/* Without any orders and with an error, zeros would be misleading. */}
      {!(error && orders.length===0) && <>
        <div className='tiles'>
          <Tile to='/orders' label='Orders today' value={today.orders} note={`Yesterday: ${yesterday.orders}`} />
          <Tile to='/orders' label='Sales today' value={rupees(today.sales)} note={`Yesterday: ${rupees(yesterday.sales)}`} />
          <Tile to='/delivery' label='Waiting to be accepted' value={waiting.length} note={waiting.length ? `Oldest: ${waitedFor(waiting[0].date)}` : "All caught up"} alert={waiting.length>0} />
          <Tile to='/delivery' label='Out for delivery' value={data.onTheWay} note={`Being prepared: ${data.accepted}`} />
        </div>

        <div className='panels'>
          <SalesChart days={data.days} weekSales={data.weekSales} />

          <section className='panel'>
            <h2>Best sellers</h2>
            <p className='panel-note'>Last 30 days</p>
            {bestSellers.length===0 && <p>No dishes sold yet.</p>}
            <ol className='best-sellers'>
              {bestSellers.map((dish)=>(
                <li key={dish.key}>
                  <span>{dish.name}</span>
                  <b>{dish.sold} sold</b>
                  <div style={{width:`${(dish.sold/bestSellers[0].sold)*100}%`}} />
                </li>
              ))}
            </ol>
          </section>

          <section className='panel waiting-panel'>
            <h2>Waiting to be accepted</h2>
            {waiting.length===0 && <p>No orders waiting. New ones appear here by themselves.</p>}
            <ul className='waiting-list'>
              {waiting.slice(0,5).map((order)=>(
                <li key={order._id}>
                  <div>
                    <b>{order.customer?.name ?? "Unknown customer"}</b>
                    <p>{order.items.map((item)=>`${item.name} x ${item.quantity}`).join(", ")}</p>
                  </div>
                  <div className='waiting-amount'>
                    <b>{rupees(Number(order.amount) || 0)}</b>
                    <p>{waitedFor(order.date)}</p>
                  </div>
                </li>
              ))}
            </ul>
            {waiting.length>0 && <Link to='/delivery' className='panel-link'>{waiting.length>5 ? `See all ${waiting.length} in Delivery` : "Accept in Delivery"}</Link>}
          </section>
        </div>
      </>}
    </div>
  )
}

export default Dashboard
