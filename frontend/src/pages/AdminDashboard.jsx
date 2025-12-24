import React, { useState, useEffect } from 'react'
import { TrendingUp, Users, ShoppingCart, DollarSign, AlertCircle } from 'lucide-react'
import { orderAPI, transaksiAPI, layananAPI, userAPI } from '../services/api'
import AdminSidebar from '../components/AdminSidebar'
import Topbar from '../components/Topbar'
import Pagination from '../components/Pagination'

export default function AdminDashboard() {
  const [collapsed, setCollapsed] = useState(() => (typeof window !== 'undefined' && window.innerWidth < 768) ? true : false)

  // Dashboard data - load from API
  const [orders, setOrders] = useState([])
  const [transaksi, setTransaksi] = useState([])
  const [usersCount, setUsersCount] = useState(0)
  const [layananCount, setLayananCount] = useState(0)
  const [currentPageOrders, setCurrentPageOrders] = useState(1)
  const [currentPageTrx, setCurrentPageTrx] = useState(1)
  const itemsPerPage = 10

  useEffect(() => {
    const totalPages = Math.max(1, Math.ceil(orders.length / itemsPerPage))
    if (currentPageOrders > totalPages) setCurrentPageOrders(1)
  }, [orders.length])

  useEffect(() => {
    const totalPages = Math.max(1, Math.ceil(transaksi.length / itemsPerPage))
    if (currentPageTrx > totalPages) setCurrentPageTrx(1)
  }, [transaksi.length])

  const totalOrders = orders.length
  const ordersInProgress = orders.filter(o => (o.status_order === 'Dikerjakan' || o.status === 'Dikerjakan')).length
  const ordersWaiting = orders.filter(o => (o.status_order === 'Menunggu' || o.status === 'Menunggu')).length
  const completedOrders = orders.filter(o => o.status_order === 'Selesai' || o.status === 'Selesai').length
  
  // Calculate today's revenue from completed orders
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const todayOrders = orders.filter(o => {
    const orderDate = new Date(o.tanggal_order || o.createdAt)
    orderDate.setHours(0, 0, 0, 0)
    return orderDate.getTime() === today.getTime() && (o.status_order === 'Selesai' || o.status === 'Selesai')
  })
  const todayRevenue = todayOrders.reduce((sum, o) => sum + (o.total_order || 0), 0)
  
  // Total revenue from all paid transactions
  const totalRevenue = transaksi
    .filter(t => (t.status_pembayaran || t.status) === 'Lunas')
    .reduce((sum, t) => sum + (t.jumlah_bayar || 0), 0)
  
  // Pending payment
  const pendingPayment = transaksi
    .filter(t => (t.status_pembayaran || t.status) === 'Pending' || (t.status_pembayaran || t.status) === 'Menunggu')
    .reduce((sum, t) => sum + (t.jumlah_bayar || 0), 0)

  const getStatusColor = (status) => {
    switch(status) {
      case 'Selesai': return 'bg-green-100 text-green-800'
      case 'Dikerjakan': return 'bg-blue-100 text-blue-800'
      case 'Menunggu': return 'bg-yellow-100 text-yellow-800'
      case 'Lunas': return 'bg-green-100 text-green-800'
      case 'Pending': return 'bg-yellow-100 text-yellow-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  useEffect(() => {
    const load = async () => {
      try {
        const [ordersRes, transaksiRes, layananRes, usersRes] = await Promise.all([
          orderAPI.getAll(),
          transaksiAPI.getAll(),
          layananAPI.getAll(),
          userAPI.getAll(),
        ])
        
        // Handle orders
        if (Array.isArray(ordersRes)) {
          setOrders(ordersRes)
        } else if (ordersRes && Array.isArray(ordersRes.orders)) {
          setOrders(ordersRes.orders)
        } else {
          setOrders([])
        }
        
        // Handle transaksi
        if (Array.isArray(transaksiRes)) {
          setTransaksi(transaksiRes)
        } else if (transaksiRes && Array.isArray(transaksiRes.transaksi)) {
          setTransaksi(transaksiRes.transaksi)
        } else {
          setTransaksi([])
        }
        
        // Handle layanan
        if (Array.isArray(layananRes)) {
          setLayananCount(layananRes.length)
        } else if (layananRes && Array.isArray(layananRes.layanan)) {
          setLayananCount(layananRes.layanan.length)
        } else {
          setLayananCount(0)
        }
        
        // Handle users
        if (Array.isArray(usersRes)) {
          setUsersCount(usersRes.length)
        } else if (usersRes && Array.isArray(usersRes.users)) {
          setUsersCount(usersRes.users.length)
        } else {
          setUsersCount(0)
        }
      } catch (e) {
        console.error('Error loading dashboard data:', e)
        setOrders([])
        setTransaksi([])
        setLayananCount(0)
        setUsersCount(0)
      }
    }
    load()
  }, [])

  return (
    <div className="min-h-screen bg-gray-50 font-poppins">
      <AdminSidebar collapsed={collapsed} onClose={() => setCollapsed(true)} />

      <div className={`transition-all ${collapsed ? 'md:ml-20' : 'md:ml-64'} ml-0`}>
        <Topbar collapsed={collapsed} toggleCollapse={() => setCollapsed(!collapsed)} />

        <main className="p-6">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-4xl font-bold text-gray-800">Dashboard Admin</h1>
            <p className="text-gray-500 mt-1">Selamat datang kembali! Berikut ringkasan bisnis Anda hari ini.</p>
          </div>

          {/* Main Stats Cards */}
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {/* Total Orders */}
            <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-[#315E8A]">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs text-gray-500 font-semibold uppercase">Total Order</p>
                  <p className="text-3xl font-bold text-gray-800 mt-2">{totalOrders}</p>
                  <p className="text-xs text-gray-500 mt-2">Semua order masuk</p>
                </div>
                <div className="bg-blue-100 p-3 rounded-lg">
                  <ShoppingCart className="text-[#315E8A]" size={24} />
                </div>
              </div>
            </div>

            {/* In Progress Orders */}
            <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-blue-500">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs text-gray-500 font-semibold uppercase">Sedang Dikerjakan</p>
                  <p className="text-3xl font-bold text-blue-600 mt-2">{ordersInProgress}</p>
                  <p className="text-xs text-gray-500 mt-2">Order dalam pengerjaan</p>
                </div>
                <div className="bg-blue-100 p-3 rounded-lg">
                  <AlertCircle className="text-blue-500" size={24} />
                </div>
              </div>
            </div>

            {/* Completed Orders */}
            <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-green-500">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs text-gray-500 font-semibold uppercase">Selesai</p>
                  <p className="text-3xl font-bold text-green-600 mt-2">{completedOrders}</p>
                  <p className="text-xs text-gray-500 mt-2">Order yang diselesaikan</p>
                </div>
                <div className="bg-green-100 p-3 rounded-lg">
                  <TrendingUp className="text-green-500" size={24} />
                </div>
              </div>
            </div>

            {/* Weekly Revenue */}
            <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-purple-500">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs text-gray-500 font-semibold uppercase">Pendapatan Hari Ini</p>
                  <p className="text-2xl font-bold text-purple-600 mt-2">
                    Rp {todayRevenue.toLocaleString('id-ID')}
                  </p>
                  <p className="text-xs text-gray-500 mt-2">Dari order selesai hari ini</p>
                </div>
                <div className="bg-purple-100 p-3 rounded-lg">
                  <DollarSign className="text-purple-500" size={24} />
                </div>
              </div>
            </div>
          </section>

          {/* Secondary Stats */}
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
            {/* Users */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-800">Total User</h3>
                <Users className="text-[#315E8A]" size={24} />
              </div>
              <p className="text-4xl font-bold text-[#315E8A]">{usersCount}</p>
              <p className="text-sm text-gray-500 mt-2">Karyawan + Pelanggan aktif</p>
            </div>

            {/* Services */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-800">Layanan</h3>
                <ShoppingCart className="text-green-500" size={24} />
              </div>
              <p className="text-4xl font-bold text-green-600">{layananCount}</p>
              <p className="text-sm text-gray-500 mt-2">Jenis layanan tersedia</p>
            </div>

            {/* Pending Payment */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-800">Tunggakan</h3>
                <AlertCircle className="text-red-500" size={24} />
              </div>
                <p className="text-4xl font-bold text-red-600">
                Rp {pendingPayment.toLocaleString('id-ID')}
              </p>
              <p className="text-sm text-gray-500 mt-2">Pembayaran menunggu</p>
            </div>
          </section>

          {/* Charts & Tables Section */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Recent Orders */}
            <div className="lg:col-span-2 bg-white rounded-lg shadow-md p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold text-gray-800">Order Terbaru</h2>
                <a href="/admin/order" className="text-[#315E8A] text-sm font-semibold hover:underline">
                  Lihat Semua
                </a>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-3 px-3 font-semibold text-gray-700">No. Order</th>
                      <th className="text-left py-3 px-3 font-semibold text-gray-700">Status</th>
                      <th className="text-left py-3 px-3 font-semibold text-gray-700">Jumlah</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.slice((currentPageOrders - 1) * itemsPerPage, currentPageOrders * itemsPerPage).map((order) => (
                      <tr key={order._id || order.id} className="border-b hover:bg-gray-50">
                        <td className="py-3 px-3 text-gray-800 font-semibold">{String(order._id || order.id).slice(-6)}</td>
                        <td className="py-3 px-3">
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(order.status_order || order.status)}`}>
                            {order.status_order || order.status}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-gray-800 font-semibold">
                          Rp {(order.total_order || 0).toLocaleString('id-ID')}
                        </td>
                      </tr>
                    ))}
                    {orders.length === 0 && (
                      <tr>
                        <td colSpan="3" className="py-3 px-3 text-center text-gray-500">Tidak ada order</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
                <div className="mt-3">
                  <Pagination totalItems={orders.length} itemsPerPage={itemsPerPage} currentPage={currentPageOrders} setCurrentPage={setCurrentPageOrders} />
                </div>
            </div>

            {/* Recent Transactions */}
            <div className="space-y-6">
              <div className="bg-white rounded-lg shadow-md p-6">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-lg font-bold text-gray-800">Transaksi Terbaru</h2>
                  <a href="/admin/transaksi" className="text-[#315E8A] text-xs font-semibold hover:underline">
                    Lihat Semua
                  </a>
                </div>
                <div className="space-y-3">
                  {transaksi.slice((currentPageTrx - 1) * itemsPerPage, currentPageTrx * itemsPerPage).map((trx) => (
                    <div key={trx._id || trx.id} className="flex justify-between items-center py-2 border-b">
                      <div>
                        <p className="text-sm font-semibold text-gray-800">{String(trx._id || trx.id).slice(-6)}</p>
                        <span className={`inline-block mt-1 px-2 py-1 rounded text-xs font-semibold ${getStatusColor(trx.status_pembayaran || trx.status)}`}>
                          {trx.status_pembayaran || trx.status}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-gray-800">
                        Rp {(trx.jumlah_bayar || 0).toLocaleString('id-ID')}
                      </p>
                    </div>
                  ))}
                  {transaksi.length === 0 && (
                    <p className="text-sm text-gray-500 text-center py-2">Tidak ada transaksi</p>
                  )}
                </div>
                <div className="mt-3">
                  <Pagination totalItems={transaksi.length} itemsPerPage={itemsPerPage} currentPage={currentPageTrx} setCurrentPage={setCurrentPageTrx} />
                </div>
              </div>
            </div>
          </section>

          {/* Bottom Stats */}
          <section className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-sm font-semibold text-gray-600 mb-2">TOTAL REVENUE</h3>
              <p className="text-3xl font-bold text-[#315E8A]">
                Rp {totalRevenue.toLocaleString('id-ID')}
              </p>
              <p className="text-xs text-gray-500 mt-2">Dari semua transaksi</p>
            </div>
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-sm font-semibold text-gray-600 mb-2">CONVERSION RATE</h3>
              <p className="text-3xl font-bold text-green-600">
                {totalOrders > 0 ? Math.round((completedOrders / totalOrders) * 100) : 0}%
              </p>
              <p className="text-xs text-gray-500 mt-2">Order yang selesai</p>
            </div>
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-sm font-semibold text-gray-600 mb-2">AVG TRANSACTION</h3>
              <p className="text-3xl font-bold text-purple-600">
                Rp {totalOrders > 0 ? Math.round(todayRevenue / todayOrders.length) : 0}
              </p>
              <p className="text-xs text-gray-500 mt-2">Rata-rata per order hari ini</p>
            </div>
          </section>
        </main>
      </div>
    </div>
  )
}
