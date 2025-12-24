import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

export default function Register() {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    phone: '',
    address: '',
    password: '',
    confirmPassword: '',
    role: 'pelanggan'
  })

  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [successMsg, setSuccessMsg] = useState('')

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
    // Clear error for this field when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }))
    }
  }

  const validateForm = () => {
    const newErrors = {}

    if (!formData.email.trim()) {
      newErrors.email = 'Email harus diisi'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Format email tidak valid'
    }

    if (!formData.username.trim()) {
      newErrors.username = 'Username harus diisi'
    }

    if (!formData.phone.trim()) {
      newErrors.phone = 'Nomor telepon harus diisi'
    } else if (!/^(\+62|0)[0-9]{9,12}$/.test(formData.phone)) {
      newErrors.phone = 'Nomor telepon tidak valid'
    }

    if (!formData.address.trim()) {
      newErrors.address = 'Alamat harus diisi'
    }

    if (!formData.password) {
      newErrors.password = 'Password harus diisi'
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password minimal 6 karakter'
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Konfirmasi password harus diisi'
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Password tidak cocok'
    }

    return newErrors
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    const newErrors = validateForm()
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    setLoading(true)
    try {
      // API call akan ditambahkan nanti
      const response = await fetch('http://localhost:5000/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          username: formData.username,
          email: formData.email,
          phone: formData.phone,
          address: formData.address,
          no_hp: formData.phone, // Also send as no_hp for backend compatibility
          alamat: formData.address, // Also send as alamat for backend compatibility
          password: formData.password,
          role: 'pelanggan'
        })
      })

      const data = await response.json()

      if (response.ok) {
        setSuccessMsg('Registrasi berhasil! Mengalihkan ke halaman login...')
        setErrors({})
        setTimeout(() => window.location.href = '/login', 1400)
      } else {
        setErrors({ submit: data.message || 'Registrasi gagal' })
      }
    } catch (error) {
      setErrors({ submit: 'Terjadi kesalahan: ' + error.message })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-[#EAF6FB] to-[#D6EEF7] px-4 py-8">
        <div className="w-full max-w-md bg-white rounded-xl shadow-2xl p-8 md:p-12 animate-fadeIn font-poppins">
        <h1 className="text-center text-3xl md:text-4xl font-bold mb-8 text-gray-800">
          <span className='text-[#2d7fa6]'>PUTI</span>
          <span className="text-[#315E8A]"> LAUNDRY</span>
        </h1>
        
        <form onSubmit={handleSubmit} className="space-y-4">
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
              type="email"
              name="email"
              placeholder="Email"
              value={formData.email}
              onChange={handleChange}
              className={`w-full px-4 py-3 border-2 rounded-lg font-medium transition-all focus:outline-none focus:ring-2 focus:ring-blue-400 bg-gray-50 ${
                errors.email ? 'border-red-400 bg-red-50' : 'border-gray-200 focus:border-blue-400'
              }`}
            />
            {errors.email && <p className="text-red-500 text-sm mt-1">{errors.email}</p>}
          </div>

          <div>
            <input
              type="tel"
              name="phone"
              placeholder="Nomor Telepon"
              value={formData.phone}
              onChange={handleChange}
              className={`w-full px-4 py-3 border-2 rounded-lg font-medium transition-all focus:outline-none focus:ring-2 focus:ring-blue-400 bg-gray-50 ${
                errors.phone ? 'border-red-400 bg-red-50' : 'border-gray-200 focus:border-blue-400'
              }`}
            />
            {errors.phone && <p className="text-red-500 text-sm mt-1">{errors.phone}</p>}
          </div>

          <div>
            <input
              type="text"
              name="address"
              placeholder="Alamat"
              value={formData.address}
              onChange={handleChange}
              className={`w-full px-4 py-3 border-2 rounded-lg font-medium transition-all focus:outline-none focus:ring-2 focus:ring-blue-400 bg-gray-50 ${
                errors.address ? 'border-red-400 bg-red-50' : 'border-gray-200 focus:border-blue-400'
              }`}
            />
            {errors.address && <p className="text-red-500 text-sm mt-1">{errors.address}</p>}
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

          <div>
            <input
              type="password"
              name="confirmPassword"
              placeholder="Konfirmasi Password"
              value={formData.confirmPassword}
              onChange={handleChange}
              className={`w-full px-4 py-3 border-2 rounded-lg font-medium transition-all focus:outline-none focus:ring-2 focus:ring-blue-400 bg-gray-50 ${
                errors.confirmPassword ? 'border-red-400 bg-red-50' : 'border-gray-200 focus:border-blue-400'
              }`}
            />
            {errors.confirmPassword && <p className="text-red-500 text-sm mt-1">{errors.confirmPassword}</p>}
          </div>

          {errors.submit && (
            <div className="bg-red-50 border-l-4 border-red-500 text-red-700 p-3 rounded text-sm">
              {errors.submit}
            </div>
          )}

          {successMsg && (
            <div className="bg-green-50 border-l-4 border-green-500 text-green-700 p-3 rounded text-sm">
              {successMsg}
            </div>
          )}

          <button
            type="submit"
            className="w-full py-3 mt-6 bg-linear-to-r from-[#2d7fa6] to-[#315E8A] text-white font-bold rounded-lg transition-all hover:shadow-lg hover:scale-105 disabled:opacity-60 disabled:cursor-not-allowed disabled:scale-100"
            disabled={loading}
          >
            {loading ? 'Mendaftar...' : 'Daftar'}
          </button>
        </form>

        <p className="text-center mt-6 text-gray-600 text-sm">
          Sudah punya akun?{' '}
          <Link to="/login" className="text-[#2d7fa6] font-bold hover:text-[#275f7a] hover:underline transition">
            Login di sini
          </Link>
        </p>
      </div>
    </div>
  )
}
