import React from 'react'
import './payment.css'

// How an order is paid, as a small coloured label.
// Online orders are already paid; cash orders show whether the cash has been collected yet.
export const PaymentBadge = ({order}) => {
  if (order.paymentMethod==="online") return <span className='payment-badge paid'>Paid online</span>
  if (order.payment) return <span className='payment-badge paid'>Cash received</span>
  return <span className='payment-badge cash'>Cash on delivery · collect Rs.{order.amount}</span>
}

export default PaymentBadge
