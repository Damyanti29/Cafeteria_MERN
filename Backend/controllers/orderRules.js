// Rules shared by the admin, customer and delivery partner order APIs.

// Order stages, in order. An order moves on one stage at a time.
export const STAGES = ["Placed","Accepted","Dispatched","Delivered"];
// Orders from before the stages existed ("Food Processing") count as "Placed".
export const stageOf = (status)=>(STAGES.includes(status) ? status : "Placed");

export const PAYMENT_METHODS = ["cod","online"];
// Orders from before payment options existed were all paid on delivery.
export const paymentMethodOf = (order)=>(order.paymentMethod==="online" ? "online" : "cod");
// A cash order cannot be marked delivered until the cash has been recorded.
export const cashPending = (order)=>paymentMethodOf(order)==="cod" && !order.payment;
export const CASH_FIRST_MESSAGE = "Collect the cash and mark it received before marking this order delivered";

// The order fields the websites see. `people` maps user and partner ids to their public details.
export const orderView = (order,{customers,riders}={})=>({
    _id:String(order._id),
    userId:order.userId,
    items:order.items,
    amount:order.amount,
    address:order.address,
    status:stageOf(order.status),
    date:order.date,
    payment:Boolean(order.payment),
    paymentMethod:paymentMethodOf(order),
    paymentId:order.paymentId ?? null,
    cashCollectedAt:order.cashCollectedAt ?? null,
    acceptedAt:order.acceptedAt ?? null,
    dispatchedAt:order.dispatchedAt ?? null,
    etaAt:order.etaAt ?? null,
    deliveredAt:order.deliveredAt ?? null,
    feedback:order.feedback ?? null,
    riderId:order.riderId ?? null,
    // A deleted partner's name is kept on their past orders (riderName), without a phone number.
    rider:(order.riderId && riders?.get(String(order.riderId))) || (order.riderName ? {name:order.riderName,phone:null,removed:true} : null),
    ...(customers ? {customer:customers.get(String(order.userId)) ?? null} : {}),
});

// Public details of delivery partners, by id (never the password).
export const riderMap = (riders)=>new Map(riders.map((rider)=>[String(rider._id),{name:rider.name,phone:rider.phone}]));
