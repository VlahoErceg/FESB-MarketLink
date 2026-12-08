import { useMemo, useState } from 'react'
import type { Product } from '../types'

const pageSize = 6

export function useCatalogFilters(activeProducts: Product[]) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('Sve kategorije')
  const [condition, setCondition] = useState('Svi artikli')
  const [city, setCity] = useState('Svi gradovi')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [inStockOnly, setInStockOnly] = useState(false)
  const [sort, setSort] = useState('Preporučeno')
  const [currentPage, setCurrentPage] = useState(1)

  const filteredProducts = useMemo(() => {
    const matches = activeProducts.filter((product) =>
      (category === 'Sve kategorije' || product.category === category) &&
      (condition === 'Svi artikli' || product.condition === condition) &&
      (city === 'Svi gradovi' || product.city === city) &&
      (!minPrice || product.price >= Number(minPrice)) && (!maxPrice || product.price <= Number(maxPrice)) &&
      (!inStockOnly || product.stock > 0) &&
      `${product.name} ${product.category} ${product.seller} ${product.city}`.toLocaleLowerCase('hr').includes(query.toLocaleLowerCase('hr')),
    )
    return matches.sort((a, b) => {
      if (sort === 'Cijena: niža prvo') return a.price - b.price
      if (sort === 'Cijena: viša prvo') return b.price - a.price
      if (sort === 'Najbolje ocijenjeno') return b.rating - a.rating
      if (sort === 'Najnovije') return b.id - a.id
      return b.reviews - a.reviews
    })
  }, [activeProducts, category, city, condition, inStockOnly, maxPrice, minPrice, query, sort])
  const pageCount = Math.max(1, Math.ceil(filteredProducts.length / pageSize))
  const pageProducts = filteredProducts.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  function resetFilters() {
    setQuery(''); setCategory('Sve kategorije'); setCondition('Svi artikli'); setCity('Svi gradovi'); setMinPrice(''); setMaxPrice(''); setInStockOnly(false); setSort('Preporučeno'); setCurrentPage(1)
  }

  return {
    query, setQuery, category, setCategory, condition, setCondition, city, setCity,
    minPrice, setMinPrice, maxPrice, setMaxPrice, inStockOnly, setInStockOnly, sort, setSort,
    currentPage, setCurrentPage, filteredProducts, pageSize, pageCount, pageProducts, resetFilters,
  }
}

export type CatalogFilters = ReturnType<typeof useCatalogFilters>
