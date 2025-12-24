import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const [formData, setFormData] = useState({
    username: '',
    password: ''
  })

  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }))
    }
  }

  const validateForm = () => {
    const newErrors = {}

    if (!formData.username.trim()) {
      newErrors.username = 'Username harus diisi'
    }

    if (!formData.password) {
      newErrors.password = 'Password harus diisi'
    }

    return newErrors
  }

  const auth = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    const newErrors = validateForm()
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    setLoading(true)
    try {
      const response = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: formData.username, password: formData.password })
      })
      const data = await response.json()

      if (!response.ok) {
        // Selalu tampilkan pesan yang sama untuk keamanan
        // Tidak membedakan apakah username atau password yang salah
        if (response.status === 400 || response.status === 401 || response.status === 403) {
          setErrors({ submit: 'Username atau password salah' })
        } else {
          setErrors({ submit: data.message || 'Terjadi kesalahan saat login' })
        }
        setLoading(false)
        return
      }

      const userObj = data.user
      if (data.token) localStorage.setItem('token', data.token)
      auth.login(userObj)

      const role = (userObj.role || '').toLowerCase()
      if (role === 'admin') navigate('/admin')
      else if (role === 'karyawan') navigate('/karyawan')
      else if (role === 'pelanggan' || role === 'customer' || role === 'user') navigate('/pelanggan')
      else navigate('/welcome')
    } catch (error) {
      // Untuk error network atau lainnya, tetap tampilkan pesan umum
      setErrors({ submit: 'Terjadi kesalahan: ' + error.message })
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleLogin = async () => {
    // Try to open backend-provided Google OAuth URL, otherwise fallback to a simple prompt-based simulation
    try {
      const r = await fetch('http://localhost:5000/api/auth/google/url')
      if (r.ok) {
        const j = await r.json()
        if (j.url) {
          window.location.href = j.url
          return
        }
      }
    } catch (e) {}

    // Fallback simulation: ask for an email and role
    const username = window.prompt('Masukkan username Google untuk simulasi login (contoh: user123)')
    if (!username) return
    const name = username.replace(/[._]/g, ' ')
    const chooseRole = window.prompt('Masukkan peran untuk akun ini (admin/karyawan/pelanggan). Default: pelanggan') || 'pelanggan'
    const role = ['admin', 'karyawan', 'pelanggan'].includes(chooseRole.toLowerCase()) ? chooseRole.toLowerCase() : 'pelanggan'
    auth.login({ username, name, role })
    if (role === 'admin') navigate('/admin')
    else if (role === 'karyawan') navigate('/karyawan')
    else navigate('/pelanggan')
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-[#EAF6FB] to-[#D6EEF7] px-4 py-8">
        <div className="w-full max-w-md bg-white rounded-xl shadow-2xl p-8 md:p-12 animate-fadeIn font-poppins">
        <h1 className="text-center text-3xl md:text-4xl font-bold mb-10 text-gray-800">
          <span className='text-[#2d7fa6]'>PUTI</span>
          <span className="text-[#315E8A]"> LAUNDRY</span>
        </h1>
        
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <input
              type="text"
              name="username"
              placeholder="Username"
              value={formData.username}
              onChange={handleChange}
              className={`w-full px-4 py-3 border-2 rounded-lg font-medium transition-all focus:outline-none focus:ring-2 focus:ring-blue-400 bg-gray-50 ${
                errors.username ? 'border-red-400 bg-red-50' : 'border-gray-200 focus:border-blue-400'
              }`}
            />
            {errors.username && <p className="text-red-500 text-sm mt-1">{errors.username}</p>}
          </div>

          <div>
            <input
              type="password"
              name="password"
              placeholder="Password"
              value={formData.password}
              onChange={handleChange}
              className={`w-full px-4 py-3 border-2 rounded-lg font-medium transition-all focus:outline-none focus:ring-2 focus:ring-blue-400 bg-gray-50 ${
                errors.password ? 'border-red-400 bg-red-50' : 'border-gray-200 focus:border-blue-400'
              }`}
            />
            {errors.password && <p className="text-red-500 text-sm mt-1">{errors.password}</p>}
          </div>

          {errors.submit && (
            <div className="bg-red-50 border-l-4 border-red-500 text-red-700 p-3 rounded text-sm">
              {errors.submit}
            </div>
          )}

          <button
            type="submit"
            className="w-full py-3 mt-6 bg-linear-to-r from-[#2d7fa6] to-[#315E8A] text-white font-bold rounded-lg transition-all hover:shadow-lg hover:scale-105 disabled:opacity-60 disabled:cursor-not-allowed disabled:scale-100"
            disabled={loading}
          >
            {loading ? 'Loading...' : 'Login'}
          </button>

          {/* Google login removed per request */}
        </form>

        <p className="text-center mt-6 text-gray-600 text-sm">
          Belum punya akun?{' '}
          <Link to="/register" className="text-[#2d7fa6] font-bold hover:text-[#275f7a] hover:underline transition">
            Daftar di sini
          </Link>
        </p>
      </div>
    </div>
  )
}
