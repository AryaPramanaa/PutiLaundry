import React from 'react'
import { useAuth } from '../context/AuthContext'
import { Navigate } from 'react-router-dom'

export default function ProtectedRoute({ children, roles = [] }) {
  const { user } = useAuth()
  
  // Allow access to certain callback routes even when not authenticated
  try {
    if (!user && typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search)
      const isMidtransCallback = params.has('order_id') || params.has('transaction_status') || params.has('status_code')
      const path = window.location.pathname || ''
      if (isMidtransCallback && path.startsWith('/pelanggan/order')) {
        return children
      }
    }
  } catch (e) {
    // ignore
  }

  if (!user) return <Navigate to="/login" replace />

  if (roles.length > 0) {
    const role = (user.role || '').toLowerCase()
    if (!roles.map(r => r.toLowerCase()).includes(role)) {
      return <Navigate to="/login" replace />
    }
  }

  return children
}
