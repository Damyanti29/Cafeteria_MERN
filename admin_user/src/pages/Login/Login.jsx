import React, { useState } from 'react'
import './Login.css'
import axios from 'axios'

// One login page for both the admin and delivery partners. Each gets its own token and sees only their own pages.
const ROLES = {
    admin:{title:"Admin Login",endpoint:"/api/user/admin",emailLabel:"Admin email"},
    delivery:{title:"Delivery Partner Login",endpoint:"/api/delivery/login",emailLabel:"Your login email"},
}

const Login = ({url,onLogin}) => {
    const [role,setRole]=useState("admin")
    const [data,setData]=useState({email:"",password:""})
    const [error,setError]=useState("")
    const [sending,setSending]=useState(false)

    const onChangeHandler =(event)=>{
        const {name,value} = event.target;
        setData(data=>({...data,[name]:value}))
    }

    const switchRole =(next)=>{
        setRole(next)
        setError("")
    }

    const onSubmitHandler =async(event)=>{
        event.preventDefault();
        setError("")
        setSending(true)
        try {
            const response =await axios.post(`${url}${ROLES[role].endpoint}`,data)
            if (response.data.success) onLogin(role,response.data.token)
            else setError(response.data.message || "Could not log in")
        } catch (error) {
            setError(error.response?.data?.message || "Cannot reach the backend")
        } finally {
            setSending(false)
        }
    }

    return (
        <form className='admin-login' onSubmit={onSubmitHandler}>
            <div className='login-roles' role='tablist' aria-label='Log in as'>
                <button type='button' role='tab' aria-selected={role==="admin"} className={role==="admin" ? "active" : ""} onClick={()=>switchRole("admin")}>Admin</button>
                <button type='button' role='tab' aria-selected={role==="delivery"} className={role==="delivery" ? "active" : ""} onClick={()=>switchRole("delivery")}>Delivery partner</button>
            </div>
            <h2>{ROLES[role].title}</h2>
            <input onChange={onChangeHandler} value={data.email} type="email" name='email' placeholder={ROLES[role].emailLabel} aria-label={ROLES[role].emailLabel} autoComplete='username' required/>
            <input onChange={onChangeHandler} value={data.password} type="password" name='password' placeholder='Password' aria-label='Password' autoComplete='current-password' required/>
            {error && <p className='admin-login-error' role='alert'>{error}</p>}
            <button type='submit' disabled={sending}>{sending ? "Logging in..." : "Login"}</button>
            {role==="delivery" && <p className='login-hint'>Your account is created by the cafe admin.</p>}
        </form>
    )
}

export default Login
