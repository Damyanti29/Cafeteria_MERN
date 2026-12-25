import { useCallback } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'

// The open dish is kept in the address (?dish=...), so it can be shared and the Back button closes it.
export const useDishDetails = () => {
  const [params] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const dishId = params.get("dish")

  const openDish = (id) => navigate({pathname:location.pathname,search:`?dish=${encodeURIComponent(id)}`},{state:{openedHere:true}})

  const closeDish = useCallback(()=>{
    // Opened from the menu: go back to it. Opened from a shared link: there is nothing to go back to.
    if (location.state?.openedHere) navigate(-1)
    else navigate(location.pathname,{replace:true})
  },[location,navigate])

  return {dishId,openDish,closeDish}
}
