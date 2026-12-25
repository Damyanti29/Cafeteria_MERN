import React, { useEffect, useMemo, useState } from 'react'
import './List.css'
import axios from 'axios'
import { notify, ask } from '../../utils/messages'
import EditFood from './EditFood'
const List = ({url,token,onLogout}) => {


    const[list,setList]=useState([])
    const [search,setSearch]=useState("")
    const [category,setCategory]=useState("All")
    const [minPrice,setMinPrice]=useState("")
    const [maxPrice,setMaxPrice]=useState("")
    const [sort,setSort]=useState("default")

    const categories = useMemo(()=>[...new Set(list.map((item)=>item.category))].sort(),[list])

    const shown = useMemo(()=>{
        const query = search.trim().toLowerCase()
        const items = list.filter((item)=>
            (!query || [item.name,item.description].some((text)=>String(text ?? "").toLowerCase().includes(query))) &&
            (category==="All" || item.category===category) &&
            (minPrice==="" || item.price>=Number(minPrice)) &&
            (maxPrice==="" || item.price<=Number(maxPrice))
        )
        const sorters = {
            "price-asc":(a,b)=>a.price-b.price,
            "price-desc":(a,b)=>b.price-a.price,
            "name":(a,b)=>a.name.localeCompare(b.name),
        }
        return sorters[sort] ? [...items].sort(sorters[sort]) : items
    },[list,search,category,minPrice,maxPrice,sort])

    const clearFilters =()=>{
        setSearch(""); setCategory("All"); setMinPrice(""); setMaxPrice(""); setSort("default")
    }

    const fetchList =async ()=>{
        const response = await axios.get(`${url}/api/food/list`)
        if (response.data.success) {
            setList(response.data.data);
        }
        else{
            notify.error("Could not load the food list");
        }
    }


    const [editing,setEditing]=useState(null)

    const removeFood= async(foodId)=>{
    const food = list.find((item)=>item._id===foodId)
    // Deleted food goes to "Recently Deleted", where it can be restored.
    if (!await ask(`Delete "${food?.name ?? "this food"}"? It will move to Recently Deleted, where you can restore it.`,{title:"Delete this dish?",confirm:"Delete",danger:true})) return
    try {

     const response= await axios.post(`${url}/api/food/remove`,{id:foodId},{headers:{token}})
     await fetchList();
     if (response.data.success) {
       notify.success("Moved to Recently Deleted");
    }
    else{
        notify.error("Could not delete the food");
    }
}catch(error){
    if (error.response?.status===401) {
        notify.error("Please login again");
        onLogout();
    } else {
        console.error(error)
        notify.error("Could not delete the food");
    }
   
}

    }
    useEffect(()=>{
        fetchList();
    },[])

  return (
    <div className='list add flex-col'>
      <h1 className='page-title'>Food list</h1>
      <div className="filters">
        <input type="search" value={search} onChange={(e)=>setSearch(e.target.value)} placeholder="Search name or description" aria-label="Search food" />
        <select value={category} onChange={(e)=>setCategory(e.target.value)} aria-label="Category">
          <option value="All">All categories</option>
          {categories.map((name)=><option key={name} value={name}>{name}</option>)}
        </select>
        <input type="number" min="0" value={minPrice} onChange={(e)=>setMinPrice(e.target.value)} placeholder="Min Rs." aria-label="Minimum price" />
        <input type="number" min="0" value={maxPrice} onChange={(e)=>setMaxPrice(e.target.value)} placeholder="Max Rs." aria-label="Maximum price" />
        <select value={sort} onChange={(e)=>setSort(e.target.value)} aria-label="Sort by">
          <option value="default">Sort: menu order</option>
          <option value="name">Name A-Z</option>
          <option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
        </select>
        <button type="button" onClick={clearFilters}>Clear</button>
      </div>
      <p className="filters-count">Showing {shown.length} of {list.length}</p>
      <div className="list-table">
        <div className="list-table-format title">
        <b>Image</b>
        <b>Name</b>
        <b>Category</b>
        <b>Price</b>
        <b>Action</b>
        </div>
         {shown.length===0 && <p className="filters-empty">No food matches these filters.</p>}
         {shown.map((item)=>{
            return(
                <div key={item._id} className="list-table-format">
                    <img src={`${url}/images/`+item.image} alt="" />
                    <p>{item.name}</p>
                    <p>{item.category}</p>
                    <p>Rs.{item.price}</p>
                    <div className='list-actions'>
                        <button type='button' className='edit-btn' onClick={()=>setEditing(item)} aria-label={`Edit ${item.name}`}>Edit</button>
                        <button type='button' className='purge-btn' onClick={()=>removeFood(item._id)} aria-label={`Delete ${item.name}`}>Delete</button>
                    </div>

                </div>
            )

         })}
      </div>
      {editing && (
        <EditFood
          url={url}
          token={token}
          food={editing}
          onClose={()=>setEditing(null)}
          onSaved={async()=>{ setEditing(null); await fetchList(); notify.success("Food updated") }}
          onLogout={onLogout}
        />
      )}
    </div>
  )
}

export default List
