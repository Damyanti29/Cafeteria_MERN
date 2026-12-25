import React, { useState } from 'react'
import './Login.css'
import { assets } from '../../assets/frontend_assets/assets'
import { useContext } from 'react'
import axios from 'axios'
import { StoreContext } from '../context/StoreContext'


const Login = ({ setShowLogin }) => {

  const {url,signIn}= useContext(StoreContext)
  const [currState, setCurrState] = useState("Sign Up")
  const [data,setData]=useState({
    name:"",
    email:"",
    password:""
  })
  const [sending,setSending]=useState(false)
  const onChangeHandler = (event)=>{
    const name = event.target.name;
    const value = event.target.value;
    setData(data=>({...data,[name]:value}))

  }


  const onLogin= async (event)=>{
event.preventDefault()
let newUrl = url;
if (currState==="Login") {
  newUrl+="/api/user/login"
}else{
  newUrl +="/api/user/register"
}
setSending(true)
try {
  const response =await axios.post(newUrl,data);

  if (response.data.success) {
    signIn(response.data.token)
    setShowLogin(false)
  }
  else{
    alert(response.data.message)
  }
} catch (error) {
  // No reply at all means the server is off or the internet is down.
  alert(error.response?.data?.message || "Cannot reach the server. Please check your internet and try again.")
} finally {
  setSending(false)
}
 }



  return (
    <div className='login'>
      <form onSubmit={onLogin} action="post" className="login-container">
        <div className="login-title">
          <h2>{currState}</h2>
          <img onClick={() => setShowLogin(false)} src={assets.cross_icon} alt="" />
        </div>
        <div className="login-inputs">
          {currState === "Login" ? <></> : <input name='name' onChange={onChangeHandler} value={data.name}type='text' placeholder='Enter your good name' required />}

          <input name="email" onChange={onChangeHandler} value={data.email} type='email' placeholder='Enter your good email' required />
          <input name="password" onChange={onChangeHandler} value={data.password} type='password' placeholder='Enter your strong password' required />
        </div>
        <button type='submit' disabled={sending}>{sending ? "Please wait..." : currState === "Sign Up" ? "Create Account" : "Login"}</button>
        <div className="login-condition">
          <input type='checkbox' required />
          <p>Confirm you are Human</p>
        </div>
        {currState === "Login" ? <p>Create a account
          ?<span onClick={()=>setCurrState("Sign Up")}>Click here</span></p>
             : <p className='para'>Already have an account?<span onClick={()=>setCurrState("Login")}>Login</span></p>}


      </form>
    </div>
  )
}

export default Login
