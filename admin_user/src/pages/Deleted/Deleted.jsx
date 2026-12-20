import React, { useCallback, useEffect, useState } from 'react'
import axios from 'axios'
import '../List/List.css'
import './Deleted.css'

// Food the admin deleted. It is hidden from the menu and can be restored or deleted for good.
const Deleted = ({url,token,onLogout}) => {
  const [list,setList]=useState([])
  const [loading,setLoading]=useState(true)
  const [busyId,setBusyId]=useState(null)

  const handleError = useCallback((error,message)=>{
    if (error.response?.status===401) {
      alert("Please login again")
      onLogout()
    } else {
      console.error(error)
      alert(error.response?.data?.message || message)
    }
  },[onLogout])

  const fetchDeleted = useCallback(async()=>{
    try {
      const response = await axios.get(`${url}/api/food/deleted`,{headers:{token}})
      if (response.data.success) setList(response.data.data)
      else alert("Could not load deleted food")
    } catch (error) {
      handleError(error,"Could not load deleted food")
    } finally {
      setLoading(false)
    }
  },[url,token,handleError])

  useEffect(()=>{ fetchDeleted() },[fetchDeleted])

  const act = async(food,action)=>{
    if (action==="purge" && !window.confirm(`Delete "${food.name}" for good? Its picture is removed too. This cannot be undone.`)) return
    setBusyId(food._id)
    try {
      const response = await axios.post(`${url}/api/food/${action}`,{id:food._id},{headers:{token}})
      if (!response.data.success) alert(response.data.message || "Something went wrong")
      await fetchDeleted()
    } catch (error) {
      handleError(error,"Something went wrong")
    } finally {
      setBusyId(null)
    }
  }

  const formatDate = (value)=> value ? new Date(value).toLocaleString() : ""

  return (
    <div className='list add flex-col'>
      <p>Recently Deleted</p>
      <p className="filters-count">Deleted food is hidden from the menu. Restore puts it back; Delete forever removes it for good.</p>
      <div className="list-table">
        <div className="list-table-format deleted-format title">
          <b>Image</b>
          <b>Name</b>
          <b>Category</b>
          <b>Price</b>
          <b>Deleted on</b>
          <b>Action</b>
        </div>
        {loading && <p className="filters-empty">Loading...</p>}
        {!loading && list.length===0 && <p className="filters-empty">Nothing here. Deleted food will show up in this list.</p>}
        {list.map((item)=>(
          <div key={item._id} className="list-table-format deleted-format">
            <img src={`${url}/images/`+item.image} alt="" />
            <p>{item.name}</p>
            <p>{item.category}</p>
            <p>Rs.{item.price}</p>
            <p>{formatDate(item.deletedAt)}</p>
            <div className='list-actions'>
              <button type='button' className='edit-btn' disabled={busyId===item._id} onClick={()=>act(item,"restore")} aria-label={`Restore ${item.name}`}>Restore</button>
              <button type='button' className='purge-btn' disabled={busyId===item._id} onClick={()=>act(item,"purge")} aria-label={`Delete ${item.name} forever`}>Delete forever</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default Deleted
