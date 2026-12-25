import React, { useCallback, useEffect, useState } from 'react'
import axios from 'axios'
import { notify, ask } from '../../utils/messages'
import './Partners.css'

const EMPTY = {name:"",email:"",phone:"",password:""}

// One partner: shows their details, and lets the admin edit them, reset the password,
// switch the login off/on or delete the account.
const PartnerCard = ({partner,url,token,handleError,refresh}) => {
  // "view", "edit" or "password"
  const [mode,setMode] = useState("view")
  const [details,setDetails] = useState({name:partner.name,email:partner.email,phone:partner.phone})
  const [password,setPassword] = useState("")
  const [error,setError] = useState("")
  const [busy,setBusy] = useState(false)

  const open = (next)=>{
    setDetails({name:partner.name,email:partner.email,phone:partner.phone})
    setPassword("")
    setError("")
    setMode(next)
  }

  // Sends a request; returns the reply when it worked, otherwise shows the reason and returns null.
  const send = async(path,body,fallback)=>{
    setBusy(true)
    setError("")
    try {
      const response = await axios.post(`${url}/api/delivery/partners/${path}`,body,{headers:{token}})
      if (response.data.success) return response.data
      setError(response.data.message || fallback)
    } catch (err) {
      setError(handleError(err,fallback))
    } finally {
      setBusy(false)
    }
    return null
  }

  const saveDetails = async(event)=>{
    event.preventDefault()
    const changes = {}
    for (const field of ["name","email","phone"]) {
      if (details[field].trim()!==partner[field]) changes[field] = details[field]
    }
    if (Object.keys(changes).length===0) return setMode("view")
    const reply = await send("update",{id:partner._id,...changes},"Could not save the changes")
    if (!reply) return
    notify.success(changes.email ? `${reply.data.name} now logs in with ${reply.data.email}` : reply.message)
    setMode("view")
    await refresh()
  }

  const savePassword = async(event)=>{
    event.preventDefault()
    const reply = await send("password",{id:partner._id,password},"Could not change the password")
    if (!reply) return
    notify.success(reply.message)
    setMode("view")
  }

  const setActive = async(active)=>{
    if (!active && !await ask(`Switch off ${partner.name}? They will be logged out and cannot log in until you switch them back on.`,{title:"Switch off this partner?",confirm:"Switch off"})) return
    const reply = await send("status",{id:partner._id,active},"Could not update")
    if (!reply) return
    notify.success(reply.message)
    await refresh()
  }

  const remove = async()=>{
    const sure = await ask(
      `Delete ${partner.name} (${partner.email})?\n\n` +
      `Their account is removed for good and they cannot log in any more. ` +
      `Their past deliveries keep their name.\n\nThis cannot be undone.`,
      {title:"Delete this partner?",confirm:"Delete",danger:true}
    )
    if (!sure) return
    const reply = await send("delete",{id:partner._id},"Could not delete the delivery partner")
    if (!reply) return
    notify.success(reply.message)
    await refresh()
  }

  const onDetail = (event)=>{
    const {name,value} = event.target
    setDetails((current)=>({...current,[name]:value}))
  }

  return (
    <div className={`partner-card ${partner.active ? "" : "off"}`}>
      <div className='partner-card-head'>
        <p className='partner-name'>{partner.name}</p>
        <span className={`partner-state ${partner.active ? "on" : "off"}`}>{partner.active ? "Active" : "Switched off"}</span>
      </div>

      {mode==="edit" ? (
        <form className='partner-edit' onSubmit={saveDetails}>
          <label>Name<input name='name' value={details.name} onChange={onDetail} required /></label>
          <label>Phone<input name='phone' value={details.phone} onChange={onDetail} inputMode='tel' required /></label>
          <label>Login email<input name='email' type='email' value={details.email} onChange={onDetail} autoComplete='off' required /></label>
          {error && <p className='partner-error' role='alert'>{error}</p>}
          <div className='partner-actions'>
            <button type='submit' className='solid' disabled={busy}>{busy ? "Saving..." : "Save"}</button>
            <button type='button' disabled={busy} onClick={()=>setMode("view")}>Cancel</button>
          </div>
        </form>
      ) : mode==="password" ? (
        <form className='partner-edit' onSubmit={savePassword}>
          <label>New password for {partner.name}
            <input type='password' value={password} onChange={(e)=>setPassword(e.target.value)} placeholder='8+ characters' autoComplete='new-password' minLength={8} required autoFocus />
          </label>
          <p className='partner-hint'>They are logged out everywhere and must log in again with this password. Share it with them.</p>
          {error && <p className='partner-error' role='alert'>{error}</p>}
          <div className='partner-actions'>
            <button type='submit' className='solid' disabled={busy}>{busy ? "Saving..." : "Set password"}</button>
            <button type='button' disabled={busy} onClick={()=>setMode("view")}>Cancel</button>
          </div>
        </form>
      ) : (
        <>
          <p>{partner.phone}</p>
          <p>{partner.email}</p>
          <p className='partner-stats'><b>{partner.onTheWay}</b> on the way · <b>{partner.delivered}</b> delivered</p>
          {error && <p className='partner-error' role='alert'>{error}</p>}
          <div className='partner-actions'>
            <button type='button' disabled={busy} onClick={()=>open("edit")}>Edit</button>
            <button type='button' disabled={busy} onClick={()=>open("password")}>Reset password</button>
            <button type='button' disabled={busy} onClick={()=>setActive(!partner.active)}>
              {partner.active ? "Switch off" : "Switch on"}
            </button>
            <button type='button' className='danger' disabled={busy} onClick={remove}>Delete</button>
          </div>
        </>
      )}
    </div>
  )
}

// Delivery partner accounts: add new ones, see their deliveries, edit, reset passwords, switch off or delete.
const Partners = ({url,token,onLogout}) => {
  const [list,setList] = useState([])
  const [loading,setLoading] = useState(true)
  const [form,setForm] = useState(EMPTY)
  const [saving,setSaving] = useState(false)
  const [error,setError] = useState("")

  const handleError = useCallback((err,message)=>{
    if (err.response?.status===401) {
      notify.error("Please login again")
      onLogout()
      return ""
    }
    return err.response?.data?.message || message
  },[onLogout])

  const fetchList = useCallback(async()=>{
    try {
      const response = await axios.get(`${url}/api/delivery/partners`,{headers:{token}})
      if (response.data.success) setList(response.data.data)
    } catch (err) {
      const message = handleError(err,"Could not load delivery partners")
      if (message) notify.error(message)
    } finally {
      setLoading(false)
    }
  },[url,token,handleError])

  useEffect(()=>{ fetchList() },[fetchList])

  const onChange = (event)=>{
    const {name,value} = event.target
    setForm((current)=>({...current,[name]:value}))
  }

  const addPartner = async(event)=>{
    event.preventDefault()
    setError("")
    setSaving(true)
    try {
      const response = await axios.post(`${url}/api/delivery/partners`,form,{headers:{token}})
      if (response.data.success) {
        notify.success(`${response.data.data.name} can now log in with ${response.data.data.email} and the password you set.`)
        setForm(EMPTY)
        await fetchList()
      } else {
        setError(response.data.message || "Could not add the delivery partner")
      }
    } catch (err) {
      setError(handleError(err,"Could not add the delivery partner"))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className='partners add flex-col'>
      <h1 className='page-title'>Delivery Partners</h1>

      <form className='partner-form' onSubmit={addPartner}>
        <p className='partner-form-title'>Add a delivery partner</p>
        <div className='partner-form-grid'>
          <input name='name' value={form.name} onChange={onChange} placeholder='Full name' aria-label='Full name' required />
          <input name='phone' value={form.phone} onChange={onChange} placeholder='Phone' aria-label='Phone' inputMode='tel' required />
          <input name='email' type='email' value={form.email} onChange={onChange} placeholder='Login email' aria-label='Login email' autoComplete='off' required />
          <input name='password' type='password' value={form.password} onChange={onChange} placeholder='Password (8+ characters)' aria-label='Password' autoComplete='new-password' minLength={8} required />
        </div>
        {error && <p className='partner-error' role='alert'>{error}</p>}
        <p className='partner-hint'>Share the email and password with the partner. They log in on this same website by choosing &ldquo;Delivery partner&rdquo;.</p>
        <button type='submit' disabled={saving}>{saving ? "Adding..." : "Add partner"}</button>
      </form>

      {loading && <p className='filters-empty'>Loading...</p>}
      {!loading && list.length===0 && <p className='filters-empty'>No delivery partners yet.</p>}

      <div className='partner-list'>
        {list.map((partner)=>(
          <PartnerCard key={partner._id} partner={partner} url={url} token={token} handleError={handleError} refresh={fetchList} />
        ))}
      </div>
    </div>
  )
}

export default Partners
