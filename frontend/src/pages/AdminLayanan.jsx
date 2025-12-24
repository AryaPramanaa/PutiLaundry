import React, { useState, useEffect } from 'react'
import { Trash2, Edit, Plus, X } from 'lucide-react'
import AdminSidebar from '../components/AdminSidebar'
import Topbar from '../components/Topbar'
import Pagination from '../components/Pagination'
import ConfirmModal from '../components/ConfirmModal'
import { layananAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'

export default function AdminLayanan() {
  const [collapsed, setCollapsed] = useState(() => (typeof window !== 'undefined' && window.innerWidth < 768) ? true : false)
  const [layanan, setLayanan] = useState([])
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 10
  const [showModal, setShowModal] = useState(false)
  const [isEdit, setIsEdit] = useState(false)
  const [formData, setFormData] = useState({ nama_layanan: '', harga: '', satuan: 'kg' })
  const [editId, setEditId] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmTargetId, setConfirmTargetId] = useState(null)
  const { user } = useAuth()

  const [notif, setNotif] = useState(null)
  useEffect(() => {
    if (!notif) return
    const t = setTimeout(() => setNotif(null), 4000)
    return () => clearTimeout(t)
  }, [notif])

  const filteredLayanan = layanan.filter(l =>
    l.nama_layanan.toLowerCase().includes(searchTerm.toLowerCase())
  )

  useEffect(() => {
    const totalPages = Math.max(1, Math.ceil(filteredLayanan.length / itemsPerPage))
    if (currentPage > totalPages) setCurrentPage(1)
  }, [filteredLayanan.length])

  const handleAdd = () => {
    setFormData({ nama_layanan: '', harga: '', satuan: 'kg' })
    setIsEdit(false)
    setEditId(null)
    setShowModal(true)
  }

  useEffect(() => {
    let mounted = true
    layananAPI.getAll().then((res) => {
      if (!mounted) return
      if (Array.isArray(res)) { setLayanan(res); setCurrentPage(1) }
      else if (res && res.data && Array.isArray(res.data)) { setLayanan(res.data); setCurrentPage(1) }
      else if (res && res.layanan && Array.isArray(res.layanan)) { setLayanan(res.layanan); setCurrentPage(1) }
      else setLayanan([])
    }).catch((err) => {
      console.error('Error loading layanan:', err)
      setLayanan([])
    })
    return () => { mounted = false }
  }, [])

  const handleEdit = (item) => {
    setFormData(item)
    // normalize form data fields
    setFormData({ nama_layanan: item.nama_layanan || item.nama || '', harga: item.harga || item.price || '', satuan: item.satuan || 'kg' })
    setEditId(item._id || item.id)
    setIsEdit(true)
    setShowModal(true)
  }

  const handleDelete = (id) => {
    setConfirmTargetId(id)
    setConfirmOpen(true)
  }

  const handleConfirmDelete = () => {
    if (confirmTargetId != null) {
      // call API then update
      const idToDelete = confirmTargetId
      const layananToDelete = layanan.find(l => String(l._id || l.id) === String(idToDelete))
      const namaLayanan = layananToDelete?.nama_layanan || layananToDelete?.nama || 'Layanan'
      
      layananAPI.delete(idToDelete).then(() => {
        setLayanan((prev) => prev.filter(l => String(l._id || l.id) !== String(idToDelete)))
        setNotif({ type: 'success', message: 'Layanan berhasil dihapus' })
        
        // Record activity for delete
        const activity = {
          id: `layanan-delete-${idToDelete}-${Date.now()}`,
          user: user?.username || 'Admin',
          aktivitas: `Menghapus layanan: ${namaLayanan}`,
          tanggal: new Date().toISOString(),
          tipe: 'Layanan'
        }
        const storedActivities = JSON.parse(localStorage.getItem('aktivitasLayanan') || '[]')
        storedActivities.push(activity)
        localStorage.setItem('aktivitasLayanan', JSON.stringify(storedActivities))
        window.dispatchEvent(new Event('layananUpdated'))
      }).catch((err) => {
        console.error('Error deleting layanan:', err)
        setNotif({ type: 'error', message: 'Gagal menghapus layanan: ' + (err.message || 'Terjadi kesalahan') })
      })
    }
    setConfirmOpen(false)
    setConfirmTargetId(null)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const payload = { nama_layanan: formData.nama_layanan, harga: parseInt(formData.harga), satuan: formData.satuan }
    
    try {
      if (isEdit) {
        const idToUpdate = editId
        const res = await layananAPI.update(idToUpdate, payload)
        const updatedLayanan = res && res.layanan ? res.layanan : (res && res.updated ? res.updated : { ...payload, _id: idToUpdate })
        setLayanan((prev) => prev.map(l => (String(l._id || l.id) === String(idToUpdate) ? updatedLayanan : l)))
        
        // Record activity for update
        const activity = {
          id: `layanan-update-${idToUpdate}-${Date.now()}`,
          user: user?.username || 'Admin',
          aktivitas: `Mengubah layanan: ${payload.nama_layanan}`,
          tanggal: new Date().toISOString(),
          tipe: 'Layanan'
        }
        const storedActivities = JSON.parse(localStorage.getItem('aktivitasLayanan') || '[]')
        storedActivities.push(activity)
        localStorage.setItem('aktivitasLayanan', JSON.stringify(storedActivities))
        window.dispatchEvent(new Event('layananUpdated'))
      } else {
        const res = await layananAPI.create(payload)
        const newItem = res && res.layanan ? res.layanan : (res && res.created ? res.created : null)
        if (newItem) {
          setLayanan(prev => [...prev, newItem])
          
          // Record activity for create
          const activity = {
            id: `layanan-create-${newItem._id || newItem.id}-${Date.now()}`,
            user: user?.username || 'Admin',
            aktivitas: `Menambahkan layanan: ${payload.nama_layanan}`,
            tanggal: new Date().toISOString(),
            tipe: 'Layanan'
          }
          const storedActivities = JSON.parse(localStorage.getItem('aktivitasLayanan') || '[]')
          storedActivities.push(activity)
          localStorage.setItem('aktivitasLayanan', JSON.stringify(storedActivities))
          window.dispatchEvent(new Event('layananUpdated'))
        } else {
          throw new Error('Failed to create layanan')
        }
      }
      setShowModal(false)
      setNotif({ type: 'success', message: isEdit ? 'Layanan berhasil diperbarui' : 'Layanan berhasil ditambahkan' })
    } catch (err) {
      console.error('Error saving layanan:', err)
      setNotif({ type: 'error', message: 'Gagal menyimpan layanan: ' + (err.message || 'Terjadi kesalahan') })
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
          <div className="flex justify-between items-center mb-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-800">Manajemen Layanan</h1>
              <p className="text-gray-500 mt-1">Kelola layanan dan harga laundry</p>
            </div>
            <button
              onClick={handleAdd}
              className="flex items-center gap-2 bg-[#315E8A] text-white px-6 py-3 rounded-lg hover:bg-[#2b5577] transition"
            >
              <Plus size={20} />
              <span className="hidden sm:inline">Tambah Layanan</span>
            </button>
          </div>

          {/* Search Bar */}
          <div className="mb-6">
            <input
              type="text"
              placeholder="Cari nama layanan..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#315E8A]"
            />
          </div>

          {/* Table - Desktop */}
          <div className="hidden md:block bg-white rounded-xl shadow-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-[#315E8A] text-white">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Nama Layanan</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Harga</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Satuan</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLayanan.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map((item, idx) => (
                    <tr key={item._id || item.id} className={`border-t hover:bg-gray-50 ${idx % 2 === 0 ? 'bg-gray-50' : ''}`}>
                      <td className="px-6 py-4 text-sm text-gray-800 font-medium">{item.nama_layanan || item.nama}</td>
                      <td className="px-6 py-4 text-sm text-gray-800">Rp {(item.harga || 0).toLocaleString('id-ID')}</td>
                      <td className="px-6 py-4 text-sm">
                        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                          {item.satuan}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm space-x-2">
                        <button
                          onClick={() => handleEdit(item)}
                          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg shadow-md hover:shadow-lg hover:bg-blue-600 transition font-medium"
                        >
                          <Edit size={16} />
                          <span className="hidden sm:inline">Edit</span>
                        </button>
                        <button
                          onClick={() => handleDelete(item._id || item.id)}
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
            <Pagination totalItems={filteredLayanan.length} itemsPerPage={itemsPerPage} currentPage={currentPage} setCurrentPage={setCurrentPage} />
          </div>

          {/* Cards - Mobile */}
          <div className="md:hidden space-y-4">
            {filteredLayanan.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map((item) => (
              <div key={item._id || item.id} className="bg-white rounded-lg shadow-md p-4 border-l-4 border-[#315E8A]">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h3 className="font-bold text-gray-800">{item.nama_layanan || item.nama}</h3>
                    <p className="text-sm text-gray-600">Rp {(item.harga || 0).toLocaleString('id-ID')}</p>
                  </div>
                  <div className="space-x-1">
                    <button
                      onClick={() => handleEdit(item)}
                      className="inline-flex items-center gap-1 px-3 py-2 bg-blue-500 text-white rounded-lg shadow-md hover:shadow-lg hover:bg-blue-600 transition text-xs font-medium"
                    >
                      <Edit size={14} />
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(item._id || item.id)}
                      className="inline-flex items-center gap-1 px-3 py-2 bg-red-500 text-white rounded-lg shadow-md hover:shadow-lg hover:bg-red-600 transition text-xs font-medium"
                    >
                      <Trash2 size={14} />
                      Hapus
                    </button>
                  </div>
                </div>
                <span className="inline-block px-2 py-1 rounded text-xs bg-amber-100 text-amber-800 font-semibold">
                  {item.satuan}
                </span>
              </div>
            ))}
          </div>

          {filteredLayanan.length === 0 && (
            <div className="bg-white rounded-lg p-8 text-center">
              <p className="text-gray-500">Tidak ada layanan ditemukan</p>
            </div>
          )}
        </main>
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Hapus Layanan"
        message="Apakah Anda yakin ingin menghapus layanan ini?"
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmOpen(false)}
      />

      {/* Modal Form */}
      {showModal && (
        <div className="fixed inset-0 backdrop-blur-sm bg-black/20 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold text-gray-800">
                {isEdit ? 'Edit Layanan' : 'Tambah Layanan'}
              </h2>
              <button onClick={() => setShowModal(false)}>
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nama Layanan</label>
                <input
                  type="text"
                  required
                  value={formData.nama_layanan}
                  onChange={(e) => setFormData({ ...formData, nama_layanan: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#315E8A]"
                  placeholder="Contoh: Cuci Basah"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Harga</label>
                <input
                  type="number"
                  required
                  value={formData.harga}
                  onChange={(e) => setFormData({ ...formData, harga: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#315E8A]"
                  placeholder="15000"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Satuan</label>
                <select
                  value={formData.satuan}
                  onChange={(e) => setFormData({ ...formData, satuan: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#315E8A]"
                >
                  <option>kg</option>
                  <option>pcs</option>
                  <option>lbs</option>
                </select>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-[#315E8A] text-white rounded-lg hover:bg-[#2b5577] transition"
                >
                  {isEdit ? 'Update' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
