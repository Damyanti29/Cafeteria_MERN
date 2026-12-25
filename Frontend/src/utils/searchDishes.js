const has = (text,query) => String(text ?? "").toLowerCase().includes(query)

// Dishes matching the search text: names first, then categories.
// Descriptions are used only when nothing else matches, because many dishes share the same description.
export const searchDishes = (list,text) => {
  const query = text.trim().toLowerCase()
  if (!query) return list
  const byName = list.filter((dish) => has(dish.name,query))
  const byCategory = list.filter((dish) => !byName.includes(dish) && has(dish.category,query))
  const found = [...byName,...byCategory]
  return found.length ? found : list.filter((dish) => has(dish.description,query))
}
