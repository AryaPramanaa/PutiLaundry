import React, { useState, useEffect } from 'react'
import { Eye, CreditCard } from 'lucide-react'
import PelangganSidebar from '../components/PelangganSidebar'
import Topbar from '../components/Topbar'
import Pagination from '../components/Pagination'
import { transaksiAPI, orderAPI, paymentAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'

export default function PelangganTransaksi() {
  const [collapsed, setCollapsed] = useState(() => (typeof window !== 'undefined' && window.innerWidth < 768) ? true : false)
  const [transaksi, setTransaksi] = useState([])
  const [loadingPayment, setLoadingPayment] = useState(null)
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 10
  
  const { user } = useAuth()

  const getStatusColor = (s) => {
    switch (s) {
      case 'Lunas': return 'bg-green-100 text-green-800'
      case 'Menunggu': return 'bg-yellow-100 text-yellow-800'
      case 'Pending': return 'bg-yellow-100 text-yellow-800'
      case 'Sebagian': return 'bg-yellow-100 text-yellow-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const loadTransaksi = async () => {
    try {
      const res = await transaksiAPI.getAll()
      if (Array.isArray(res)) {
        const withOrders = await Promise.all(res.map(async (t) => {
          try {
            const order = t.order_id && (t.order_id._id || t.order_id) ? (t.order_id._id ? t.order_id : (await orderAPI.getById(t.order_id))) : null
            if (order && order._id) {
              // Normalize pelanggan_id to be an id string for easy comparison
              if (order.pelanggan_id && typeof order.pelanggan_id === 'object' && order.pelanggan_id._id) {
                order.pelanggan_id = order.pelanggan_id._id
              }
              t.order_id = order
            }
          } catch (e) { /* ignore */ }
          return t
        }))
        // filter only transactions belonging to logged in pelanggan (if user exists)
        const myTransaksi = user ? withOrders.filter(t => t.order_id && String(t.order_id.pelanggan_id) === String(user._id)) : withOrders
        // Normalize status labels (Pending -> Menunggu) for consistent UI
        const normalized = myTransaksi.map(t => ({ ...t, status_pembayaran: t.status_pembayaran === 'Pending' ? 'Menunggu' : t.status_pembayaran }))
        setTransaksi(normalized)
      }
    } catch (e) { console.error(e) }
  }

  useEffect(() => {
    loadTransaksi()
  }, [user])

  // reset page if transaksi length changes and current page becomes out of range
  useEffect(() => {
    const totalPages = Math.max(1, Math.ceil(transaksi.length / itemsPerPage))
    if (currentPage > totalPages) setCurrentPage(1)
  }, [transaksi.length])

  const displayedTransaksi = transaksi.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)

  // Handle Midtrans callback from URL query parameters
  useEffect(() => {
    const handleMidtransCallback = async () => {
      const urlParams = new URLSearchParams(window.location.search)
      const orderId = urlParams.get('order_id')
      const statusCode = urlParams.get('status_code')
      const transactionStatus = urlParams.get('transaction_status')

      if (orderId && statusCode) {
        try {
          console.log('Midtrans callback detected:', { orderId, statusCode, transactionStatus })
          
          // Find transaksi by midtrans_order_id
          let transaksi = null
          try {
            const allTransaksi = await transaksiAPI.getAll()
            transaksi = Array.isArray(allTransaksi) 
              ? allTransaksi.find(t => t.midtrans_order_id === orderId)
              : null
          } catch (e) {
            console.error('Error loading transaksi:', e)
          }

          if (transaksi) {
            // Check payment status from backend using order_id as query parameter
            try {
              const transaksiId = transaksi._id || transaksi.id
              const statusResult = await paymentAPI.checkStatus(transaksiId, orderId)
              console.log('Payment status checked:', statusResult)
              
              // Wait a bit for database to update
              await new Promise(resolve => setTimeout(resolve, 500))
            } catch (e) {
              console.error('Error checking payment status:', e)
              // If checkStatus fails, still reload to show current status
            }

            // Reload transaksi to get updated status
            await loadTransaksi()

            // Show appropriate message based on status
            if (transactionStatus === 'settlement' || statusCode === '200') {
              alert('✅ Pembayaran berhasil! Status transaksi telah diperbarui.')
            } else if (transactionStatus === 'pending' || statusCode === '201') {
              alert('⏳ Pembayaran sedang diproses. Status akan diperbarui otomatis setelah pembayaran selesai.')
            } else if (transactionStatus === 'cancel' || transactionStatus === 'deny') {
              alert('❌ Pembayaran dibatalkan atau ditolak.')
            } else {
              alert('ℹ️ Status pembayaran: ' + (transactionStatus || 'Unknown'))
            }
          } else {
            console.warn('Transaksi tidak ditemukan untuk order_id:', orderId)
            alert('⚠️ Transaksi tidak ditemukan. Silakan refresh halaman.')
          }

          // Remove query parameters from URL
          window.history.replaceState({}, document.title, window.location.pathname)
        } catch (error) {
          console.error('Error handling Midtrans callback:', error)
          alert('Terjadi kesalahan saat memproses callback pembayaran. Silakan refresh halaman.')
        }
      }
    }

    handleMidtransCallback()
  }, [])

  // Load Midtrans Snap script
  useEffect(() => {
    // Check if script already exists
    if (document.querySelector('script[src*="midtrans.com/snap"]')) {
      return
    }

    const script = document.createElement('script')
    // Use sandbox for development, production URL will be set via env
    const isProduction = import.meta.env.VITE_MIDTRANS_IS_PRODUCTION === 'true'
    script.src = isProduction 
      ? 'https://app.midtrans.com/snap/snap.js'
      : 'https://app.sandbox.midtrans.com/snap/snap.js'
    
    const clientKey = import.meta.env.VITE_MIDTRANS_CLIENT_KEY || ''
    if (clientKey) {
      script.setAttribute('data-client-key', clientKey)
    }
    
    script.async = true
    script.id = 'midtrans-snap-script'
    document.body.appendChild(script)

    return () => {
      const existingScript = document.getElementById('midtrans-snap-script')
      if (existingScript) {
        document.body.removeChild(existingScript)
      }
    }
  }, [])

  const handlePayment = async (transaksiId) => {
    try {
      setLoadingPayment(transaksiId)
      
      // Ensure Midtrans Snap script is loaded and ready
      const ensureSnapReady = async () => {
        // Check if snap is already available
        if (window.snap) {
          return window.snap
        }

        // Check if script exists
        let script = document.querySelector('script[src*="midtrans.com/snap"]')
        
        if (!script) {
          // Create and load script
          script = document.createElement('script')
          const isProduction = import.meta.env.VITE_MIDTRANS_IS_PRODUCTION === 'true'
          script.src = isProduction 
            ? 'https://app.midtrans.com/snap/snap.js'
            : 'https://app.sandbox.midtrans.com/snap/snap.js'
          
          const clientKey = import.meta.env.VITE_MIDTRANS_CLIENT_KEY || ''
          if (clientKey) {
            script.setAttribute('data-client-key', clientKey)
          }
          
          script.async = true
          script.id = 'midtrans-snap-script'
          document.body.appendChild(script)
        }

        // Wait for snap to be available (max 10 seconds)
        for (let i = 0; i < 100; i++) {
          await new Promise(resolve => setTimeout(resolve, 100))
          if (window.snap) {
            return window.snap
          }
        }
        
        throw new Error('Midtrans Snap tidak dapat dimuat. Pastikan client key sudah dikonfigurasi.')
      }
      
      // Wait for snap to be ready
      const snapAvailable = await ensureSnapReady()
      
      // Create payment token
      const paymentData = await paymentAPI.create(transaksiId)
      
      if (!paymentData.token) {
        alert('Gagal membuat token pembayaran. Silakan coba lagi.')
        return
      }
      
      // Open Midtrans Snap popup seamless (embedded popup)
      snapAvailable.pay(paymentData.token, {
        onSuccess: async (result) => {
          console.log('Payment success:', result)
          
          // Update payment status
          try {
            await paymentAPI.checkStatus(transaksiId)
          } catch (e) {
            console.error('Error checking status:', e)
          }
          
          // Reload transaksi data
          await loadTransaksi()
          
          // Show success message after popup closes
          setTimeout(() => {
            alert('✅ Pembayaran berhasil! Status transaksi telah diperbarui.')
          }, 500)
        },
        onPending: async (result) => {
          console.log('Payment pending:', result)
          
          // Update payment status
          try {
            await paymentAPI.checkStatus(transaksiId)
          } catch (e) {
            console.error('Error checking status:', e)
          }
          
          // Reload transaksi data
          await loadTransaksi()
          
          // Show pending message after popup closes
          setTimeout(() => {
            alert('⏳ Pembayaran sedang diproses. Status akan diperbarui otomatis setelah pembayaran selesai.')
          }, 500)
        },
        onError: (result) => {
          console.error('Payment error:', result)
          alert('❌ Terjadi kesalahan saat memproses pembayaran. Silakan coba lagi.')
        },
        onClose: () => {
          console.log('Payment popup closed')
          // Reload to check if payment was completed
          loadTransaksi()
        }
      })
    } catch (error) {
      console.error('Error processing payment:', error)
      const errorMessage = error.message || 'Terjadi kesalahan'
      
      if (errorMessage.includes('tidak dapat dimuat') || errorMessage.includes('client key')) {
        alert('Gagal memuat halaman pembayaran. Pastikan Midtrans client key sudah dikonfigurasi di file .env')
      } else {
        alert('Gagal memproses pembayaran: ' + errorMessage)
      }
    } finally {
      setLoadingPayment(null)
    }
  }

  const canPay = (status) => {
    return status === 'Pending' || status === 'Menunggu' || status === 'Sebagian'
  }

  

  return (
    <div className="min-h-screen bg-gray-50 font-poppins">
      <PelangganSidebar collapsed={collapsed} onClose={() => setCollapsed(true)} />

      <div className={`transition-all ${collapsed ? 'md:ml-20' : 'md:ml-64'} ml-0`}>
        <Topbar collapsed={collapsed} toggleCollapse={() => setCollapsed(!collapsed)} />

        <main className="p-6">
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-gray-800">Riwayat Transaksi</h1>
            <p className="text-gray-500 mt-1">Catatan pembayaran dan status</p>
          </div>

          <div className="bg-white rounded-xl shadow-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-[#315E8A] text-white">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-semibold">No. Transaksi</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">No. Order</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Tanggal</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Jumlah</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Status Pembayaran</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {displayedTransaksi.map((t, idx) => (
                    <tr key={t._id || t.id} className={`border-t hover:bg-gray-50 ${idx % 2 === 0 ? 'bg-gray-50' : ''}`}>
                      <td className="px-6 py-4 text-sm font-semibold text-gray-800">{t._id || t.id}</td>
                      <td className="px-6 py-4 text-sm text-gray-800">{(t.order_id && (t.order_id._id || t.order_id)) ? String(t.order_id._id || t.order_id).slice(-6) : '-'}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{t.tanggal_transaksi ? new Date(t.tanggal_transaksi).toLocaleDateString('id-ID') : '-'}</td>
                      <td className="px-6 py-4 text-sm font-semibold text-gray-800">Rp {(t.jumlah_bayar || t.jumlah || 0).toLocaleString('id-ID')}</td>
                      <td className="px-6 py-4 text-sm"><span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(t.status_pembayaran || t.status)}`}>{t.status_pembayaran || t.status}</span></td>
                      <td className="px-6 py-4 text-sm">
                        <div className="flex items-center gap-2 flex-wrap">
                          {canPay(t.status_pembayaran || t.status) ? (
                            <>
                              <button 
                                onClick={() => handlePayment(t._id || t.id)}
                                disabled={loadingPayment === (t._id || t.id)}
                                className="inline-flex items-center gap-2 px-4 py-2 bg-[#315E8A] text-white rounded-lg shadow-md hover:shadow-lg hover:bg-[#2b5577] transition font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                <CreditCard size={16} />
                                {loadingPayment === (t._id || t.id) ? 'Memproses...' : 'Bayar'}
                              </button>
                            </>
                          ) : (
                            <>
                              <button className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg shadow-md hover:shadow-lg hover:bg-blue-600 transition font-medium"><Eye size={16} />Lihat</button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination totalItems={transaksi.length} itemsPerPage={itemsPerPage} currentPage={currentPage} setCurrentPage={setCurrentPage} />
          </div>
        </main>
      </div>
    </div>
  )
}
