import React, { useState, useEffect } from 'react'
import { TrendingUp, ShoppingCart, Users, AlertCircle, Clock } from 'lucide-react'
import { orderAPI, userAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'
import KaryawanSidebar from '../components/KaryawanSidebar'
import Topbar from '../components/Topbar'
import Pagination from '../components/Pagination'

export default function KaryawanDashboard() {
  const [collapsed, setCollapsed] = useState(() => (typeof window !== 'undefined' && window.innerWidth < 768) ? true : false)
  const { user } = useAuth()
  const [orders, setOrders] = useState([])
  const [customersCount, setCustomersCount] = useState(0)
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 10

  useEffect(() => {
    const totalPages = Math.max(1, Math.ceil(orders.length / itemsPerPage))
    if (currentPage > totalPages) setCurrentPage(1)
  }, [orders.length])

  const stats = [
    {
      title: 'Total Order',
      value: orders.length,
      icon: ShoppingCart,
      color: 'bg-blue-100 text-blue-600',
      bgColor: 'bg-blue-50',
    },
    {
      title: 'Pelanggan',
      value: customersCount,
      icon: Users,
      color: 'bg-indigo-100 text-indigo-600',
      bgColor: 'bg-indigo-50',
    },
    {
      title: 'Order Selesai',
      value: orders.filter(o => (o.status_order || o.status) === 'Selesai').length,
      icon: TrendingUp,
      color: 'bg-green-100 text-green-600',
      bgColor: 'bg-green-50',
    },
    {
      title: 'Dikerjakan',
      value: orders.filter(o => (o.status_order || o.status) === 'Dikerjakan').length,
      icon: AlertCircle,
      color: 'bg-blue-100 text-blue-600',
      bgColor: 'bg-blue-50',
    },
    {
      title: 'Menunggu',
      value: orders.filter(o => (o.status_order || o.status) === 'Menunggu').length,
      icon: Clock,
      color: 'bg-yellow-100 text-yellow-600',
      bgColor: 'bg-yellow-50',
    },
  ]

  const recentOrders = orders

  useEffect(() => {
    const load = async () => {
      try {
        const res = await orderAPI.getAll()
        if (Array.isArray(res)) {
          // Show all orders to karyawan (include orders from any pelanggan)
          setOrders(res)

          // Count unique customers across all orders
          const customerSet = new Set(res.map(o => {
            if (!o.pelanggan_id) return ''
            return String(o.pelanggan_id._id || o.pelanggan_id)
          }).filter(id => id !== ''))
          setCustomersCount(customerSet.size)
        } else {
          setOrders([])
          setCustomersCount(0)
        }
      } catch (e) {
        console.error('Error loading dashboard data:', e)
        setOrders([])
        setCustomersCount(0)
      }
    }
    if (user) {
      load()
    }
  }, [user])

  const getStatusColor = (status) => {
    switch (status) {
      case 'Selesai':
        return 'bg-green-100 text-green-800'
      case 'Dikerjakan':
        return 'bg-blue-100 text-blue-800'
      case 'Menunggu':
        return 'bg-yellow-100 text-yellow-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 font-poppins">
      <KaryawanSidebar collapsed={collapsed} onClose={() => setCollapsed(true)} />

      <div className={`transition-all ${collapsed ? 'md:ml-20' : 'md:ml-64'} ml-0`}>
        <Topbar collapsed={collapsed} toggleCollapse={() => setCollapsed(!collapsed)} />

        <main className="p-6">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-800">Dashboard Karyawan</h1>
            <p className="text-gray-500 mt-1">Kelola order dan data pelanggan</p>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {stats.map((stat, idx) => (
              <div key={idx} className={`${stat.bgColor} rounded-lg p-6 border border-gray-200`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-gray-600 font-semibold mb-2">{stat.title}</p>
                    <p className="text-3xl font-bold text-gray-800">{stat.value}</p>
                  </div>
                  <div className={`${stat.color} p-3 rounded-lg`}>
                    <stat.icon size={24} />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Recent Orders */}
          <div className="bg-white rounded-xl shadow-md overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-xl font-bold text-gray-800">Order Terbaru</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-[#315E8A] text-white">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-semibold">No. Order</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Pelanggan</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Tanggal</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Status Order</th>
                  </tr>
                </thead>
                  
                <tbody>
                  {recentOrders.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map((order, idx) => (
                    <tr key={order._id || order.id} className={`border-t hover:bg-gray-50 ${idx % 2 === 0 ? 'bg-gray-50' : ''}`}>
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
                    </tr>
                  ))}
                  {recentOrders.length === 0 && (
                    <tr>
                      <td colSpan="4" className="px-6 py-4 text-center text-gray-500">Tidak ada order</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <Pagination totalItems={recentOrders.length} itemsPerPage={itemsPerPage} currentPage={currentPage} setCurrentPage={setCurrentPage} />
          </div>
        </main>
      </div>
    </div>
  )
}
