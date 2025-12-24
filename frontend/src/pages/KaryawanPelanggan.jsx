import React, { useState, useEffect } from 'react'
import { Eye, X, Edit } from 'lucide-react'
import KaryawanSidebar from '../components/KaryawanSidebar'
import Topbar from '../components/Topbar'
import Pagination from '../components/Pagination'
import { userAPI } from '../services/api'

export default function KaryawanPelanggan() {
  const [collapsed, setCollapsed] = useState(() => (typeof window !== 'undefined' && window.innerWidth < 768) ? true : false)
  const [pelanggan, setPelanggan] = useState([])
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 10
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [selectedPelanggan, setSelectedPelanggan] = useState(null)
  const [editFormData, setEditFormData] = useState({ no_hp: '', alamat: '',email: '' })
  const [searchTerm, setSearchTerm] = useState('')
  const [notif, setNotif] = useState(null) // { type: 'success'|'error', message }

  // auto-clear notifications
  useEffect(() => {
    if (!notif) return
    const t = setTimeout(() => setNotif(null), 4000)
    return () => clearTimeout(t)
  }, [notif])

  useEffect(() => {
    const loadPelanggan = async () => {
      try {
        setLoading(true)
        const users = await userAPI.getAll()
        const pelangganList = Array.isArray(users) 
          ? users.filter(u => u.role === 'pelanggan' && (u.status === 'Aktif' || !u.status))
          : (users.users ? users.users.filter(u => u.role === 'pelanggan' && (u.status === 'Aktif' || !u.status)) : [])
        setPelanggan(pelangganList)
      } catch (error) {
        console.error('Error loading pelanggan:', error)
        setPelanggan([])
      } finally {
        setLoading(false)
      }
    }

    loadPelanggan()

    // Reload when other parts of the app create a new user
    const onUserCreated = () => {
      loadPelanggan()
    }
    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('user:created', onUserCreated)
    }
    return () => {
      if (typeof window !== 'undefined' && window.removeEventListener) {
        window.removeEventListener('user:created', onUserCreated)
      }
    }
  }, [])

  const filteredPelanggan = pelanggan.filter(
    (p) =>
      (p.username || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.email || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.no_hp || '').includes(searchTerm)
  )

  useEffect(() => {
    const totalPages = Math.max(1, Math.ceil(filteredPelanggan.length / itemsPerPage))
    if (currentPage > totalPages) setCurrentPage(1)
  }, [filteredPelanggan.length])

  const handleView = (p) => {
    setSelectedPelanggan(p)
    setShowModal(true)
  }

  const handleEdit = (p) => {
    setSelectedPelanggan(p)
    setEditFormData({
      no_hp: p.no_hp || '',
      alamat: p.alamat || '',
      email: p.email || ''
    })
    setShowEditModal(true)
  }

  const handleUpdate = async () => {
    if (!selectedPelanggan) return
    
    try {
      const updated = await userAPI.update(selectedPelanggan._id || selectedPelanggan.id, {
        no_hp: editFormData.no_hp,
        alamat: editFormData.alamat,
        email: editFormData.email
      })
      
      if (updated && updated.user) {
        setPelanggan(prev => prev.map(p => 
          (p._id || p.id) === (selectedPelanggan._id || selectedPelanggan.id) 
            ? { ...p, no_hp: editFormData.no_hp, alamat: editFormData.alamat, email: editFormData.email }
            : p
        ))
        setShowEditModal(false)
        setSelectedPelanggan(null)
        setNotif({ type: 'success', message: 'Data pelanggan berhasil diperbarui' })
        try {
          // notify other views that a user was updated (optional)
          if (typeof window !== 'undefined' && window.dispatchEvent) {
            window.dispatchEvent(new CustomEvent('user:updated', { detail: updated.user }))
          }
        } catch (e) {}
      }
    } catch (error) {
      console.error('Error updating pelanggan:', error)
      setNotif({ type: 'error', message: 'Gagal memperbarui data pelanggan: ' + (error.message || 'Terjadi kesalahan') })
    }
  }

  const activePelanggan = pelanggan.filter(p => p.status === 'Aktif' || !p.status)

  return (
    <div className="min-h-screen bg-gray-50 font-poppins">
      <KaryawanSidebar collapsed={collapsed} onClose={() => setCollapsed(true)} />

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
            <h1 className="text-3xl font-bold text-gray-800">Data Pelanggan</h1>
            <p className="text-gray-500 mt-1">Lihat daftar semua pelanggan laundry</p>
          </div>

          {/* Search Bar */}
          <div className="mb-6">
            <input
              type="text"
              placeholder="Cari nama, email, atau nomor HP..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#315E8A]"
            />
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="bg-blue-100 rounded-lg p-4">
              <p className="text-xs text-blue-800 font-semibold">TOTAL PELANGGAN</p>
              <p className="text-2xl font-bold text-blue-800 mt-2">{loading ? '...' : pelanggan.length}</p>
            </div>
            <div className="bg-green-100 rounded-lg p-4">
              <p className="text-xs text-green-800 font-semibold">PELANGGAN AKTIF</p>
              <p className="text-2xl font-bold text-green-800 mt-2">{loading ? '...' : activePelanggan.length}</p>
            </div>
            <div className="bg-purple-100 rounded-lg p-4">
              <p className="text-xs text-purple-800 font-semibold">AREA JANGKAUAN</p>
              <p className="text-2xl font-bold text-purple-800 mt-2">{loading ? '...' : pelanggan.length > 0 ? 'Aktif' : '-'}</p>
            </div>
          </div>

          {/* Table - Desktop */}
          <div className="hidden md:block bg-white rounded-xl shadow-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-[#315E8A] text-white">
                  <tr>
                        <th className="px-6 py-4 text-left text-sm font-semibold">Username</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Email</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">No. HP</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Alamat</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="5" className="px-6 py-4 text-center text-gray-500">Memuat data...</td>
                    </tr>
                  ) : filteredPelanggan.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="px-6 py-4 text-center text-gray-500">Tidak ada pelanggan ditemukan</td>
                    </tr>
                  ) : (
                    filteredPelanggan.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map((p, idx) => (
                      <tr key={p._id || p.id} className={`border-t hover:bg-gray-50 ${idx % 2 === 0 ? 'bg-gray-50' : ''}`}>
                        <td className="px-6 py-4 text-sm font-semibold text-gray-800">{p.username}</td>
                        <td className="px-6 py-4 text-sm text-gray-600">{p.email || '-'}</td>
                        <td className="px-6 py-4 text-sm text-gray-600">{p.no_hp || '-'}</td>
                        <td className="px-6 py-4 text-sm text-gray-600">{p.alamat || '-'}</td>
                      <td className="px-6 py-4 text-sm space-x-2">
                        <button
                          onClick={() => handleView(p)}
                          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg shadow-md hover:shadow-lg hover:bg-blue-600 transition font-medium"
                        >
                          <Eye size={16} />
                          <span className="hidden sm:inline">Lihat</span>
                        </button>
                        <button
                          onClick={() => handleEdit(p)}
                          className="inline-flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded-lg shadow-md hover:shadow-lg hover:bg-green-600 transition font-medium"
                        >
                          <Edit size={16} />
                          <span className="hidden sm:inline">Edit</span>
                        </button>
                      </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <Pagination totalItems={filteredPelanggan.length} itemsPerPage={itemsPerPage} currentPage={currentPage} setCurrentPage={setCurrentPage} />
          </div>

          {/* Cards - Mobile */}
          <div className="md:hidden space-y-4">
            {loading ? (
              <div className="bg-white rounded-lg p-8 text-center">
                <p className="text-gray-500">Memuat data...</p>
              </div>
            ) : filteredPelanggan.length === 0 ? (
              <div className="bg-white rounded-lg p-8 text-center">
                <p className="text-gray-500">Tidak ada pelanggan ditemukan</p>
              </div>
            ) : (
              filteredPelanggan.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map((p) => (
                <div key={p._id || p.id} className="bg-white rounded-lg shadow-md p-4 border-l-4 border-[#315E8A]">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h3 className="font-bold text-gray-800">{p.username}</h3>
                    <p className="text-sm text-gray-600">{p.email}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleView(p)}
                      className="inline-flex items-center gap-1 px-3 py-2 bg-blue-500 text-white rounded-lg shadow-md hover:shadow-lg hover:bg-blue-600 transition text-xs font-medium"
                    >
                      <Eye size={14} />
                      Lihat
                    </button>
                    <button
                      onClick={() => handleEdit(p)}
                      className="inline-flex items-center gap-1 px-3 py-2 bg-green-500 text-white rounded-lg shadow-md hover:shadow-lg hover:bg-green-600 transition text-xs font-medium"
                    >
                      <Edit size={14} />
                      Edit
                    </button>
                  </div>
                </div>
                <div className="space-y-2 text-sm">
                  <p className="text-gray-600">
                    <span className="font-semibold">HP:</span> {p.no_hp || '-'}
                  </p>
                  <p className="text-gray-600">
                    <span className="font-semibold">Alamat:</span> {p.alamat || '-'}
                  </p>
                </div>
              </div>
              ))
            )}
          </div>

          {filteredPelanggan.length === 0 && (
            <div className="bg-white rounded-lg p-8 text-center">
              <p className="text-gray-500">Tidak ada pelanggan ditemukan</p>
            </div>
          )}
        </main>
      </div>

      {/* Detail Modal */}
      {showModal && selectedPelanggan && (
        <div className="fixed inset-0 backdrop-blur-sm bg-black/20 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold text-gray-800">Detail Pelanggan</h2>
              <button onClick={() => setShowModal(false)}>
                <X size={24} />
              </button>
            </div>

            <div className="space-y-4 text-gray-700">
              <div>
                <p className="text-xs text-gray-500 font-semibold">Username</p>
                <p className="font-semibold text-lg">{selectedPelanggan.username}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 font-semibold">Email</p>
                <p className="font-semibold">{selectedPelanggan.email || '-'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 font-semibold">Nomor HP</p>
                <p className="font-semibold">{selectedPelanggan.no_hp || '-'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 font-semibold">Alamat</p>
                <p className="font-semibold">{selectedPelanggan.alamat || '-'}</p>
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

      {/* Edit Modal */}
      {showEditModal && selectedPelanggan && (
        <div className="fixed inset-0 backdrop-blur-sm bg-black/20 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold text-gray-800">Edit Pelanggan</h2>
              <button onClick={() => setShowEditModal(false)}>
                <X size={24} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <p className="text-xs text-gray-500 font-semibold mb-1">Username</p>
                <p className="font-semibold text-gray-800">{selectedPelanggan.username}</p>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input
                  type="email"
                  value={editFormData.email}
                  onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#315E8A]"
                  placeholder="nama@domain.com"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">No. HP</label>
                <input
                  type="text"
                  value={editFormData.no_hp}
                  onChange={(e) => setEditFormData({ ...editFormData, no_hp: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#315E8A]"
                  placeholder="081234567890"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Alamat</label>
                <textarea
                  value={editFormData.alamat}
                  onChange={(e) => setEditFormData({ ...editFormData, alamat: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#315E8A]"
                  placeholder="Alamat lengkap pelanggan"
                  rows="3"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowEditModal(false)}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
              >
                Batal
              </button>
              <button
                onClick={handleUpdate}
                className="flex-1 px-4 py-2 bg-[#315E8A] text-white rounded-lg hover:bg-[#2b5577] transition"
              >
                Simpan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
