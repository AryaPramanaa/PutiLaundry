import React, { useState, useEffect } from 'react'
import { ShoppingCart, CreditCard, Users, Clock } from 'lucide-react'
import { orderAPI, transaksiAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'
import PelangganSidebar from '../components/PelangganSidebar'
import Pagination from '../components/Pagination'
import Topbar from '../components/Topbar'

export default function PelangganDashboard() {
  const [collapsed, setCollapsed] = useState(() => (typeof window !== 'undefined' && window.innerWidth < 768) ? true : false)
  const { user } = useAuth()
  const [orders, setOrders] = useState([])
  const [transaksi, setTransaksi] = useState([])
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 10
  const stats = []

  useEffect(() => {
    const load = async () => {
      try {
        const ordersRes = await orderAPI.getAll()
        if (Array.isArray(ordersRes)) {
          let data = ordersRes
          if (user && user.role === 'pelanggan') {
            const uid = user._id || user.id
            // Filter orders for current pelanggan - same logic as PelangganOrder
            data = data.filter(o => (o.pelanggan_id && ((o.pelanggan_id._id === uid) || (String(o.pelanggan_id) === String(uid)))))
          }
          setOrders(data)
        } else {
          setOrders([])
        }
        
        const transResRaw = await transaksiAPI.getAll()
        if (Array.isArray(transResRaw)) {
          const transRes = await Promise.all(transResRaw.map(async (t) => {
            try {
              if (t.order_id && (t.order_id._id || t.order_id)) {
                if (t.order_id._id) {
                  // Already populated
                  return t
                } else {
                  // Need to populate
                  const order = await orderAPI.getById(t.order_id)
                  if (order && order.order) {
                    t.order_id = order.order
                  } else if (order && order._id) {
                    t.order_id = order
                  }
                }
              }
            } catch (e) { /* ignore */ }
            return t
          }))
          const uid = user?._id || user?.id
          const myTrans = transRes.filter(t => {
            if (!t.order_id) return false
            const orderPelangganId = t.order_id.pelanggan_id?._id || t.order_id.pelanggan_id
            return String(orderPelangganId) === String(uid)
          })
          setTransaksi(myTrans)
        } else {
          setTransaksi([])
        }
      } catch (e) {
        console.error('Error loading dashboard data:', e)
        setOrders([])
        setTransaksi([])
      }
    }
    if (user) {
      load()
    }
  }, [user])

  useEffect(() => {
    const totalPages = Math.max(1, Math.ceil(orders.length / itemsPerPage))
    if (currentPage > totalPages) setCurrentPage(1)
  }, [orders.length])

  const getStatusColor = (s) => {
    switch (s) {
      case 'Selesai': return 'bg-green-100 text-green-800'
      case 'Dikerjakan': return 'bg-blue-100 text-blue-800'
      case 'Menunggu': return 'bg-yellow-100 text-yellow-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 font-poppins">
      <PelangganSidebar collapsed={collapsed} onClose={() => setCollapsed(true)} />

      <div className={`transition-all ${collapsed ? 'md:ml-20' : 'md:ml-64'} ml-0`}>
        <Topbar collapsed={collapsed} toggleCollapse={() => setCollapsed(!collapsed)} />

        <main className="p-6">
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-gray-800">Dashboard Pelanggan</h1>
            <p className="text-gray-500 mt-1">Ringkasan order dan transaksi Anda</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div className={`bg-blue-50 rounded-lg p-6 border border-gray-200`}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500 font-semibold mb-1">Order Saya</p>
                  <p className="text-2xl font-bold text-gray-800">{orders.length}</p>
                </div>
                <div className={`bg-blue-100 p-3 rounded-lg`}>
                  <ShoppingCart size={24} />
                </div>
              </div>
            </div>

            <div className={`bg-yellow-50 rounded-lg p-6 border border-gray-200`}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500 font-semibold mb-1">Menunggu</p>
                  <p className="text-2xl font-bold text-gray-800">{orders.filter(o => (o.status_order || o.status) === 'Menunggu').length}</p>
                </div>
                <div className={`bg-yellow-100 p-3 rounded-lg`}>
                  <Clock size={24} />
                </div>
              </div>
            </div>

            <div className={`bg-blue-50 rounded-lg p-6 border border-gray-200`}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500 font-semibold mb-1">Dikerjakan</p>
                  <p className="text-2xl font-bold text-gray-800">{orders.filter(o => (o.status_order || o.status) === 'Dikerjakan').length}</p>
                </div>
                <div className={`bg-blue-100 p-3 rounded-lg`}>
                  <Clock size={24} />
                </div>
              </div>
            </div>

            <div className={`bg-green-50 rounded-lg p-6 border border-gray-200`}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500 font-semibold mb-1">Selesai</p>
                  <p className="text-2xl font-bold text-gray-800">{orders.filter(o => (o.status_order || o.status) === 'Selesai').length}</p>
                </div>
                <div className={`bg-green-100 p-3 rounded-lg`}>
                  <CreditCard size={24} />
                </div>
              </div>
            </div>

            <div className={`bg-purple-50 rounded-lg p-6 border border-gray-200`}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500 font-semibold mb-1">Total Transaksi</p>
                  <p className="text-2xl font-bold text-gray-800">{transaksi.length}</p>
                </div>
                <div className={`bg-purple-100 p-3 rounded-lg`}>
                  <CreditCard size={24} />
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-md overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-xl font-bold text-gray-800">Order Terbaru</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-[#315E8A] text-white">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-semibold">No. Order</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Tanggal</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Status Order</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map((r, idx) => (
                    <tr key={r._id || r.id} className={`border-t hover:bg-gray-50 ${idx % 2 === 0 ? 'bg-gray-50' : ''}`}>
                      <td className="px-6 py-4 text-sm font-semibold text-gray-800">{String(r._id || r.id).slice(-6)}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{r.tanggal_order ? new Date(r.tanggal_order).toLocaleDateString('id-ID') : '-'}</td>
                      <td className="px-6 py-4 text-sm"><span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(r.status_order || r.status)}`}>{r.status_order || r.status}</span></td>
                    </tr>
                  ))}
                  {orders.length === 0 && (
                    <tr>
                      <td colSpan="3" className="px-6 py-4 text-center text-gray-500">Tidak ada order</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <Pagination totalItems={orders.length} itemsPerPage={itemsPerPage} currentPage={currentPage} setCurrentPage={setCurrentPage} />
          </div>
        </main>
      </div>
    </div>
  )
}
