import { createContext, useEffect, useRef, useState } from "react";
import axios from 'axios';

export const StoreContext = createContext(null);

const StoreContextProvider = (props) => {
  const [cartItem, setCartItem] = useState({});
  // Local backend while developing; the hosted one in production builds.
  const url = import.meta.env.DEV ? "http://localhost:4000" : "https://cafeteria-mern-backend.onrender.com";
  // Read straight away, so pages that need a login know about it on their first render.
  const [token, setToken] = useState(() => localStorage.getItem("token") || "");
  const [food_list, setFoodList] = useState([]);
  const [menuLoading, setMenuLoading] = useState(true);
  const [menuError, setMenuError] = useState(false);
  // Text typed in the navbar search; the home page shows only matching dishes.
  const [searchQuery, setSearchQuery] = useState("");

  // True once the menu and the saved cart have loaded, so pages can tell "still loading" from "empty".
  const [cartReady, setCartReady] = useState(false);

  // Cart changes are sent one after another: the backend adds or removes one at a time,
  // and requests sent together (fast clicks) could overwrite each other.
  const cartQueue = useRef(Promise.resolve());
  const syncCart = (action, itemId, times = 1) => {
    if (!token) return;
    cartQueue.current = cartQueue.current.then(async () => {
      for (let i = 0; i < times; i++) {
        await axios.post(`${url}/api/cart/${action}`, { itemId }, { headers: { token } });
      }
    }).catch((err) => console.error("Failed to sync cart with backend:", err));
  };

  const addToCart = (itemId, times = 1) => {
    if (!itemId) return;

    // Ensure cartItem is valid before updating
    if (!cartItem || typeof cartItem !== 'object') {
      console.warn("Cart not initialized correctly.");
      return;
    }

    setCartItem((prev) => ({
      ...prev,
      [itemId]: (prev[itemId] || 0) + times
    }));

    syncCart("add", itemId, times);
  };

  const removeFromCart = (itemId) => {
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

    syncCart("remove", itemId);
  };

  // Takes a dish out of the cart completely, whatever its quantity.
  const removeAllFromCart = (itemId) => {
    const quantity = cartItem?.[itemId] || 0;
    if (!quantity) return;
    setCartItem((prev) => ({ ...prev, [itemId]: 0 }));
    syncCart("remove", itemId, quantity);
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
    setMenuLoading(true);
    setMenuError(false);
    try {
      const response = await axios.get(url + "/api/food/list");
      if (!response.data.success) throw new Error(response.data.message);
      setFoodList(response.data.data || []);
    } catch (err) {
      console.error("Failed to fetch food list:", err);
      setMenuError(true);
    } finally {
      setMenuLoading(false);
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

  // After a login or sign up: saves what was added as a guest to the account,
  // then shows the account's whole basket.
  const signIn = (newToken) => {
    const guestItems = Object.entries(cartItem).filter(([, quantity]) => quantity > 0);
    localStorage.setItem("token", newToken);
    setToken(newToken);
    cartQueue.current = cartQueue.current.then(async () => {
      for (const [itemId, quantity] of guestItems) {
        for (let i = 0; i < quantity; i++) {
          await axios.post(url + "/api/cart/add", { itemId }, { headers: { token: newToken } });
        }
      }
      await loadCartData(newToken);
    }).catch((err) => console.error("Failed to save the basket:", err));
  };

  // Logging out also empties the basket on screen; the account keeps its saved one.
  const changeToken = (newToken) => {
    setToken(newToken);
    if (!newToken) setCartItem({});
  };

  useEffect(() => {
    async function loadData() {
      await fetchFoodList();
      const savedToken = localStorage.getItem("token");
      if (savedToken) {
        await loadCartData(savedToken);
      }
      setCartReady(true);
    }
    loadData();
  }, []);

  const contextValue = {
    food_list,
    menuLoading,
    menuError,
    reloadMenu: fetchFoodList,
    searchQuery,
    setSearchQuery,
    cartItem,
    setCartItem,
    addToCart,
    removeFromCart,
    removeAllFromCart,
    cartReady,
    getTotalCartAmount,
    url,
    token,
    signIn,
    setToken: changeToken
  };

  return (
    <StoreContext.Provider value={contextValue}>
      {props.children}
    </StoreContext.Provider>
  );
};

export default StoreContextProvider;

