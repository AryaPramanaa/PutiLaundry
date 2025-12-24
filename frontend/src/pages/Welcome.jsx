import React from 'react'
import { useAuth } from '../context/AuthContext'

export default function Welcome() {
  const { user } = useAuth()

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="bg-white p-8 rounded-lg shadow">Silahkan login terlebih dahulu</div>
      </div>
    )
  }

  const role = (user.role || '')
  const niceRole = role ? (role.charAt(0).toUpperCase() + role.slice(1)) : ''
  const name = user.username || user.name || user.fullName || user.email || ''

  return (
    <div className="min-h-screen bg-gray-50 font-poppins flex items-center justify-center">
      <div className="bg-white p-8 rounded-xl shadow-lg max-w-lg w-full text-center">
        <h1 className="text-3xl font-bold text-[#2d7fa6]">{`Welcome, ${name}${niceRole ? ` (${niceRole})` : ''}`}</h1>
      </div>
    </div>
  )
}
