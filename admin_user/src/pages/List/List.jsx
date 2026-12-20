import React, { useEffect, useState } from 'react'
import './List.css'
import axios from 'axios'
const List = ({url,token,onLogout}) => {


    const[list,setList]=useState([])

    const fetchList =async ()=>{
        const response = await axios.get(`${url}/api/food/list`)
        if (response.data.success) {
            setList(response.data.data);
        }
        else{
            alert("Error");
        }
    }


    const removeFood= async(foodId)=>{
    try {  

     const response= await axios.post(`${url}/api/food/remove`,{id:foodId},{headers:{token}})
     await fetchList();
     if (response.data.success) {
       alert("SuccessFully Removed");
    }
    else{
        alert("Error in Removing");
    }
}catch(error){
    if (error.response?.status===401) {
        alert("Please login again");
        onLogout();
    } else {
        console.error(error)
        alert("Error in Removing");
    }
   
}

    }
    useEffect(()=>{
        fetchList();
    },[])

  return (
    <div className='list add flex-col'>
      <p>All Food List</p>
      <div className="list-table">
        <div className="list-table-format title">
        <b>Image</b>
        <b>Name</b>
        <b>Category</b>
        <b>Price</b>
        <b>Action</b>
        </div>
         {list.map((item,index)=>{
            return(
                <div key={index} className="list-table-format">
                    <img src={`${url}/images/`+item.image} alt="" />
                    <p>{item.name}</p>
                    <p>{item.category}</p>
                    <p>Rs.{item.price}</p>
                    <p onClick={()=>removeFood(item._id)}className='cursor'>X</p>

                </div>
            )

         })}
      </div>
    </div>
  )
}

export default List
