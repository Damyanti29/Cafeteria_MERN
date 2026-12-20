import React, { useState } from 'react'
import './Login.css'
import axios from 'axios'

const Login = ({url,onLogin}) => {
    const [data,setData]=useState({email:"",password:""})
    const [error,setError]=useState("")

    const onChangeHandler =(event)=>{
        const {name,value} = event.target;
        setData(data=>({...data,[name]:value}))
    }

    const onSubmitHandler =async(event)=>{
        event.preventDefault();
        setError("")
        try {
            const response =await axios.post(`${url}/api/user/admin`,data)
            onLogin(response.data.token)
        } catch (error) {
            setError(error.response?.data?.message || "Cannot reach the backend")
        }
    }

    return (
        <form className='admin-login' onSubmit={onSubmitHandler}>
            <h2>Admin Login</h2>
            <input onChange={onChangeHandler} value={data.email} type="email" name='email' placeholder='Admin email' aria-label='Admin email' autoComplete='username' required/>
            <input onChange={onChangeHandler} value={data.password} type="password" name='password' placeholder='Password' aria-label='Password' autoComplete='current-password' required/>
            {error && <p className='admin-login-error' role='alert'>{error}</p>}
            <button type='submit'>Login</button>
        </form>
    )
}

export default Login
