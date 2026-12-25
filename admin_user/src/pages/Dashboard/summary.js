const DAY_COUNT = 7
const BEST_SELLER_DAYS = 30

const startOfDay = (date,daysAgo=0) => new Date(date.getFullYear(),date.getMonth(),date.getDate()-daysAgo)
const total = (orders) => orders.reduce((sum,order)=>sum+(Number(order.amount) || 0),0)
const between = (orders,from,to) => orders.filter((order)=>{ const at = new Date(order.date); return at>=from && at<to })

// Works out the dashboard numbers from the order list. Days follow the clock of the admin's computer.
export const summarise = (orders,now=new Date()) => {
  const days = Array.from({length:DAY_COUNT},(_,index)=>{
    const daysAgo = DAY_COUNT-1-index
    const list = between(orders,startOfDay(now,daysAgo),startOfDay(now,daysAgo-1))
    return {date:startOfDay(now,daysAgo),orders:list.length,sales:total(list)}
  })

  const dishes = new Map()
  for (const order of between(orders,startOfDay(now,BEST_SELLER_DAYS-1),startOfDay(now,-1))) {
    for (const item of order.items ?? []) {
      const key = item._id ?? item.name
      const dish = dishes.get(key) ?? {key,name:item.name,sold:0}
      dish.sold += Number(item.quantity) || 0
      dishes.set(key,dish)
    }
  }

  return {
    days,
    today:days[DAY_COUNT-1],
    yesterday:days[DAY_COUNT-2],
    weekSales:days.reduce((sum,day)=>sum+day.sales,0),
    // Oldest first: these customers have waited longest.
    waiting:orders.filter((order)=>order.status==="Placed").sort((a,b)=>new Date(a.date)-new Date(b.date)),
    accepted:orders.filter((order)=>order.status==="Accepted").length,
    onTheWay:orders.filter((order)=>order.status==="Dispatched").length,
    bestSellers:[...dishes.values()].sort((a,b)=>b.sold-a.sold || a.name.localeCompare(b.name)).slice(0,5),
  }
}
