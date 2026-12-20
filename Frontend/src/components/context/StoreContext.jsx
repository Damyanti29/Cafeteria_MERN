
// import { createContext, useEffect, useState } from "react";
// import axios from 'axios'

// export const StoreContext =createContext(null)


// const StoreContextProvider =(props)=>{

// const [cartItem,setCartItem]=useState({});
// const url="https://cafeteria-mern-backend.onrender.com";
// const [token,setToken] = useState("");
// const [food_list,setFoodList]=useState([])

// const addToCart = async (itemId)=>{
//     if(!cartItem[itemId]){
//         setCartItem((prev)=>({...prev,[itemId]:1}))
//     }else{
//         setCartItem((prev)=>({...prev,[itemId]:prev[itemId]+1}))
//     }

//     if (token) {
//         await axios.post(url+"/api/cart/add",{itemId},{headers:{token}})
//     }
// }

// const removeFromCart = async(itemId)=>{
//     if(!cartItem[itemId]){
//         alert("Cart is Empty !!\nDon't go hungry");
//     }else{
//         setCartItem((prev)=>({...prev,[itemId]:prev[itemId]-1}));
//         if (token) {
//             await axios.post(url+"/api/cart/remove",{},{headers:{token}})
//         }
//     }

// }
// const getTotalCartAmount=()=>{
//     let totalAmount=0;
//     for(const item in cartItem){
//         if(cartItem[item] >0){
//         let itemInfo=food_list.find((product)=>product._id ===item);
//         totalAmount += itemInfo.price * cartItem[item];
//     }

// }
// return totalAmount;
// }

// const fetchFoodList =async()=>{
//     const response =await axios.get(url+"/api/food/list");
//     setFoodList(response.data.data)
// }

// const loadCartData = async (token) => {
//     const response = await axios.post(url+"/api/cart/get",{},{headers:token});
//     setCartItem(response.data.cartData);
// }

// useEffect(()=>{
   
//     async function loadData() {
//         await fetchFoodList();
//         if(localStorage.getItem("token")){
//             setToken(localStorage.getItem("token"));
//             await loadCartData(localStorage.getItem("token"));
//         }
        
//     }
//     loadData();
// },[])
//     const contextValue = {
//          food_list,
//          cartItem,
//          setCartItem,
//          addToCart,
//          removeFromCart,
//          getTotalCartAmount,
//          url,
//          token,
//          setToken
//     }
//     return (
//         <StoreContext.Provider value={contextValue}>
//             {props.children}
//         </StoreContext.Provider>
//     )
// }
// export default StoreContextProvider;
import { createContext, useEffect, useState } from "react";
import axios from 'axios';

export const StoreContext = createContext(null);

const StoreContextProvider = (props) => {
  const [cartItem, setCartItem] = useState({});
  // Local backend while developing; the hosted one in production builds.
  const url = import.meta.env.DEV ? "http://localhost:4000" : "https://cafeteria-mern-backend.onrender.com";
  // Read straight away, so pages that need a login know about it on their first render.
  const [token, setToken] = useState(() => localStorage.getItem("token") || "");
  const [food_list, setFoodList] = useState([]);
  // Text typed in the navbar search; the home page shows only matching dishes.
  const [searchQuery, setSearchQuery] = useState("");

  const addToCart = async (itemId) => {
    if (!itemId) return;

    // Ensure cartItem is valid before updating
    if (!cartItem || typeof cartItem !== 'object') {
      console.warn("Cart not initialized correctly.");
      return;
    }

    setCartItem((prev) => ({
      ...prev,
      [itemId]: (prev[itemId] || 0) + 1
    }));

    if (token) {
      try {
        await axios.post(url + "/api/cart/add", { itemId }, {
          headers: { token }
        });
      } catch (err) {
        console.error("Failed to sync cart with backend:", err);
      }
    }
  };

  const removeFromCart = async (itemId) => {
    if (!itemId) return;
    if (!cartItem || typeof cartItem !== 'object') return;

    if (!cartItem[itemId]) {
      alert("Cart is Empty !!\nDon't go hungry");
      return;
    }

    setCartItem((prev) => ({
      ...prev,
      [itemId]: Math.max(prev[itemId] - 1, 0)
    }));

    if (token) {
      try {
        await axios.post(url + "/api/cart/remove", { itemId }, {
          headers: { token }
        });
      } catch (err) {
        console.error("Failed to sync cart removal:", err);
      }
    }
  };

  const getTotalCartAmount = () => {
    let totalAmount = 0;
    for (const item in cartItem) {
      if (cartItem[item] > 0) {
        const itemInfo = food_list.find((product) => product._id === item);
        if (itemInfo) {
          totalAmount += itemInfo.price * cartItem[item];
        }
      }
    }
    return totalAmount;
  };

  const fetchFoodList = async () => {
    try {
      const response = await axios.get(url + "/api/food/list");
      setFoodList(response.data.data || []);
    } catch (err) {
      console.error("Failed to fetch food list:", err);
    }
  };

  const loadCartData = async (token) => {
    try {
      const response = await axios.post(url + "/api/cart/get", {}, {
        headers: { token }
      });
      setCartItem(response.data.cartData || {}); // fallback to empty object
    } catch (err) {
      console.error("Failed to load cart data:", err);
      setCartItem({}); // fallback to avoid breaking cart
      // The saved login is no longer valid (for example the account does not exist), so sign out.
      if (err.response?.status === 401) {
        localStorage.removeItem("token");
        setToken("");
      }
    }
  };

  useEffect(() => {
    async function loadData() {
      await fetchFoodList();
      const savedToken = localStorage.getItem("token");
      if (savedToken) {
        await loadCartData(savedToken);
      }
    }
    loadData();
  }, []);

  const contextValue = {
    food_list,
    searchQuery,
    setSearchQuery,
    cartItem,
    setCartItem,
    addToCart,
    removeFromCart,
    getTotalCartAmount,
    url,
    token,
    setToken
  };

  return (
    <StoreContext.Provider value={contextValue}>
      {props.children}
    </StoreContext.Provider>
  );
};

export default StoreContextProvider;

