import React from 'react'
import { Menu } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function Topbar({ collapsed = false, toggleCollapse = () => {} }) {
  const { user } = useAuth()
  const name = (user && (user.username || user.fullName || user.nama || user.name || user.email)) || null
  const role = (user && user.role) || null
  const niceRole = role ? (role.charAt(0).toUpperCase() + role.slice(1)) : ''
  const greeting = name ? (role ? `Welcome, ${name} (${niceRole})` : `Welcome, ${name}`) : 'Welcome'

  return (
    <header className="h-14 bg-[#1E293B] text-white flex items-center justify-between px-6 shadow-md sticky top-0 z-50">
      <div className="flex items-center gap-4">
        <button onClick={toggleCollapse} aria-label="Toggle menu" className="md:hidden text-white p-2 rounded hover:bg-white/10">
          <Menu />
        </button>
        <button onClick={toggleCollapse} aria-label="Toggle menu" className="hidden md:inline-flex items-center gap-2 text-white p-2 rounded hover:bg-white/10">
          <Menu />
        </button>
      </div>

      <div className="flex items-center gap-4">
        <div className="text-sm text-white font-semibold">{greeting}</div>
      </div>
    </header>
  )
}
