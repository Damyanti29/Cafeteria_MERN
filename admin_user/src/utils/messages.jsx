import React, { useEffect, useRef, useState } from 'react'
import { Slide, ToastContainer, toast } from 'react-toastify'
import './messages.css'

// Small pop-up messages in the corner. The same message is never shown twice at the same time.
export const notify = {
  success:(message)=>toast.success(message,{toastId:message}),
  error:(message)=>toast.error(message,{toastId:message}),
  // A new order: stays longer, and clicking it runs onClick.
  order:(message,id,onClick)=>toast.info(message,{toastId:id,autoClose:12000,onClick}),
}

let openQuestion = null

// Asks the user to confirm. Use as: if (!await ask("Delete this?",{confirm:"Delete",danger:true})) return
export const ask = (text,{title="Are you sure?",confirm="Yes",danger=false}={}) =>
  new Promise((resolve)=>openQuestion({text,title,confirm,danger,resolve}))

// Shows the messages and questions above. Placed once, in main.jsx.
export const Messages = () => {
  const [question,setQuestion] = useState(null)
  const dialog = useRef(null)

  useEffect(()=>{
    openQuestion = (next)=>setQuestion((current)=>{
      // A second question replaces the first, which then counts as "Cancel".
      current?.resolve(false)
      return next
    })
  },[])

  useEffect(()=>{
    if (question && !dialog.current.open) dialog.current.showModal()
  },[question])

  const answer = (yes)=>{
    question?.resolve(yes)
    setQuestion(null)
    dialog.current.close()
  }

  return (
    <>
      <ToastContainer position='top-right' autoClose={5000} transition={Slide} newestOnTop />
      {/* Escape and a click outside the box count as "Cancel". */}
      <dialog ref={dialog} className='ask' aria-labelledby='ask-title' aria-describedby='ask-text'
        onCancel={(e)=>{ e.preventDefault(); answer(false) }}
        onClick={(e)=>{ if (e.target===dialog.current) answer(false) }}>
        {question && (
          <div className='ask-box'>
            <h2 id='ask-title'>{question.title}</h2>
            <p id='ask-text'>{question.text}</p>
            <div className='ask-actions'>
              <button type='button' onClick={()=>answer(false)} autoFocus>Cancel</button>
              <button type='button' className={`ask-yes ${question.danger ? "danger" : ""}`} onClick={()=>answer(true)}>{question.confirm}</button>
            </div>
          </div>
        )}
      </dialog>
    </>
  )
}
