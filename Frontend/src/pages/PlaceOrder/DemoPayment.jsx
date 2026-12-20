import React, { useEffect, useState } from 'react'
import './DemoPayment.css'

// Fixed demo details shown on the simulated payment screen. Nothing here is a real card and nothing can be typed,
// so customers are never asked for real card details. Replace this screen with a real payment gateway before going live.
const DEMO_CARD = {number:"4242 4242 4242 4242",name:"Demo Customer",expiry:"12/34",cvv:"•••"}
const PROCESSING_MS = 1500

// Simulated online payment. "Pay" waits briefly like a real gateway, then places the order as paid.
// onPay must place the order and resolve to { ok, paymentId } or { ok:false, message }.
const DemoPayment = ({amount,onPay,onCancel,onDone}) => {
  const [stage,setStage] = useState("ready") // ready -> processing -> success | failed
  const [result,setResult] = useState(null)

  useEffect(()=>{
    const onKey =(event)=>{ if (event.key==="Escape" && stage==="ready") onCancel() }
    window.addEventListener("keydown",onKey)
    return ()=>window.removeEventListener("keydown",onKey)
  },[stage,onCancel])

  const pay = async()=>{
    setStage("processing")
    await new Promise((resolve)=>setTimeout(resolve,PROCESSING_MS))
    const outcome = await onPay()
    setResult(outcome)
    setStage(outcome.ok ? "success" : "failed")
  }

  return (
    <div className='demo-pay-backdrop'>
      <div className='demo-pay' role='dialog' aria-modal='true' aria-labelledby='demo-pay-title'>
        <p className='demo-pay-banner'>Demo payment · no real money is charged and no card details are sent</p>

        {stage==="ready" && (
          <>
            <h3 id='demo-pay-title'>Pay Rs.{amount}</h3>
            <div className='demo-card' aria-label='Demo card'>
              <span className='demo-card-chip' />
              <p className='demo-card-number'>{DEMO_CARD.number}</p>
              <div className='demo-card-row'>
                <span><small>Name</small>{DEMO_CARD.name}</span>
                <span><small>Expiry</small>{DEMO_CARD.expiry}</span>
                <span><small>CVV</small>{DEMO_CARD.cvv}</span>
              </div>
            </div>
            <p className='demo-pay-note'>These are fixed test details for the demo. You do not need to enter anything.</p>
            <button type='button' className='demo-pay-primary' onClick={pay}>Pay Rs.{amount}</button>
            <button type='button' className='demo-pay-link' onClick={onCancel}>Cancel</button>
          </>
        )}

        {stage==="processing" && (
          <div className='demo-pay-status' role='status'>
            <span className='demo-spinner' aria-hidden='true' />
            <h3 id='demo-pay-title'>Processing payment...</h3>
            <p>Please don&apos;t close this window.</p>
          </div>
        )}

        {stage==="success" && (
          <div className='demo-pay-status' role='status'>
            <span className='demo-tick' aria-hidden='true'>✓</span>
            <h3 id='demo-pay-title'>Payment successful</h3>
            <p>Rs.{amount} paid · Ref {result?.paymentId}</p>
            <p>Your order has been placed.</p>
            <button type='button' className='demo-pay-primary' onClick={onDone}>Track my order</button>
          </div>
        )}

        {stage==="failed" && (
          <div className='demo-pay-status' role='alert'>
            <span className='demo-cross' aria-hidden='true'>!</span>
            <h3 id='demo-pay-title'>Payment not completed</h3>
            <p>{result?.message || "Something went wrong. You have not been charged."}</p>
            <button type='button' className='demo-pay-primary' onClick={()=>setStage("ready")}>Try again</button>
            <button type='button' className='demo-pay-link' onClick={onCancel}>Close</button>
          </div>
        )}
      </div>
    </div>
  )
}

export default DemoPayment
