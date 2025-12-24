import React, { useEffect } from 'react'

export default function Toast({ toasts, removeToast }) {
  useEffect(() => {
    if (!toasts || toasts.length === 0) return
    const timers = toasts.map(t => setTimeout(() => removeToast(t.id), t.duration || 4000))
    return () => timers.forEach(clearTimeout)
  }, [toasts])

  if (!toasts || toasts.length === 0) return null

  return (
    <div className="fixed right-4 bottom-6 z-50 space-y-2">
      {toasts.map(t => (
        <div key={t.id} className={`min-w-[220px] max-w-sm rounded-lg p-3 shadow-lg text-white ${t.type === 'error' ? 'bg-red-600' : 'bg-green-600'}`}>
          <div className="flex justify-between items-start gap-2">
            <div className="text-sm">{t.message}</div>
            <button onClick={() => removeToast(t.id)} className="ml-2 font-bold">×</button>
          </div>
        </div>
      ))}
    </div>
  )
}
