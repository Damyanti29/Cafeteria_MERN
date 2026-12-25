import React, { useEffect, useState } from 'react'
import './Add.css'
import axios from 'axios'
import Icon from '../../components/Icon'
import { CATEGORIES } from '../../utils/categories'
import { notify } from '../../utils/messages'

const EMPTY = {name:"",description:"",price:"",category:CATEGORIES[0]}

const Add = ({url,token,onLogout}) => {
  const [image,setImage] = useState(null)
  const [preview,setPreview] = useState("")
  const [data,setData] = useState(EMPTY)
  const [saving,setSaving] = useState(false)

  useEffect(()=>{
    if (!image) return setPreview("")
    const address = URL.createObjectURL(image)
    setPreview(address)
    return ()=>URL.revokeObjectURL(address)
  },[image])

  const onChangeHandler = (event)=>{
    const {name,value} = event.target
    setData((current)=>({...current,[name]:value}))
  }

  const onSubmitHandler = async(event)=>{
    event.preventDefault()
    if (!image) return notify.error("Please choose a picture")
    const formData = new FormData()
    for (const [key,value] of Object.entries(data)) formData.append(key,value)
    formData.append("image",image)
    setSaving(true)
    try {
      const response = await axios.post(`${url}/api/food/add`,formData,{headers:{token}})
      if (response.data.success) {
        notify.success(`${data.name} was added to the menu`)
        setData(EMPTY)
        setImage(null)
      } else {
        notify.error(response.data.message && response.data.message!=="Error" ? response.data.message : "Could not add the food")
      }
    } catch (error) {
      if (error.response?.status===401) {
        notify.error("Please login again")
        onLogout()
      } else {
        // e.g. "Picture must be 2 MB or smaller"
        notify.error(error.response?.data?.message || "Could not add the food")
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className='add'>
      <h1 className='page-title'>Add a dish</h1>
      <form className='add-form' onSubmit={onSubmitHandler}>
        <label className={`add-picture ${image ? "chosen" : ""}`}>
          {/* Clearing the value lets the same file be chosen again. */}
          <input type='file' accept='image/jpeg,image/png,image/webp,image/gif' aria-label='Picture'
            onClick={(e)=>{ e.target.value="" }} onChange={(e)=>{ if (e.target.files[0]) setImage(e.target.files[0]) }} />
          {preview ? <img src={preview} alt='' /> : <Icon name='upload' size={34} />}
          <b>{image ? "Change picture" : "Choose a picture"}</b>
          <span>{image ? image.name : "JPG, PNG, WEBP or GIF, up to 2 MB"}</span>
        </label>

        <div className='add-fields'>
          <label>Name
            <input onChange={onChangeHandler} value={data.name} type='text' name='name' required/>
          </label>
          <label>Description
            <textarea onChange={onChangeHandler} value={data.description} name='description' rows='4' required></textarea>
          </label>
          <div className='add-row'>
            <label>Category
              <select onChange={onChangeHandler} value={data.category} name='category'>
                {CATEGORIES.map((name)=><option key={name} value={name}>{name}</option>)}
              </select>
            </label>
            <label>Price (Rs.)
              <input onChange={onChangeHandler} value={data.price} type='number' name='price' min='1' step='any' required/>
            </label>
          </div>
          <button type='submit' className='add-btn' disabled={saving}>{saving ? "Adding..." : "Add to menu"}</button>
        </div>
      </form>
    </div>
  )
}

export default Add
