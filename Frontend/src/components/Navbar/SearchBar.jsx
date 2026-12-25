import React, { useContext, useEffect, useRef, useState } from 'react'
import './SearchBar.css'
import { assets } from '../../assets/frontend_assets/assets'
import { StoreContext } from '../context/StoreContext'
import { searchDishes } from '../../utils/searchDishes'

const MAX_SUGGESTIONS = 5

// Search box with a list of matching dishes under it. `onSearch` is called when the results should be shown.
const SearchBar = ({onSearch}) => {
  const {food_list,url,searchQuery,setSearchQuery} = useContext(StoreContext)
  const [text,setText] = useState(searchQuery)
  const [open,setOpen] = useState(false)
  // Row chosen with the arrow keys; -1 means none. The row after the dishes is "See all".
  const [current,setCurrent] = useState(-1)
  const box = useRef(null)
  const input = useRef(null)

  // Follows changes made elsewhere, such as "Clear search" above the results.
  useEffect(()=>{ setText(searchQuery) },[searchQuery])

  useEffect(()=>{
    const closeOutside = (event)=>{ if (!box.current?.contains(event.target)) setOpen(false) }
    document.addEventListener("pointerdown",closeOutside)
    return ()=>document.removeEventListener("pointerdown",closeOutside)
  },[])

  const query = text.trim()
  const matches = query ? searchDishes(food_list,query) : []
  const suggestions = matches.slice(0,MAX_SUGGESTIONS)
  const rows = matches.length ? suggestions.length+1 : 0
  const showList = open && query!==""

  const search = (value)=>{
    setText(value)
    setSearchQuery(value)
    setOpen(false)
    setCurrent(-1)
    input.current?.blur()
    if (value) onSearch()
  }

  const clear = ()=>{
    setText("")
    setSearchQuery("")
    setCurrent(-1)
    input.current?.focus()
  }

  const onKeyDown = (event)=>{
    if (event.key==="Escape") {
      setOpen(false)
      setCurrent(-1)
    } else if ((event.key==="ArrowDown" || event.key==="ArrowUp") && rows>0) {
      event.preventDefault()
      setOpen(true)
      setCurrent((row)=>event.key==="ArrowDown" ? (row+1)%rows : (row<=0 ? rows : row)-1)
    }
  }

  const onSubmit = (event)=>{
    event.preventDefault()
    search(showList && suggestions[current] ? suggestions[current].name : query)
  }

  return (
    <form className='search-bar' role='search' ref={box} onSubmit={onSubmit}
      onBlur={(e)=>{ if (e.relatedTarget && !box.current.contains(e.relatedTarget)) setOpen(false) }}>
      <div className='search-field'>
        <button type='submit' className='search-submit' aria-label='Search'><img src={assets.search_icon} alt='' /></button>
        <input
          ref={input}
          type='text'
          enterKeyHint='search'
          value={text}
          onChange={(e)=>{ setText(e.target.value); setOpen(true); setCurrent(-1); if (!e.target.value) setSearchQuery("") }}
          onFocus={()=>setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder='Search for a dish'
          aria-label='Search for a dish'
          autoComplete='off'
          role='combobox'
          aria-expanded={showList}
          aria-controls='search-list'
          aria-autocomplete='list'
          aria-activedescendant={showList && current>=0 ? `search-row-${current}` : undefined}
        />
        {text && <button type='button' className='search-clear' onClick={clear} aria-label='Clear search'>&times;</button>}
      </div>

      {showList && (
        <div className='search-list' id='search-list' role='listbox' aria-label='Matching dishes'>
          {suggestions.map((dish,index)=>(
            <div key={dish._id} id={`search-row-${index}`} role='option' aria-selected={current===index}
              className={`search-row ${current===index ? "current" : ""}`} onClick={()=>search(dish.name)}>
              <img src={`${url}/images/${dish.image}`} alt='' />
              <span className='search-row-text'>
                <span className='search-row-name'>{dish.name}</span>
                <span className='search-row-category'>{dish.category}</span>
              </span>
              <span className='search-row-price'>Rs.{dish.price}</span>
            </div>
          ))}
          {matches.length>0 ? (
            <div id={`search-row-${suggestions.length}`} role='option' aria-selected={current===suggestions.length}
              className={`search-all ${current===suggestions.length ? "current" : ""}`} onClick={()=>search(query)}>
              {matches.length===1 ? "Show this dish on the menu" : `See all ${matches.length} dishes`}
            </div>
          ) : (
            <p className='search-none'>No dishes match &ldquo;{query}&rdquo;. Try another word.</p>
          )}
        </div>
      )}
    </form>
  )
}

export default SearchBar
