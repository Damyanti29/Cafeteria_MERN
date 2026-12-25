import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { notify } from '../../utils/messages'
import './EditFood.css'
import { CATEGORIES } from '../../utils/categories'


// Form for changing an existing food. Leaving the picture empty keeps the current one.
const EditFood = ({url,token,food,onClose,onSaved,onLogout}) => {
  const [data,setData]=useState({
    name:food.name,
    description:food.description,
    price:String(food.price),
    category:food.category,
  })
  const [image,setImage]=useState(null)
  const [saving,setSaving]=useState(false)
  const [error,setError]=useState("")

  // Keep a category that is not in the standard list (e.g. older data) selectable.
  const categories = CATEGORIES.includes(food.category) ? CATEGORIES : [food.category,...CATEGORIES]

  useEffect(()=>{
    const onKey =(event)=>{ if (event.key==="Escape") onClose() }
    window.addEventListener("keydown",onKey)
    return ()=>window.removeEventListener("keydown",onKey)
  },[onClose])

  const onChangeHandler =(event)=>{
    const {name,value}=event.target
    setData((current)=>({...current,[name]:value}))
  }

  const onSubmit =async(event)=>{
    event.preventDefault()
    setError("")
    setSaving(true)
    const formData = new FormData()
    formData.append("id",food._id)
    for (const [key,value] of Object.entries(data)) formData.append(key,value)
    if (image) formData.append("image",image)
    try {
      const response = await axios.post(`${url}/api/food/update`,formData,{headers:{token}})
      if (response.data.success) {
        onSaved()
      } else {
        setError(response.data.message || "Could not save the changes")
      }
    } catch (err) {
      if (err.response?.status===401) {
        notify.error("Please login again")
        onLogout()
      } else {
        setError(err.response?.data?.message || "Could not save the changes")
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className='edit-food-backdrop' onClick={onClose}>
      <form className='edit-food' onSubmit={onSubmit} onClick={(e)=>e.stopPropagation()} role='dialog' aria-modal='true' aria-labelledby='edit-food-title'>
        <h3 id='edit-food-title'>Edit food</h3>

        <label className='edit-food-image'>
          <img src={image ? URL.createObjectURL(image) : `${url}/images/${food.image}`} alt="" />
          <span>{image ? image.name : "Click to change picture (optional)"}</span>
          <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(e)=>setImage(e.target.files[0] || null)} hidden />
        </label>

        <label>Name
          <input name='name' value={data.name} onChange={onChangeHandler} required />
        </label>
        <label>Description
          <textarea name='description' rows="4" value={data.description} onChange={onChangeHandler} required />
        </label>
        <div className='edit-food-row'>
          <label>Category
            <select name='category' value={data.category} onChange={onChangeHandler}>
              {categories.map((name)=><option key={name} value={name}>{name}</option>)}
            </select>
          </label>
          <label>Price (Rs.)
            <input name='price' type='number' min='1' step='any' value={data.price} onChange={onChangeHandler} required />
          </label>
        </div>

        {error && <p className='edit-food-error' role='alert'>{error}</p>}
        <p className='edit-food-note'>Past orders keep the name and price they were placed with.</p>

        <div className='edit-food-actions'>
          <button type='button' onClick={onClose} disabled={saving}>Cancel</button>
          <button type='submit' className='edit-food-save' disabled={saving}>{saving ? "Saving..." : "Save changes"}</button>
        </div>
      </form>
    </div>
  )
}

export default EditFood
