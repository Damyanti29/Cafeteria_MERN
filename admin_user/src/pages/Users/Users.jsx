import React, { useEffect, useMemo, useState } from 'react'
import './Users.css'
import axios from 'axios'
import { notify } from '../../utils/messages'

const formatAddress = (a) => [a?.street, a?.city, a?.state, a?.zipcode, a?.country].filter(Boolean).join(", ")
const formatDate = (value) => (value ? new Date(value).toLocaleString() : "-")

const Users = ({url,token,onLogout}) => {
  const [users,setUsers]=useState([])
  const [loading,setLoading]=useState(true)
  const [error,setError]=useState("")
  const [search,setSearch]=useState("")
  const [activity,setActivity]=useState("all")
  const [hasLocation,setHasLocation]=useState(false)
  const [sort,setSort]=useState("newest")

  const shown = useMemo(()=>{
    const query = search.trim().toLowerCase()
    const items = users.filter((user)=>{
      const text = [user.name,user.email,user.phone,user.address?.city,user.address?.state,user.address?.zipcode,formatAddress(user.address)]
      return (!query || text.some((value)=>String(value ?? "").toLowerCase().includes(query))) &&
        (activity==="all" || (activity==="ordered" ? user.orderCount>0 : user.orderCount===0)) &&
        (!hasLocation || Boolean(user.address?.location))
    })
    const time = (value)=>(value ? new Date(value).getTime() : 0)
    const sorters = {
      "newest":(a,b)=>time(b.createdAt)-time(a.createdAt),
      "oldest":(a,b)=>time(a.createdAt)-time(b.createdAt),
      "orders":(a,b)=>b.orderCount-a.orderCount,
      "spent":(a,b)=>b.totalSpent-a.totalSpent,
      "recent-order":(a,b)=>time(b.lastOrderAt)-time(a.lastOrderAt),
      "name":(a,b)=>String(a.name).localeCompare(String(b.name)),
    }
    return [...items].sort(sorters[sort])
  },[users,search,activity,hasLocation,sort])

  const clearFilters =()=>{
    setSearch(""); setActivity("all"); setHasLocation(false); setSort("newest")
  }

  useEffect(()=>{
    const fetchUsers =async()=>{
      try {
        const response =await axios.get(`${url}/api/user/list`,{headers:{token}})
        if (response.data.success) setUsers(response.data.data)
        else setError("Could not load users")
      } catch (error) {
        if (error.response?.status===401) {
          notify.error("Please login again")
          onLogout()
        } else {
          setError("Could not load users")
        }
      } finally {
        setLoading(false)
      }
    }
    fetchUsers()
  },[url,token,onLogout])

  return (
    <div className='users add'>
      <h1 className='page-title'>Registered Users ({users.length})</h1>
      {loading && <p>Loading...</p>}
      {error && <p className='users-error' role='alert'>{error}</p>}
      {!loading && !error && users.length===0 && <p>No users yet.</p>}
      <div className="filters">
        <input type="search" value={search} onChange={(e)=>setSearch(e.target.value)} placeholder="Search name, email, phone, city" aria-label="Search users" />
        <select value={activity} onChange={(e)=>setActivity(e.target.value)} aria-label="Order activity">
          <option value="all">All users</option>
          <option value="ordered">Have ordered</option>
          <option value="none">Never ordered</option>
        </select>
        <label>
          <input type="checkbox" checked={hasLocation} onChange={(e)=>setHasLocation(e.target.checked)} />
          Shared location
        </label>
        <select value={sort} onChange={(e)=>setSort(e.target.value)} aria-label="Sort by">
          <option value="newest">Newest joined</option>
          <option value="oldest">Oldest joined</option>
          <option value="recent-order">Most recent order</option>
          <option value="orders">Most orders</option>
          <option value="spent">Most spent</option>
          <option value="name">Name A-Z</option>
        </select>
        <button type="button" onClick={clearFilters}>Clear</button>
      </div>
      <p className="filters-count">Showing {shown.length} of {users.length}</p>
      <div className="user-list">
        {!loading && users.length>0 && shown.length===0 && <p className="filters-empty">No users match these filters.</p>}
        {shown.map((user)=>{
          const location = user.address?.location
          const deliveryName = [user.address?.firstName,user.address?.lastName].filter(Boolean).join(" ")
          return (
            <div key={user._id} className="user-card">
              <div className="user-card-main">
                <p className='user-name'>{user.name}</p>
                <p>{user.email}</p>
                <p>Phone: {user.phone || "-"}</p>
                <p>Joined: {formatDate(user.createdAt)}</p>
              </div>
              <div>
                <p className='user-label'>Delivery details</p>
                {user.address ? (
                  <>
                    {deliveryName && <p>{deliveryName}</p>}
                    {user.address.email && <p>{user.address.email}</p>}
                    <p>{formatAddress(user.address) || "-"}</p>
                    {location && (
                      <a href={`https://www.google.com/maps?q=${location.latitude},${location.longitude}`} target='_blank' rel='noreferrer'>
                        View location on map
                      </a>
                    )}
                  </>
                ) : <p>No order placed yet</p>}
              </div>
              <div>
                <p className='user-label'>Orders</p>
                <p>Placed: {user.orderCount}</p>
                <p>Total spent: Rs.{user.totalSpent}</p>
                <p>Last order: {formatDate(user.lastOrderAt)}</p>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default Users
