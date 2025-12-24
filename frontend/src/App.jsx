import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import Toast from './components/Toast'
import { useState } from 'react'
import LandingPage from './pages/LandingPage'
import Register from './pages/Register'
import Login from './pages/Login'
import Welcome from './pages/Welcome'
import AdminDashboard from './pages/AdminDashboard'
import AdminAkun from './pages/AdminAkun'
import AdminLayanan from './pages/AdminLayanan'
import AdminOrder from './pages/AdminOrder'
import AdminTransaksi from './pages/AdminTransaksi'
import AdminLaporan from './pages/AdminLaporan'
import AdminAktivitas from './pages/AdminAktivitas'
import KaryawanDashboard from './pages/KaryawanDashboard'
import KaryawanOrder from './pages/KaryawanOrder'
import KaryawanPelanggan from './pages/KaryawanPelanggan'
import PelangganDashboard from './pages/PelangganDashboard'
import PelangganOrder from './pages/PelangganOrder'
import PelangganTransaksi from './pages/PelangganTransaksi'
import ProtectedRoute from './components/ProtectedRoute'

function App() {
  const [toasts, setToasts] = useState([])

  const removeToast = (id) => setToasts(prev => prev.filter(t => t.id !== id))

  // expose a global helper for quick usage in existing pages
  if (typeof window !== 'undefined') {
    window.showToast = (message, type = 'success', duration = 4000) => {
      const id = Date.now() + Math.random().toString(36).slice(2, 9)
      setToasts(prev => [...prev, { id, message, type, duration }])
    }
  }
  return (
    <AuthProvider>
      <Router>
        <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<Login />} />
        <Route path="/welcome" element={<Welcome />} />
        <Route path="/admin" element={<ProtectedRoute roles={["admin"]}><AdminDashboard /></ProtectedRoute>} />
        <Route path="/admin/akun" element={<ProtectedRoute roles={["admin"]}><AdminAkun /></ProtectedRoute>} />
        <Route path="/admin/layanan" element={<ProtectedRoute roles={["admin"]}><AdminLayanan /></ProtectedRoute>} />
        <Route path="/admin/order" element={<ProtectedRoute roles={["admin"]}><AdminOrder /></ProtectedRoute>} />
        <Route path="/admin/transaksi" element={<ProtectedRoute roles={["admin"]}><AdminTransaksi /></ProtectedRoute>} />
        <Route path="/admin/laporan" element={<ProtectedRoute roles={["admin"]}><AdminLaporan /></ProtectedRoute>} />
        <Route path="/admin/aktivitas" element={<ProtectedRoute roles={["admin"]}><AdminAktivitas /></ProtectedRoute>} />

        <Route path="/karyawan" element={<ProtectedRoute roles={["karyawan"]}><KaryawanDashboard /></ProtectedRoute>} />
        <Route path="/karyawan/order" element={<ProtectedRoute roles={["karyawan"]}><KaryawanOrder /></ProtectedRoute>} />
        <Route path="/karyawan/pelanggan" element={<ProtectedRoute roles={["karyawan"]}><KaryawanPelanggan /></ProtectedRoute>} />

        <Route path="/pelanggan" element={<ProtectedRoute roles={["pelanggan"]}><PelangganDashboard /></ProtectedRoute>} />
        <Route path="/pelanggan/order" element={<ProtectedRoute roles={["pelanggan"]}><PelangganOrder /></ProtectedRoute>} />
        <Route path="/pelanggan/transaksi" element={<ProtectedRoute roles={["pelanggan"]}><PelangganTransaksi /></ProtectedRoute>} />
        </Routes>
        <Toast toasts={toasts} removeToast={removeToast} />
      </Router>
    </AuthProvider>
  )
}

export default App
