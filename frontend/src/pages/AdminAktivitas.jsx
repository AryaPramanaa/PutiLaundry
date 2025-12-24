import React, { useState, useEffect } from 'react'
import { Trash2, Eye, X } from 'lucide-react'
import AdminSidebar from '../components/AdminSidebar'
import Topbar from '../components/Topbar'
import Pagination from '../components/Pagination'
import ConfirmModal from '../components/ConfirmModal'
import { orderAPI, transaksiAPI, userAPI } from '../services/api'

export default function AdminAktivitas() {
  const [collapsed, setCollapsed] = useState(() => (typeof window !== 'undefined' && window.innerWidth < 768) ? true : false)
  const [aktivitas, setAktivitas] = useState([])
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 10
  const [showModal, setShowModal] = useState(false)
  const [selectedAktivitas, setSelectedAktivitas] = useState(null)
  const [filterTipe, setFilterTipe] = useState('Semua')
  const [searchTerm, setSearchTerm] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmTargetId, setConfirmTargetId] = useState(null)
  const [notif, setNotif] = useState(null)

  useEffect(() => {
    if (!notif) return
    const t = setTimeout(() => setNotif(null), 4000)
    return () => clearTimeout(t)
  }, [notif])

  const filteredAktivitas = aktivitas.filter(a => {
    const matchTipe = filterTipe === 'Semua' || a.tipe === filterTipe
    const matchSearch = a.user.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        a.aktivitas.toLowerCase().includes(searchTerm.toLowerCase())
    return matchTipe && matchSearch
  })

  const handleView = (item) => {
    setSelectedAktivitas(item)
    setShowModal(true)
  }

  const handleDelete = (id) => {
    setConfirmTargetId(id)
    setConfirmOpen(true)
  }

  const handleConfirmDelete = () => {
    if (confirmTargetId != null) {
      // Simpan ID yang dihapus ke localStorage
      const deletedIds = JSON.parse(localStorage.getItem('deletedAktivitasIds') || '[]')
      if (!deletedIds.includes(confirmTargetId)) {
        deletedIds.push(confirmTargetId)
        localStorage.setItem('deletedAktivitasIds', JSON.stringify(deletedIds))
      }
      
      // Hapus dari state
      setAktivitas(prev => prev.filter(a => a.id !== confirmTargetId))
      setNotif({ type: 'success', message: 'Catatan aktivitas berhasil dihapus' })
    }
    setConfirmOpen(false)
    setConfirmTargetId(null)
  }

  useEffect(() => {
    const load = async () => {
      try {
        const [ordersRes, trxRes, usersRes] = await Promise.all([orderAPI.getAll(), transaksiAPI.getAll(), userAPI.getAll()])
        const findUserById = (id) => (Array.isArray(usersRes) ? usersRes.find(u => u._id === id || u.id === id) : null)

        const orderActs = (Array.isArray(ordersRes) ? ordersRes : []).map(o => ({
          id: `order-${o._id}`,
          user: (() => {
            if (o.pelanggan_id && typeof o.pelanggan_id === 'object') return o.pelanggan_id.username || o.pelanggan_id.nama || 'Pelanggan'
            if (o.pelanggan_id && typeof o.pelanggan_id === 'string') {
              const u = findUserById(o.pelanggan_id)
              return (u && (u.username || u.nama)) || o.pelanggan_id
            }
            return 'Pelanggan'
          })(),
          aktivitas: `Membuat order ${String(o._id).slice(-6)}`,
          tanggal: o.tanggal_order || o.createdAt || new Date().toISOString(),
          tipe: 'Order'
        }))
        const trxActs = (Array.isArray(trxRes) ? trxRes : []).map(t => ({
          id: `trx-${t._id}`,
          user: (() => {
            const pelRef = t.order_id && t.order_id.pelanggan_id
            if (pelRef && typeof pelRef === 'object') return pelRef.username || pelRef.nama || 'Pelanggan'
            if (pelRef && typeof pelRef === 'string') {
              const u = findUserById(pelRef)
              return (u && (u.username || u.nama)) || pelRef
            }
            return 'Pelanggan'
          })(),
          aktivitas: `Mencatat transaksi ${String(t._id).slice(-6)}`,
          tanggal: t.tanggal_transaksi || t.createdAt || new Date().toISOString(),
          tipe: 'Transaksi'
        }))
        // Users activities: list user creations if we can (no timestamps by default)
        const userActs = (Array.isArray(usersRes) ? usersRes : []).map(u => ({
          id: `user-${u._id}`,
          user: u.username || 'User',
          aktivitas: `Akun dibuat: ${u.username}`,
          tanggal: u.createdAt || new Date().toISOString(),
          tipe: 'Akun'
        }))

        // Layanan activities: when an order status is 'Dikerjakan', record which karyawan took it
        const layananActs = (Array.isArray(ordersRes) ? ordersRes : []).filter(o => (o.status_order || o.status) === 'Dikerjakan').map(o => ({
          id: `layanan-${o._id}`,
          user: (() => {
            if (o.karyawan_id && typeof o.karyawan_id === 'object') return o.karyawan_id.username || o.karyawan_id.nama || 'Karyawan'
            if (o.karyawan_id && typeof o.karyawan_id === 'string') {
              const u = findUserById(o.karyawan_id)
              return (u && (u.username || u.nama)) || o.karyawan_id
            }
            return 'Karyawan'
          })(),
          aktivitas: `Mengambil order ${String(o._id).slice(-6)}`,
          tanggal: o.updatedAt || o.tanggal_order || o.createdAt || new Date().toISOString(),
          tipe: 'Layanan'
        }))

        const allActs = [...orderActs, ...trxActs, ...userActs, ...layananActs]
        
        // Ambil daftar ID yang sudah dihapus dari localStorage
        const deletedIds = JSON.parse(localStorage.getItem('deletedAktivitasIds') || '[]')
        
        // Filter aktivitas yang tidak dihapus
        const filteredActs = allActs.filter(a => !deletedIds.includes(a.id))
        
        // sort by tanggal desc
        filteredActs.sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal))
        setAktivitas(filteredActs)
      } catch (e) {
        console.error(e)
      }
    }
    load()
  }, [])

  useEffect(() => {
    const totalPages = Math.max(1, Math.ceil(filteredAktivitas.length / itemsPerPage))
    if (currentPage > totalPages) setCurrentPage(1)
  }, [filteredAktivitas.length])

  const getTypeColor = (tipe) => {
    switch (tipe) {
      case 'Order': return 'bg-blue-100 text-blue-800'
      case 'Transaksi': return 'bg-green-100 text-green-800'
      case 'Layanan': return 'bg-purple-100 text-purple-800'
      case 'Akun': return 'bg-orange-100 text-orange-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 font-poppins">
      <AdminSidebar collapsed={collapsed} onClose={() => setCollapsed(true)} />

      <div className={`transition-all ${collapsed ? 'md:ml-20' : 'md:ml-64'} ml-0`}>
        <Topbar collapsed={collapsed} toggleCollapse={() => setCollapsed(!collapsed)} />

        <main className="p-6">
          {notif && (
            <div className="fixed left-1/2 transform -translate-x-1/2 top-20 z-50">
              <div className={`p-3 rounded ${notif.type === 'success' ? 'bg-green-50 border-l-4 border-green-500 text-green-700' : 'bg-red-50 border-l-4 border-red-500 text-red-700'}`}>
                {notif.message}
              </div>
            </div>
          )}
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-gray-800">Catatan Aktivitas</h1>
            <p className="text-gray-500 mt-1">Lihat riwayat semua aktivitas pengguna di sistem</p>
          </div>

          {/* Activity Summary */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-white rounded-lg p-4 shadow">
              <p className="text-xs text-gray-500 font-semibold">TOTAL AKTIVITAS</p>
              <p className="text-2xl font-bold text-gray-800 mt-2">{aktivitas.length}</p>
            </div>
            <div className="bg-white rounded-lg p-4 shadow">
              <p className="text-xs text-gray-500 font-semibold">ORDER</p>
              <p className="text-2xl font-bold text-blue-600 mt-2">{aktivitas.filter(a => a.tipe === 'Order').length}</p>
            </div>
            <div className="bg-white rounded-lg p-4 shadow">
              <p className="text-xs text-gray-500 font-semibold">TRANSAKSI</p>
              <p className="text-2xl font-bold text-green-600 mt-2">{aktivitas.filter(a => a.tipe === 'Transaksi').length}</p>
            </div>
            <div className="bg-white rounded-lg p-4 shadow">
              <p className="text-xs text-gray-500 font-semibold">LAINNYA</p>
              <p className="text-2xl font-bold text-purple-600 mt-2">{aktivitas.filter(a => a.tipe !== 'Order' && a.tipe !== 'Transaksi').length}</p>
            </div>
          </div>

          {/* Search & Filter */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <input
              type="text"
              placeholder="Cari nama user atau aktivitas..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#315E8A]"
            />
            <select
              value={filterTipe}
              onChange={(e) => setFilterTipe(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#315E8A]"
            >
              <option>Semua</option>
              <option>Order</option>
              <option>Transaksi</option>
              <option>Layanan</option>
              <option>Akun</option>
            </select>
          </div>

          {/* Timeline - Desktop */}
          <div className="hidden md:block bg-white rounded-xl shadow-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-[#315E8A] text-white">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-semibold">User</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Aktivitas</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Tipe</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Tanggal & Waktu</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAktivitas.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map((item, idx) => (
                    <tr key={item.id} className={`border-t hover:bg-gray-50 ${idx % 2 === 0 ? 'bg-gray-50' : ''}`}>
                      <td className="px-6 py-4 text-sm font-semibold text-gray-800">{item.user}</td>
                      <td className="px-6 py-4 text-sm text-gray-700">{item.aktivitas}</td>
                      <td className="px-6 py-4 text-sm">
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getTypeColor(item.tipe)}`}>
                          {item.tipe}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">{item.tanggal ? new Date(item.tanggal).toLocaleString('id-ID') : '-'}</td>
                      <td className="px-6 py-4 text-sm space-x-2">
                        <button
                          onClick={() => handleView(item)}
                          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg shadow-md hover:shadow-lg hover:bg-blue-600 transition font-medium"
                        >
                          <Eye size={16} />
                          <span className="hidden sm:inline">Lihat</span>
                        </button>
                        <button
                          onClick={() => handleDelete(item.id)}
                          className="inline-flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-lg shadow-md hover:shadow-lg hover:bg-red-600 transition font-medium"
                        >
                          <Trash2 size={16} />
                          <span className="hidden sm:inline">Hapus</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination totalItems={filteredAktivitas.length} itemsPerPage={itemsPerPage} currentPage={currentPage} setCurrentPage={setCurrentPage} />
          </div>

          {/* Timeline Cards - Mobile */}
          <div className="md:hidden space-y-4">
            {filteredAktivitas.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map((item) => (
                  <div key={item.id} className="bg-white rounded-lg shadow-md p-4 border-l-4 border-[#315E8A]">
                <div className="flex justify-between items-start mb-3">
                  <div className="flex-1">
                    <h3 className="font-bold text-gray-800">{item.user}</h3>
                    <p className="text-sm text-gray-600 mt-1">{item.aktivitas}</p>
                  </div>
                  <div className="space-x-1">
                    <button
                      onClick={() => handleView(item)}
                      className="inline-flex items-center gap-1 px-3 py-2 bg-blue-500 text-white rounded-lg shadow-md hover:shadow-lg hover:bg-blue-600 transition text-xs font-medium"
                    >
                      <Eye size={14} />
                      Lihat
                    </button>
                    <button
                      onClick={() => handleDelete(item.id)}
                      className="inline-flex items-center gap-1 px-3 py-2 bg-red-500 text-white rounded-lg shadow-md hover:shadow-lg hover:bg-red-600 transition text-xs font-medium"
                    >
                      <Trash2 size={14} />
                      Hapus
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between mt-3 pt-3 border-t">
                  <span className={`px-2 py-1 rounded text-xs font-semibold ${getTypeColor(item.tipe)}`}>
                    {item.tipe}
                  </span>
                  <span className="text-xs text-gray-500">{item.tanggal ? new Date(item.tanggal).toLocaleString('id-ID') : '-'}</span>
                </div>
              </div>
            ))}
          </div>

          {filteredAktivitas.length === 0 && (
            <div className="bg-white rounded-lg p-8 text-center">
              <p className="text-gray-500">Tidak ada aktivitas ditemukan</p>
            </div>
          )}
        </main>
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Hapus Aktivitas"
        message="Apakah Anda yakin ingin menghapus catatan aktivitas ini?"
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmOpen(false)}
      />

      {/* Detail Modal */}
      {showModal && selectedAktivitas && (
        <div className="fixed inset-0 backdrop-blur-sm bg-black/20 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold text-gray-800">Detail Aktivitas</h2>
              <button onClick={() => setShowModal(false)}>
                <X size={24} />
              </button>
            </div>

            <div className="space-y-4 text-gray-700">
              <div>
                <p className="text-xs text-gray-500 font-semibold">User</p>
                <p className="font-semibold text-lg">{selectedAktivitas.user}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 font-semibold">Aktivitas</p>
                <p className="font-semibold">{selectedAktivitas.aktivitas}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 font-semibold">Tipe</p>
                <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${getTypeColor(selectedAktivitas.tipe)}`}>
                  {selectedAktivitas.tipe}
                </span>
              </div>
              <div>
                <p className="text-xs text-gray-500 font-semibold">Tanggal & Waktu</p>
                <p className="font-semibold">{selectedAktivitas.tanggal ? new Date(selectedAktivitas.tanggal).toLocaleString('id-ID') : '-'}</p>
              </div>
            </div>

            <button
              onClick={() => setShowModal(false)}
              className="w-full mt-6 px-4 py-2 bg-[#315E8A] text-white rounded-lg hover:bg-[#2b5577] transition"
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
