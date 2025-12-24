import React, { useState, useEffect } from 'react'
import { Trash2, Eye, X, ChevronDown, ChevronUp } from 'lucide-react'
import { orderAPI, orderDetailAPI, transaksiAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'
import AdminSidebar from '../components/AdminSidebar'
import Topbar from '../components/Topbar'
import Pagination from '../components/Pagination'

export default function AdminOrder() {
  const [collapsed, setCollapsed] = useState(() => (typeof window !== 'undefined' && window.innerWidth < 768) ? true : false)
  const [orders, setOrders] = useState([])
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 10
  const [showModal, setShowModal] = useState(false)
  const [expandedRow, setExpandedRow] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [orderItemsCache, setOrderItemsCache] = useState({})
  const [transaksiMap, setTransaksiMap] = useState({}) // Map order_id -> transaksi
  const { user } = useAuth()
  // delete flow disabled for Admin (deletion handled elsewhere)


  const filteredOrders = orders.filter(o =>
    (o.nomor || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    ((o.pelanggan_id && (o.pelanggan_id.nama || o.pelanggan_id.username || '')) || '').toLowerCase().includes(searchTerm.toLowerCase())
  )

  // Admin delete/create order functionality removed per request

  const handleView = async (order) => {
    setSelectedOrder(order)
    if (order._id || order.id) await loadOrderItems(order._id || order.id)
    setShowModal(true)
  }

  useEffect(() => {
    const load = async () => {
      try {
        const res = await orderAPI.getAll()
        if (Array.isArray(res)) {
          setOrders(res)


          // Load transaksi for each order
          const transaksiData = {}
          try {
            const allTransaksi = await transaksiAPI.getAll()
            if (Array.isArray(allTransaksi)) {
              res.forEach(order => {
                const orderId = order._id || order.id
                const transaksi = allTransaksi.find(t => 
                  String(t.order_id?._id || t.order_id) === String(orderId)
                )
                if (transaksi) {
                  transaksiData[orderId] = transaksi
                }
              })
            }
          } catch (e) {
            console.error('Error loading transaksi:', e)
          }
          setTransaksiMap(transaksiData)
        }
      } catch (e) { console.error(e) }
    }
    load()
  }, [])

  const getStatusColor = (status) => {
    switch(status) {
      case 'Selesai': return 'bg-green-100 text-green-800'
      case 'Dikerjakan': return 'bg-blue-100 text-blue-800'
      case 'Menunggu': return 'bg-yellow-100 text-yellow-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getPaymentStatus = (orderId) => {
    const transaksi = transaksiMap[orderId]
    if (!transaksi) return null
    return transaksi.status_pembayaran || transaksi.status
  }

  const getPaymentStatusColor = (status) => {
    switch (status) {
      case 'Lunas': return 'bg-green-100 text-green-800'
      case 'Menunggu': return 'bg-yellow-100 text-yellow-800'
      case 'Pending': return 'bg-yellow-100 text-yellow-800'
      case 'Sebagian': return 'bg-yellow-100 text-yellow-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const loadOrderItems = async (orderId) => {
    if (!orderId) return []
    if (orderItemsCache[orderId]) return orderItemsCache[orderId]
    try {
      const res = await orderDetailAPI.getByOrderId(orderId)
      if (Array.isArray(res)) {
        // Map items to include satuan from layanan_id (same as KaryawanOrder)
        const mappedItems = res.map(item => ({
          ...item,
          layanan: item.layanan_id?.nama_layanan || item.nama_layanan || item.nama || item.layanan || '',
          satuan: item.layanan_id?.satuan || item.satuan || 'kg',
          jumlah: item.jumlah || item.qty || 0,
          subtotal: item.subtotal || item.harga_total || 0
        }))
        setOrderItemsCache(prev => ({ ...prev, [orderId]: mappedItems }))
        return mappedItems
      }
    } catch (e) { console.error(e) }
    return []
  }



  return (
    <div className="min-h-screen bg-gray-50 font-poppins">
      <AdminSidebar collapsed={collapsed} onClose={() => setCollapsed(true)} />

      <div className={`transition-all ${collapsed ? 'md:ml-20' : 'md:ml-64'} ml-0`}>
        <Topbar collapsed={collapsed} toggleCollapse={() => setCollapsed(!collapsed)} />

        <main className="p-6">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-800">Manajemen Order</h1>
              <p className="text-gray-500 mt-1">Lihat dan kelola semua orderan pelanggan</p>
            </div>
          </div>

          {/* Search Bar */}
          <div className="mb-6">
            <input
              type="text"
              placeholder="Cari nomor order atau nama pelanggan..."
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
                    <th className="px-6 py-4 text-left text-sm font-semibold">No. Order</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Pelanggan</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Tanggal</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Status Order</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Status Pembayaran</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Total</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map((order, idx) => (
                    <React.Fragment key={order._id || order.id}>
                      <tr className={`border-t hover:bg-gray-50 ${idx % 2 === 0 ? 'bg-gray-50' : ''}`}>
                        <td className="px-6 py-4 text-sm font-semibold text-gray-800">{String(order._id || order.id).slice(-6)}</td>
                        <td className="px-6 py-4 text-sm text-gray-800 font-medium">
                          {order.pelanggan_id ? (order.pelanggan_id.username || order.pelanggan_id.nama || '-') : '-'}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600">{order.tanggal_order ? new Date(order.tanggal_order).toLocaleDateString('id-ID') : '-'}</td>
                        <td className="px-6 py-4 text-sm">
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(order.status_order || order.status)}`}>
                            {order.status_order || order.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm">
                          {getPaymentStatus(order._id || order.id) ? (
                            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getPaymentStatusColor(getPaymentStatus(order._id || order.id))}`}>
                              {getPaymentStatus(order._id || order.id)}
                            </span>
                          ) : (
                            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-800">
                              Belum Bayar
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-sm font-semibold text-gray-800">
                          Rp {(order.total_order || order.total || 0).toLocaleString('id-ID')}
                        </td>
                        <td className="px-6 py-4 text-sm space-x-2">
                          <button
                            onClick={async () => {
                              const id = (order._id || order.id)
                              if (expandedRow === id) return setExpandedRow(null)
                              await loadOrderItems(id)
                              setExpandedRow(id)
                            }}
                            className="inline-flex items-center gap-2 px-3 py-2 bg-indigo-500 text-white rounded-lg shadow-md hover:shadow-lg hover:bg-indigo-600 transition font-medium text-xs"
                          >
                            {expandedRow === (order._id || order.id) ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                            Item
                          </button>
                          <button
                            onClick={() => handleView(order)}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg shadow-md hover:shadow-lg hover:bg-blue-600 transition font-medium"
                          >
                            <Eye size={16} />
                            <span className="hidden sm:inline">Lihat</span>
                          </button>

                        </td>
                      </tr>
                      {/* Expanded Order Items Row */}
                      {expandedRow === (order._id || order.id) && (
                        <tr className={`border-t ${idx % 2 === 0 ? 'bg-blue-50' : 'bg-blue-100'}`}>
                          <td colSpan="7" className="px-6 py-4">
                            <div className="space-y-3">
                              <h4 className="font-bold text-gray-800">Detail Item Order:</h4>
                              <div className="space-y-2">
                                {(orderItemsCache[order._id || order.id] || order.items || []).map((item) => (
                                  <div
                                    key={item._id || item.id}
                                    className="flex justify-between items-center bg-white p-3 rounded-lg border border-gray-200"
                                  >
                                    <div>
                                      <p className="font-semibold text-gray-800">{item.layanan}</p>
                                      <p className="text-sm text-gray-600">
                                        {item.jumlah} {item.satuan}
                                      </p>
                                    </div>
                                    <p className="font-bold text-[#315E8A]">
                                      Rp {item.subtotal.toLocaleString('id-ID')}
                                    </p>
                                  </div>
                                ))}
                              </div>
                              <div className="flex justify-end border-t pt-2">
                                <div className="text-right">
                                  <p className="text-sm text-gray-600">Total:</p>
                                  <p className="text-xl font-bold text-[#315E8A]">
                                    Rp {(order.total_order || order.total || 0).toLocaleString('id-ID')}
                                  </p>
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Cards - Mobile */}
          <div className="md:hidden space-y-4">
            {filteredOrders.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map((order) => (
              <div key={order._id || order.id} className="bg-white rounded-lg shadow-md overflow-hidden border-l-4 border-[#315E8A]">
                <div className="p-4">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="font-bold text-gray-800">{String(order._id || order.id).slice(-6)}</h3>
                      <p className="text-sm text-gray-600 font-medium">
                        {order.pelanggan_id ? (order.pelanggan_id.username || order.pelanggan_id.nama || '-') : '-'}
                      </p>
                    </div>
                    <span className={`px-2 py-1 rounded text-xs font-semibold ${getStatusColor(order.status_order || order.status)}`}>
                      {order.status_order || order.status}
                    </span>
                  </div>
                  <div className="space-y-2 text-sm mb-3">
                    <p className="text-gray-600">Tanggal: {order.tanggal_order ? new Date(order.tanggal_order).toLocaleDateString('id-ID') : '-'}</p>
                    <div className="flex items-center gap-2">
                      <p className="text-gray-600">Status Pembayaran:</p>
                      {getPaymentStatus(order._id || order.id) ? (
                        <span className={`px-2 py-1 rounded text-xs font-semibold ${getPaymentStatusColor(getPaymentStatus(order._id || order.id))}`}>
                          {getPaymentStatus(order._id || order.id)}
                        </span>
                      ) : (
                        <span className="px-2 py-1 rounded text-xs font-semibold bg-gray-100 text-gray-800">
                          Belum Bayar
                        </span>
                      )}
                    </div>
                    <p className="font-semibold text-gray-800">Rp {(order.total_order || order.total || 0).toLocaleString('id-ID')}</p>
                  </div>
                  
                  {/* Item Expansion */}
                  <button
                    onClick={async () => {
                      const id = (order._id || order.id)
                      if (expandedRow === id) return setExpandedRow(null)
                      await loadOrderItems(id)
                      setExpandedRow(id)
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 bg-indigo-100 text-indigo-700 rounded-lg mb-3 font-medium text-sm"
                  >
                    <span>Lihat Item ({(order.items || orderItemsCache[order._id || order.id] || []).length})</span>
                    {expandedRow === (order._id || order.id) ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </button>

                  {expandedRow === (order._id || order.id) && (
                    <div className="space-y-2 mb-3 bg-blue-50 p-3 rounded-lg">
                      {(orderItemsCache[order._id || order.id] || order.items || []).map((item) => (
                        <div key={item._id || item.id} className="flex justify-between items-center pb-2 border-b last:border-0">
                          <div>
                            <p className="font-semibold text-gray-800 text-sm">{item.layanan}</p>
                            <p className="text-xs text-gray-600">
                              {item.jumlah} {item.satuan}
                            </p>
                          </div>
                          <p className="font-bold text-indigo-600 text-sm">
                            Rp {item.subtotal.toLocaleString('id-ID')}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="space-x-2">
                    <button
                      onClick={() => handleView(order)}
                      className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-2 bg-blue-500 text-white rounded-lg shadow-md hover:shadow-lg hover:bg-blue-600 transition text-xs font-medium"
                    >
                      <Eye size={14} />
                      Lihat
                    </button>

                  </div>
                </div>
              </div>
            ))}
          </div>
            <Pagination totalItems={filteredOrders.length} itemsPerPage={itemsPerPage} currentPage={currentPage} setCurrentPage={setCurrentPage} />

          {filteredOrders.length === 0 && (
            <div className="bg-white rounded-lg p-8 text-center">
              <p className="text-gray-500">Tidak ada order ditemukan</p>
            </div>
          )}
        </main>
      </div>




      {/* Detail Modal */}
      {showModal && selectedOrder && (
        <div className="fixed inset-0 backdrop-blur-sm bg-black/20 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold text-gray-800">Detail Order</h2>
              <button onClick={() => setShowModal(false)}>
                <X size={24} />
              </button>
            </div>

              <div className="space-y-3 text-gray-700">
              <div>
                <p className="text-xs text-gray-500 font-semibold">No. Order</p>
                <p className="font-semibold">{String(selectedOrder._id || selectedOrder.id).slice(-6)}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 font-semibold">Pelanggan</p>
                <p className="font-semibold">
                  {selectedOrder.pelanggan_id ? (selectedOrder.pelanggan_id.username || selectedOrder.pelanggan_id.nama || '-') : '-'}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500 font-semibold">Tanggal</p>
                <p className="font-semibold">{selectedOrder.tanggal_order ? new Date(selectedOrder.tanggal_order).toLocaleDateString('id-ID') : '-'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 font-semibold">Status</p>
                <span className={`inline-block px-3 py-1 rounded text-xs font-semibold ${getStatusColor(selectedOrder.status_order || selectedOrder.status)}`}>
                  {selectedOrder.status_order || selectedOrder.status}
                </span>
              </div>
              <div className="border-t pt-3">
                <p className="text-xs text-gray-500 font-semibold mb-2">Item Order:</p>
                <div className="space-y-2">
                  {(orderItemsCache[selectedOrder._id || selectedOrder.id] || selectedOrder.items || []).map((item) => (
                    <div key={item._id || item.id} className="flex justify-between items-center bg-gray-50 p-2 rounded text-sm">
                      <div>
                        <p className="font-medium text-gray-800">{item.layanan}</p>
                        <p className="text-xs text-gray-600">
                          {item.jumlah} {item.satuan}
                        </p>
                      </div>
                      <p className="font-semibold text-[#315E8A]">
                        Rp {item.subtotal.toLocaleString('id-ID')}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
              <div className="border-t pt-3">
                <p className="text-xs text-gray-500 font-semibold">Total</p>
                <p className="text-2xl font-bold text-[#315E8A]">
                  Rp {(selectedOrder.total_order || selectedOrder.total || 0).toLocaleString('id-ID')}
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
