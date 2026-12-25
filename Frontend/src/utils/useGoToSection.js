import { useLocation, useNavigate } from 'react-router-dom'

// Returns a function that scrolls to a part of the home page ("top" or an element id),
// opening the home page first when needed. The footer is on every page, so it needs no page change.
export const useGoToSection = () => {
  const navigate = useNavigate()
  const {pathname} = useLocation()

  return (target) => {
    if (pathname!=="/" && target!=="footer") navigate("/")
    // Waits a moment so the page (or new search results) is drawn before scrolling.
    setTimeout(()=>{
      if (target==="top") window.scrollTo({top:0,behavior:"smooth"})
      else document.getElementById(target)?.scrollIntoView({behavior:"smooth"})
    },100)
  }
}
