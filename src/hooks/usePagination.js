import { useState } from 'react'

// Client-side pagination for lists that are already fully loaded.
// Goes back to page 1 whenever `resetKey` changes (e.g. a new search).
export default function usePagination(items, resetKey = '', initialSize = 20) {
  const [state, setState] = useState({ page: 1, key: resetKey })
  const [limit, setLimit] = useState(initialSize)

  const pages = Math.max(1, Math.ceil(items.length / limit))
  const page = Math.min(state.key === resetKey ? state.page : 1, pages)
  const start = (page - 1) * limit

  return {
    pageItems: items.slice(start, start + limit),
    start,
    props: {
      page, pages, limit, total: items.length,
      onPageChange: p => setState({ page: p, key: resetKey }),
      onLimitChange: n => { setLimit(n); setState({ page: 1, key: resetKey }) },
    },
  }
}
