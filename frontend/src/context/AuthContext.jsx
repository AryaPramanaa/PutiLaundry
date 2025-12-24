import React, { createContext, useContext, useEffect, useState } from 'react'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)

  useEffect(() => {
    try {
      const raw = localStorage.getItem('authUser')
      if (raw) setUser(JSON.parse(raw))
    } catch (e) {}
  }, [])

  const login = (userObj) => {
    setUser(userObj)
    try { localStorage.setItem('authUser', JSON.stringify(userObj)) } catch (e) {}
  }

  const logout = () => {
    setUser(null)
    try { localStorage.removeItem('authUser'); localStorage.removeItem('token') } catch (e) {}
    window.location.href = '/login'
  }

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}

export default AuthContext
