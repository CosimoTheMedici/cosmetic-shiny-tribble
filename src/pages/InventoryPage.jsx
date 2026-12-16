// ============================================================
// INVENTORY PAGE — View & manage all products
// ============================================================
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Plus, Filter, Package, Edit, RefreshCw, AlertTriangle } from 'lucide-react'
import api from '../lib/api'
import { formatKES } from '../lib/utils'
import { Input, Select, Badge, Card } from '../components/ui/index'
import { Button } from '../components/ui/button'
import useAuthStore from '../store/authStore'
import ProductFormModal from '../components/inventory/ProductFormModal'
import Pagination from '../components/ui/pagination'
import useDebounce from '../hooks/useDebounce'

const NO_FILTERS = { category: '', brand: '', status: '', sort: 'name_asc' }

export default function InventoryPage() {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [brands, setBrands] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState(NO_FILTERS)
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(1)
  const [summary, setSummary] = useState({ retail_value: 0, low_stock_count: 0 })
  const [reloadKey, setReloadKey] = useState(0)
  const [showForm, setShowForm] = useState(false)
  const [editProduct, setEditProduct] = useState(null)
  const { user } = useAuthStore()
  const navigate = useNavigate()
  const isAdmin = user?.role === 'admin'
  const debouncedSearch = useDebounce(search.trim(), 300)

  useEffect(() => { setPage(1) }, [debouncedSearch])

  function setFilter(key, value) {
    setFilters(f => ({ ...f, [key]: value }))
    setPage(1)
  }

  function clearFilters() {
    setSearch('')
    setFilters(NO_FILTERS)
    setPage(1)
  }

  useEffect(() => {
    api.get('/categories').then(r => setCategories(r.data.categories)).catch(() => {})
    api.get('/products/brands').then(r => setBrands(r.data.brands)).catch(() => {})
  }, [reloadKey])

  useEffect(() => {
    // Cancel the previous request so a slow, older response can't overwrite a newer one
    const controller = new AbortController()
    setLoading(true)
    setError('')
    api.get('/products', {
      params: { search: debouncedSearch, ...filters, page, limit },
      signal: controller.signal,
    }).then(({ data }) => {
      const lastPage = Math.max(1, data.pagination.pages)
      if (page > lastPage) return setPage(lastPage)
      setProducts(data.products)
      setTotal(data.pagination.total)
      setPages(lastPage)
      if (data.summary) setSummary(data.summary)
      setLoading(false)
    }).catch(() => {
      if (controller.signal.aborted) return
      setError('Could not load products. Check your connection and try again.')
      setLoading(false)
    })
    return () => controller.abort()
  }, [debouncedSearch, filters, page, limit, reloadKey])

  function openEdit(product) {
    setEditProduct(product)
    setShowForm(true)
  }

  function closeForm() {
    setShowForm(false)
    setEditProduct(null)
    setReloadKey(k => k + 1)
  }

  const hasFilters = search || Object.keys(NO_FILTERS).some(k => filters[k] !== NO_FILTERS[k])

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold">Inventory</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {total} products · Retail value: {formatKES(summary.retail_value)}
          </p>
        </div>
        {isAdmin && (
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => navigate('/inventory/low-stock')} className="gap-2">
              <AlertTriangle size={15} /> Low Stock ({summary.low_stock_count})
            </Button>
            <Button onClick={() => setShowForm(true)} className="gap-2">
              <Plus size={15} /> Add Product
            </Button>
          </div>
        )}
      </div>

      {/* Search + Filters */}
      <div className="space-y-3">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search name, brand, SKU, barcode… (e.g. mentor grade 4)"
            className="pl-9"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Select aria-label="Category" value={filters.category} onChange={e => setFilter('category', e.target.value)}>
            <option value="">All categories</option>
            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
          <Select aria-label="Brand" value={filters.brand} onChange={e => setFilter('brand', e.target.value)}>
            <option value="">All brands</option>
            {brands.map(b => <option key={b} value={b}>{b}</option>)}
          </Select>
          <Select aria-label="Stock status" value={filters.status} onChange={e => setFilter('status', e.target.value)}>
            <option value="">All stock levels</option>
            <option value="in_stock">In stock</option>
            <option value="low_stock">Low stock</option>
            <option value="out_of_stock">Out of stock</option>
          </Select>
          <Select aria-label="Sort by" value={filters.sort} onChange={e => setFilter('sort', e.target.value)}>
            <option value="name_asc">Name A–Z</option>
            <option value="name_desc">Name Z–A</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
            <option value="stock_asc">Stock: low to high</option>
            <option value="stock_desc">Stock: high to low</option>
            <option value="newest">Newest first</option>
          </Select>
        </div>
        {hasFilters && (
          <button onClick={clearFilters} className="text-xs text-primary hover:underline">Clear filters</button>
        )}
        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>

      {/* Product table */}
      <Card>
        <div className={`overflow-x-auto transition-opacity ${loading && products.length ? 'opacity-60' : ''}`}>
          <table className="w-full data-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Stock</th>
                {isAdmin && <th>Buy Price</th>}
                <th>Sell Price</th>
                {isAdmin && <th>Margin</th>}
                <th>Status</th>
                {isAdmin && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {loading && products.length === 0 ? (
                <tr><td colSpan="8" className="text-center py-8 text-muted-foreground">Loading...</td></tr>
              ) : products.length === 0 ? (
                <tr><td colSpan="8" className="text-center py-8 text-muted-foreground">
                  <Package size={32} className="mx-auto mb-2 opacity-30" />
                  No products found
                </td></tr>
              ) : products.map(p => (
                <tr key={p.id} className="cursor-pointer" onClick={() => navigate(`/products/${p.id}`)}>
                  <td>
                    <div>
                      <p className="font-medium text-sm">{p.name}</p>
                      {p.brand && <p className="text-xs text-muted-foreground">{p.brand}</p>}
                      {p.sku && <p className="text-xs font-mono text-muted-foreground">{p.sku}</p>}
                    </div>
                  </td>
                  <td className="text-sm text-muted-foreground">{p.category_name || '—'}</td>
                  <td>
                    <span className={`font-semibold text-sm ${p.quantity_in_stock === 0 ? 'text-red-500' : p.is_low_stock ? 'text-amber-600' : 'text-foreground'}`}>
                      {p.quantity_in_stock} {p.unit}
                    </span>
                  </td>
                  {isAdmin && <td className="text-sm">{formatKES(p.buying_price)}</td>}
                  <td className="font-semibold text-primary">{formatKES(p.selling_price)}</td>
                  {isAdmin && <td className="text-sm text-emerald-600">{p.margin_percent}%</td>}
                  <td>
                    {p.quantity_in_stock === 0
                      ? <Badge variant="destructive">Out of Stock</Badge>
                      : p.is_low_stock
                      ? <Badge variant="warning">Low Stock</Badge>
                      : <Badge variant="success">In Stock</Badge>
                    }
                  </td>
                  {isAdmin && (
                    <td onClick={e => e.stopPropagation()}>
                      <div className="flex gap-1">
                        <button onClick={() => openEdit(p)}
                          className="p-1.5 text-muted-foreground hover:text-primary rounded-md hover:bg-primary/10">
                          <Edit size={14} />
                        </button>
                        <button onClick={() => navigate(`/products/${p.id}/replenish`)}
                          className="p-1.5 text-muted-foreground hover:text-primary rounded-md hover:bg-primary/10">
                          <RefreshCw size={14} />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination page={page} pages={pages} total={total} limit={limit}
          onPageChange={setPage} onLimitChange={n => { setLimit(n); setPage(1) }} />
      </Card>

      {showForm && (
        <ProductFormModal
          product={editProduct}
          categories={categories}
          onClose={closeForm}
        />
      )}
    </div>
  )
}
