import React, { useState, useEffect } from 'react'
import { Trash2, Eye, Plus, X } from 'lucide-react'
import AdminSidebar from '../components/AdminSidebar'
import Topbar from '../components/Topbar'
import Pagination from '../components/Pagination'
import ConfirmModal from '../components/ConfirmModal'
import { transaksiAPI, orderAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'

export default function AdminTransaksi() {
  const [collapsed, setCollapsed] = useState(() => (typeof window !== 'undefined' && window.innerWidth < 768) ? true : false)
  const [transaksi, setTransaksi] = useState([])
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 10
  const { user } = useAuth()
  const [showModal, setShowModal] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedTransaksi, setSelectedTransaksi] = useState(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmTargetId, setConfirmTargetId] = useState(null)

  const [notif, setNotif] = useState(null)
  useEffect(() => {
    if (!notif) return
    const t = setTimeout(() => setNotif(null), 4000)
    return () => clearTimeout(t)
  }, [notif])

  const getOrderIdStr = (t) => {
    const o = t.order_id
    if (!o) return ''
    if (typeof o === 'string') return o
    return o._id || o.id || ''
  }

  const filteredTransaksi = transaksi.filter(t =>
    ((t._id || t.id) && String(t._id || t.id).toLowerCase().includes(searchTerm.toLowerCase())) ||
    String(getOrderIdStr(t)).toLowerCase().includes(searchTerm.toLowerCase())
  )

  // keep current page valid when filtered list changes
  useEffect(() => {
    const totalPages = Math.max(1, Math.ceil(filteredTransaksi.length / itemsPerPage))
    if (currentPage > totalPages) setCurrentPage(1)
  }, [filteredTransaksi.length])

  const handleDelete = (id) => {
    setConfirmTargetId(id)
    setConfirmOpen(true)
  }

  const handleConfirmDelete = async () => {
    if (confirmTargetId != null) {
      try {
        await transaksiAPI.delete(confirmTargetId)
        setTransaksi(prev => prev.filter(t => (t._id || t.id) !== confirmTargetId))
        setNotif({ type: 'success', message: 'Transaksi berhasil dihapus' })
      } catch (e) {
        console.error('Error deleting transaksi:', e)
        setNotif({ type: 'error', message: 'Gagal menghapus transaksi: ' + (e.message || 'Terjadi kesalahan') })
      }
    }
    setConfirmOpen(false)
    setConfirmTargetId(null)
  }

  const handleView = async (item) => {
    setSelectedTransaksi(item)
    setShowModal(true)
  }

  useEffect(() => {
    const load = async () => {
      try {
        const res = await transaksiAPI.getAll()
        if (Array.isArray(res)) {
          // optionally populate order details for display
          const withOrders = await Promise.all(res.map(async (t) => {
            try {
              let order = null
              if (t.order_id) {
                // already populated object may use _id or id
                if (t.order_id._id || t.order_id.id) order = t.order_id
                // order_id is an id string -> fetch order
                else if (typeof t.order_id === 'string' && t.order_id.trim() !== '') {
                  try {
                    order = await orderAPI.getById(t.order_id)
                  } catch (err) { order = null }
                }
              }
              if (order && (order._id || order.id)) t.order_id = order
            } catch (e) { /* ignore */ }
            return t
          }))
          // Log if many transaksi lack order info to help debugging
          const missing = withOrders.filter(t => !t.order_id || (typeof t.order_id === 'object' && !(t.order_id._id || t.order_id.id))).length
          if (missing > 0) console.warn(`[AdminTransaksi] ${missing} transaksi without order info`, withOrders.slice(0,5))
          setTransaksi(withOrders)
        }
      } catch (e) { console.error(e) }
    }
    load()
  }, [])

  const getOrderShort = (t) => {
    if (!t) return '-'
    const o = t.order_id
    if (!o) return '-'
    if (typeof o === 'string') return String(o).slice(-6)
    if (o._id) return String(o._id).slice(-6)
    if (o.id) return String(o.id).slice(-6)
    return '-'
  }

  const getStatusColor = (status) => {
    switch(status) {
      case 'Lunas': return 'bg-green-100 text-green-800'
      case 'Menunggu': return 'bg-yellow-100 text-yellow-800'
      case 'Pending': return 'bg-yellow-100 text-yellow-800'
      case 'Sebagian': return 'bg-yellow-100 text-yellow-800'
      case 'Batal': return 'bg-red-100 text-red-800'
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
          <div className="flex justify-between items-center mb-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-800">Manajemen Transaksi</h1>
              <p className="text-gray-500 mt-1">Kelola semua transaksi pembayaran</p>
            </div>
          </div>

          {/* Search Bar */}
          <div className="mb-6">
            <input
              type="text"
              placeholder="Cari nomor transaksi atau order..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#315E8A]"
            />
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <div className="bg-green-100 rounded-lg p-4">
              <p className="text-xs text-green-800 font-semibold">TOTAL LUNAS</p>
              <p className="text-2xl font-bold text-green-800 mt-2">
                Rp {transaksi.filter(t => (t.status_pembayaran || t.status) === 'Lunas').reduce((sum, t) => sum + (t.jumlah_bayar || t.jumlah || 0), 0).toLocaleString('id-ID')}
              </p>
            </div>
            <div className="bg-yellow-100 rounded-lg p-4">
              <p className="text-xs text-yellow-800 font-semibold">MENUNGGU PEMBAYARAN</p>
              <p className="text-2xl font-bold text-yellow-800 mt-2">
                Rp {transaksi.filter(t => (t.status_pembayaran || t.status) === 'Pending').reduce((sum, t) => sum + (t.jumlah_bayar || t.jumlah || 0), 0).toLocaleString('id-ID')}
              </p>
            </div>
            <div className="bg-blue-100 rounded-lg p-4">
              <p className="text-xs text-blue-800 font-semibold">TOTAL TRANSAKSI</p>
              <p className="text-2xl font-bold text-blue-800 mt-2">
                Rp {transaksi.reduce((sum, t) => sum + (t.jumlah_bayar || t.jumlah || 0), 0).toLocaleString('id-ID')}
              </p>
            </div>
          </div>

          {/* Table - Desktop */}
          <div className="hidden md:block bg-white rounded-xl shadow-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-[#315E8A] text-white">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-semibold">No. Transaksi</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">No. Order</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Tanggal</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Metode</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Jumlah</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Status Pembayaran</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTransaksi.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map((item, idx) => (
                      <tr key={item._id || item.id} className={`border-t hover:bg-gray-50 ${idx % 2 === 0 ? 'bg-gray-50' : ''}`}>
                        <td className="px-6 py-4 text-sm font-semibold text-gray-800">{item._id || item.id}</td>
                      <td className="px-6 py-4 text-sm text-gray-800">{getOrderShort(item)}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{item.tanggal_transaksi ? new Date(item.tanggal_transaksi).toLocaleDateString('id-ID') : '-'}</td>
                      <td className="px-6 py-4 text-sm">
                        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-purple-100 text-purple-800">
                          {(item.metode_pembayaran || item.metode) || '-' }
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm font-semibold text-gray-800">
                        Rp {(item.jumlah_bayar || item.jumlah || 0).toLocaleString('id-ID')}
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(item.status_pembayaran || item.status)}`}>
                          {item.status_pembayaran || item.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm space-x-2">
                        <button
                          onClick={() => handleView(item)}
                          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg shadow-md hover:shadow-lg hover:bg-blue-600 transition font-medium"
                        >
                          <Eye size={16} />
                          <span className="hidden sm:inline">Lihat</span>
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
            <Pagination totalItems={filteredTransaksi.length} itemsPerPage={itemsPerPage} currentPage={currentPage} setCurrentPage={setCurrentPage} />
          </div>

          {/* Cards - Mobile */}
          <div className="md:hidden space-y-4">
            {filteredTransaksi.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map((item) => (
              <div key={item._id || item.id} className="bg-white rounded-lg shadow-md p-4 border-l-4 border-[#315E8A]">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h3 className="font-bold text-gray-800">{item._id || item.id}</h3>
                    <p className="text-sm text-gray-600">{getOrderShort(item)}</p>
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
                      onClick={() => handleDelete(item._id || item.id)}
                      className="inline-flex items-center gap-1 px-3 py-2 bg-red-500 text-white rounded-lg shadow-md hover:shadow-lg hover:bg-red-600 transition text-xs font-medium"
                    >
                      <Trash2 size={14} />
                      Hapus
                    </button>
                  </div>
                </div>
                <div className="space-y-2 text-sm">
                  <p className="text-gray-600">Tanggal: {item.tanggal_transaksi ? new Date(item.tanggal_transaksi).toLocaleDateString('id-ID') : '-'}</p>
                  <p className="text-gray-600">Metode: {(item.metode_pembayaran || item.metode) || '-'}</p>
                  <p className="font-semibold text-gray-800">Rp {(item.jumlah_bayar || item.jumlah || 0).toLocaleString('id-ID')}</p>
                  <span className={`inline-block px-2 py-1 rounded text-xs font-semibold ${getStatusColor(item.status_pembayaran || item.status)}`}>
                    {item.status_pembayaran || item.status}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {filteredTransaksi.length === 0 && (
            <div className="bg-white rounded-lg p-8 text-center">
              <p className="text-gray-500">Tidak ada transaksi ditemukan</p>
            </div>
          )}
        </main>
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Hapus Transaksi"
        message="Apakah Anda yakin ingin menghapus transaksi ini?"
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmOpen(false)}
      />

      {/* Detail Modal */}
      {showModal && selectedTransaksi && (
        <div className="fixed inset-0 backdrop-blur-sm bg-black/20 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold text-gray-800">Detail Transaksi</h2>
              <button onClick={() => setShowModal(false)}>
                <X size={24} />
              </button>
            </div>

            <div className="space-y-3 text-gray-700">
              <div>
                <p className="text-xs text-gray-500 font-semibold">No. Transaksi</p>
                <p className="font-semibold">{selectedTransaksi._id || selectedTransaksi.id}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 font-semibold">No. Order</p>
                <p className="font-semibold">{getOrderShort(selectedTransaksi)}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 font-semibold">Tanggal</p>
                <p className="font-semibold">{selectedTransaksi.tanggal_transaksi ? new Date(selectedTransaksi.tanggal_transaksi).toLocaleDateString('id-ID') : '-'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 font-semibold">Metode Pembayaran</p>
                <p className="font-semibold">{(selectedTransaksi.metode_pembayaran || selectedTransaksi.metode) || '-'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 font-semibold">Status</p>
                <span className={`inline-block px-3 py-1 rounded text-xs font-semibold ${getStatusColor(selectedTransaksi.status_pembayaran || selectedTransaksi.status)}`}>
                  {selectedTransaksi.status_pembayaran || selectedTransaksi.status}
                </span>
              </div>
              <div className="border-t pt-3">
                <p className="text-xs text-gray-500 font-semibold">Jumlah</p>
                <p className="text-2xl font-bold text-[#315E8A]">
                  Rp {(selectedTransaksi.jumlah_bayar || selectedTransaksi.jumlah || 0).toLocaleString('id-ID')}
                </p>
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
