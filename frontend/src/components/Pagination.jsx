import React from 'react'

export default function Pagination({ totalItems, itemsPerPage = 10, currentPage, setCurrentPage }) {
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage))
  if (totalPages === 1) return null

  const goTo = (page) => {
    const p = Math.max(1, Math.min(totalPages, page))
    if (p !== currentPage) setCurrentPage(p)
  }

  const pages = []
  // Generate a short pagination window around current page
  const delta = 2
  const left = Math.max(1, currentPage - delta)
  const right = Math.min(totalPages, currentPage + delta)

  for (let i = left; i <= right; i++) pages.push(i)

  const showLeftEllipsis = left > 2
  const showRightEllipsis = right < totalPages - 1

  return (
    <div className="flex items-center justify-center gap-2 mt-4">
      <button
        onClick={() => goTo(currentPage - 1)}
        className="px-3 py-1 rounded-md bg-gray-100 hover:bg-gray-200"
        disabled={currentPage === 1}
      >Prev</button>

      <button onClick={() => goTo(1)} className={`px-3 py-1 rounded-md ${currentPage === 1 ? 'bg-[#315E8A] text-white' : 'bg-gray-100 hover:bg-gray-200'}`}>1</button>

      {showLeftEllipsis && <span className="px-2">...</span>}

      {pages.map(p => (
        (p !== 1 && p !== totalPages) && (
          <button
            key={p}
            onClick={() => goTo(p)}
            className={`px-3 py-1 rounded-md ${p === currentPage ? 'bg-[#315E8A] text-white' : 'bg-gray-100 hover:bg-gray-200'}`}
          >{p}</button>
        )
      ))}

      {showRightEllipsis && <span className="px-2">...</span>}

      {totalPages > 1 && (
        <button onClick={() => goTo(totalPages)} className={`px-3 py-1 rounded-md ${currentPage === totalPages ? 'bg-[#315E8A] text-white' : 'bg-gray-100 hover:bg-gray-200'}`}>{totalPages}</button>
      )}

      <button
        onClick={() => goTo(currentPage + 1)}
        className="px-3 py-1 rounded-md bg-gray-100 hover:bg-gray-200"
        disabled={currentPage === totalPages}
      >Next</button>
    </div>
  )
}
