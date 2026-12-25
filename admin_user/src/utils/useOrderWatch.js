import { useCallback, useEffect, useRef, useState } from 'react'
import axios from 'axios'
import { notify } from './messages'
import { isSoundOn, playChime } from './newOrderSound'

const REFRESH_MS = 20000

// Keeps the admin's orders up to date on every page, and announces orders that arrive while the site is open.
// `onOpen` runs when the admin clicks the announcement.
export const useOrderWatch = ({url,token,onLogout,onOpen}) => {
  const [orders,setOrders] = useState([])
  const [loading,setLoading] = useState(true)
  const [error,setError] = useState("")
  // Ids already seen; null until the first load, so existing orders are not announced.
  const seen = useRef(null)
  const openRef = useRef(onOpen)
  useEffect(()=>{ openRef.current = onOpen })

  const refresh = useCallback(async()=>{
    if (!token) return
    try {
      const response = await axios.get(`${url}/api/order/list`,{headers:{token}})
      // The admin may have logged out while this was loading.
      if (localStorage.getItem("adminToken")!==token) return
      if (!response.data.success) throw new Error("Could not load orders")
      const list = response.data.data
      const fresh = seen.current ? list.filter((order)=>order.status==="Placed" && !seen.current.has(order._id)) : []
      seen.current = new Set([...(seen.current ?? []),...list.map((order)=>order._id)])
      setOrders(list)
      setError("")
      if (fresh.length) {
        const [first] = fresh
        notify.order(
          fresh.length===1 ? `New order from ${first.customer?.name ?? "a customer"}, Rs.${first.amount}` : `${fresh.length} new orders`,
          first._id,
          ()=>openRef.current(),
        )
        if (isSoundOn()) playChime()
      }
    } catch (err) {
      if (err.response?.status===401) {
        if (localStorage.getItem("adminToken")!==token) return
        notify.error("Please login again")
        onLogout()
      } else {
        setError("Could not load orders. Trying again shortly.")
      }
    } finally {
      setLoading(false)
    }
  },[url,token,onLogout])

  useEffect(()=>{
    seen.current = null
    setOrders([])
    setLoading(true)
    refresh()
    const timer = setInterval(refresh,REFRESH_MS)
    return ()=>clearInterval(timer)
  },[refresh])

  const waiting = orders.filter((order)=>order.status==="Placed").length

  // Shows the number on the browser tab too, for when another tab is open.
  useEffect(()=>{
    document.title = waiting ? `(${waiting}) Cafeteria Admin` : "Cafeteria Admin"
    return ()=>{ document.title = "Cafeteria Admin" }
  },[waiting])

  return {orders,loading,error,waiting,refresh}
}
