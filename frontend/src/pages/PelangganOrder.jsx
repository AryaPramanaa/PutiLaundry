import React, { useState, useEffect } from 'react'
import { Trash2, Edit, Plus, X, CreditCard } from 'lucide-react'
import PelangganSidebar from '../components/PelangganSidebar'
import Topbar from '../components/Topbar'
import Pagination from '../components/Pagination'
import ConfirmModal from '../components/ConfirmModal'
import { orderAPI, userAPI, layananAPI, orderDetailAPI, transaksiAPI, paymentAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'

export default function PelangganOrder() {
  const [collapsed, setCollapsed] = useState(() => (typeof window !== 'undefined' && window.innerWidth < 768) ? true : false)
  const [orders, setOrders] = useState([])
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 10
  const [transaksiMap, setTransaksiMap] = useState({}) // Map order_id -> transaksi
  const [loadingPayment, setLoadingPayment] = useState(null)
  const { user } = useAuth()
  const [midtransResult, setMidtransResult] = useState(null)

  const [showModal, setShowModal] = useState(false)
  const [isEdit, setIsEdit] = useState(false)
  const [formData, setFormData] = useState({ 
    tanggal: '', 
    total: 0, 
    status: 'Menunggu',
    items: []
  })
  const [editId, setEditId] = useState(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmTargetId, setConfirmTargetId] = useState(null)
  const [layananList, setLayananList] = useState([])
  const [newItem, setNewItem] = useState({ layananId: '', jumlah: 0, harga: 0, satuan: 'kg', subtotal: 0 })
  const [originalItemIds, setOriginalItemIds] = useState([])
  const [notif, setNotif] = useState(null) // { type: 'success'|'error', message }

  // auto-clear notifications
  useEffect(() => {
    if (!notif) return
    const t = setTimeout(() => setNotif(null), 4000)
    return () => clearTimeout(t)
  }, [notif])

  const handleAdd = () => {
    setFormData({ tanggal: '', total: 0, status: 'Menunggu', items: [] })
    setIsEdit(false)
    setEditId(null)
    setNewItem({ layananId: '', jumlah: 0, harga: 0, satuan: 'kg', subtotal: 0 })
    setShowModal(true)
  }

  useEffect(() => {
    const loadLayanan = async () => {
      try {
        const res = await layananAPI.getAll()
        if (Array.isArray(res)) {
          setLayananList(res)
        }
      } catch (e) {
        console.error('Error loading layanan:', e)
      }
    }
    loadLayanan()
  }, [])

  

  // Load Midtrans Snap script
  useEffect(() => {
    if (document.querySelector('script[src*="midtrans.com/snap"]')) {
      return
    }

    const script = document.createElement('script')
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

  // Handle Midtrans callback from URL query parameters
  useEffect(() => {
    const handleMidtransCallback = async () => {
      const urlParams = new URLSearchParams(window.location.search)
      const orderId = urlParams.get('order_id')
      const statusCode = urlParams.get('status_code')
      const transactionStatus = urlParams.get('transaction_status')

      // Handle when Midtrans redirects with either status_code or transaction_status
      if (orderId && (statusCode || transactionStatus)) {
        try {
          console.log('Midtrans callback detected:', { orderId, statusCode, transactionStatus })
          
          // Find transaksi by midtrans_order_id
          let transaksi = null
          try {
            const allTransaksi = await transaksiAPI.getAll()
            if (Array.isArray(allTransaksi)) {
              transaksi = allTransaksi.find(t => t.midtrans_order_id === orderId)
            }
          } catch (e) {
            console.error('Error loading transaksi:', e)
          }

          if (transaksi) {
            // Check payment status from backend
            try {
              const transaksiId = transaksi._id || transaksi.id
              await paymentAPI.checkStatus(transaksiId, orderId)
              
              // Wait a bit for database to update
              await new Promise(resolve => setTimeout(resolve, 500))
            } catch (e) {
              console.error('Error checking payment status:', e)
            }

            // Prepare a friendly, safe result message to show in-page
            let userMessage = ''
            let resultType = 'info'

            if (transactionStatus === 'settlement' || statusCode === '200') {
              userMessage = 'Pembayaran berhasil — status transaksi telah diperbarui.'
              resultType = 'success'
            } else if (transactionStatus === 'pending' || statusCode === '201') {
              userMessage = 'Pembayaran sedang diproses — status akan diperbarui otomatis.'
              resultType = 'pending'
            } else if (transactionStatus === 'cancel' || transactionStatus === 'deny' || transactionStatus === 'expire') {
              userMessage = 'Pembayaran dibatalkan atau ditolak.'
              resultType = 'error'
            } else {
              userMessage = 'Status pembayaran: ' + (transactionStatus || statusCode || 'Unknown')
              resultType = 'info'
            }

            // Remove query parameters from URL and sanitize path (avoid double slashes)
            const cleanPath = (window.location.pathname || '/').replace(/\/+/g, '/')
            window.history.replaceState({}, document.title, cleanPath)

            // Show an in-page safe result (avoid trusting redirect fully)
            setMidtransResult({ type: resultType, message: userMessage, transactionStatus, statusCode })

            // Do NOT force immediate reload; allow the user to click a button to refresh data
          } else {
            console.warn('Transaksi tidak ditemukan untuk order_id:', orderId)
            const cleanPath = (window.location.pathname || '/').replace(/\/+/g, '/')
            window.history.replaceState({}, document.title, cleanPath)
            setMidtransResult({ type: 'error', message: 'Transaksi tidak ditemukan. Silakan refresh halaman atau hubungi admin.' })
          }
        } catch (error) {
          console.error('Error handling Midtrans callback:', error)
          const cleanPath = (window.location.pathname || '/').replace(/\/+/g, '/')
          window.history.replaceState({}, document.title, cleanPath)
          setMidtransResult({ type: 'error', message: 'Terjadi kesalahan saat memproses callback pembayaran. Silakan coba lagi.' })
        }
      }
    }

    handleMidtransCallback()
  }, [])

  useEffect(() => {
    let mounted = true
    

    // load orders for this pelanggan
    const load = async () => {
      try {
        const res = await orderAPI.getAll()
        if (Array.isArray(res)) {
          let data = res
          if (user && user.role === 'pelanggan') {
            const uid = user._id || user.id
            data = data.filter(o => (o.pelanggan_id && ((o.pelanggan_id._id === uid) || (String(o.pelanggan_id) === String(uid)))))
          }
          setOrders(data)
          setCurrentPage(1)

          // Load transaksi for each order
          const transaksiData = {}
          try {
            const allTransaksi = await transaksiAPI.getAll()
            if (Array.isArray(allTransaksi)) {
              data.forEach(order => {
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
      } catch (e) {}
    }
    load()
    return () => { mounted = false }
  }, [user])

  useEffect(() => {
    const totalPages = Math.max(1, Math.ceil(orders.length / itemsPerPage))
    if (currentPage > totalPages) setCurrentPage(1)
  }, [orders.length])

  const handleEdit = async (o) => {
    if ((o.status_order || o.status) === 'Selesai') return
    const orderId = o._id || o.id
    const pstatus = getPaymentStatus(orderId)
    if (pstatus === 'Lunas') return
    
    // Load order details
    let items = []
    try {
      const details = await orderDetailAPI.getByOrderId(o._id || o.id)
      if (Array.isArray(details)) {
        items = details.map(d => ({
          id: d._id || d.id,
          layananId: d.layanan_id?._id || d.layanan_id,
          layanan: d.layanan_id?.nama_layanan || d.nama_layanan || '',
          jumlah: d.jumlah,
          satuan: d.layanan_id?.satuan || 'kg',
          harga: d.layanan_id?.harga || 0,
          subtotal: d.subtotal
        }))
      }
    } catch (e) {
      console.error('Error loading order details:', e)
    }
    
    setFormData({ 
      tanggal: o.tanggal_order ? o.tanggal_order.split('T')[0] : '', 
      total: o.total_order || 0, 
      status: o.status_order || o.status,
      items
    })
    setOriginalItemIds(items.map(i => i.id))
    setIsEdit(true)
    setEditId(o._id || o.id)
    setShowModal(true)
  }

  const addItemToForm = (e) => {
    if (e) e.preventDefault()
    if (!newItem.layananId) {
      const layananSelect = document.querySelector('select[value="' + newItem.layananId + '"]')
      if (!layananSelect) {
        const select = document.querySelector('select:not([name])')
        if (select) {
          select.setCustomValidity('Pilih layanan terlebih dahulu')
          select.reportValidity()
          select.setCustomValidity('')
        }
      }
      return
    }
    
    const found = layananList.find(l => String(l._id || l.id) === String(newItem.layananId))
    
    const jumlah = newItem.jumlah || 0
    
    if (jumlah <= 0) {
      const jumlahInput = document.querySelector('input[type="number"][data-item-jumlah]')
      if (jumlahInput) {
        jumlahInput.setCustomValidity('Jumlah harus lebih dari 0')
        jumlahInput.reportValidity()
        jumlahInput.setCustomValidity('')
      }
      return
    }
    
    const satuan = found ? (found.satuan || 'kg') : newItem.satuan
    
    const item = {
      id: Date.now(),
      layananId: newItem.layananId,
      layanan: found ? (found.nama_layanan || found.nama) : '',
      jumlah: jumlah,
      satuan: satuan,
      harga: found ? (found.harga || 0) : newItem.harga,
      subtotal: (found ? (found.harga || 0) : newItem.harga) * jumlah
    }
    const updatedItems = [...formData.items, item]
    const total = updatedItems.reduce((s, it) => s + (it.subtotal || 0), 0)
    setFormData({ ...formData, items: updatedItems, total })
    setNewItem({ layananId: '', jumlah: 0, harga: 0, satuan: 'kg', subtotal: 0 })
  }

  const removeItemFromForm = (id) => {
    const updatedItems = formData.items.filter(i => i.id !== id)
    const total = updatedItems.reduce((s, it) => s + (it.subtotal || 0), 0)
    setFormData({ ...formData, items: updatedItems, total })
  }

  const updateItemJumlah = (id, jumlah) => {
    const updatedItems = formData.items.map(it => {
      if (it.id === id) {
        const newJumlah = parseFloat(jumlah) || 0
        const subtotal = (it.harga || 0) * newJumlah
        return { ...it, jumlah: newJumlah, subtotal }
      }
      return it
    })
    const total = updatedItems.reduce((s, it) => s + (it.subtotal || 0), 0)
    setFormData({ ...formData, items: updatedItems, total })
  }

  const handleDelete = (id) => {
    setConfirmTargetId(id)
    setConfirmOpen(true)
  }

  const confirmDelete = async () => {
    if (confirmTargetId == null) return
    try {
      await orderAPI.delete(confirmTargetId)
      setOrders(prev => prev.filter(o => (o._id || o.id) !== confirmTargetId))
      setTransaksiMap(prev => {
        const newMap = { ...prev }
        delete newMap[confirmTargetId]
        return newMap
      })
      setNotif({ type: 'success', message: 'Order berhasil dibatalkan' })
    } catch (e) {
      console.error('Error deleting order:', e)
      setNotif({ type: 'error', message: 'Gagal membatalkan order: ' + (e.message || 'Terjadi kesalahan') })
    } finally {
      setConfirmOpen(false)
      setConfirmTargetId(null)
    }
  }

  const handlePayment = async (orderId) => {
    try {
      setLoadingPayment(orderId)
      
      // Check if transaksi exists for this order
      let transaksi = transaksiMap[orderId]
      
      if (!transaksi) {
        // Create transaksi first
        const order = orders.find(o => (o._id || o.id) === orderId)
        if (!order) {
          alert('Order tidak ditemukan')
          return
        }

        const transaksiData = {
          order_id: orderId,
          metode_pembayaran: 'Transfer',
          jumlah_bayar: order.total_order || 0,
          status_pembayaran: 'Pending'
        }

        const newTransaksi = await transaksiAPI.create(transaksiData)
        if (newTransaksi && newTransaksi.transaksi) {
          transaksi = newTransaksi.transaksi
          setTransaksiMap(prev => ({ ...prev, [orderId]: transaksi }))
        } else {
          alert('Gagal membuat transaksi')
          return
        }
      }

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
      let paymentData
      try {
        paymentData = await paymentAPI.create(transaksi._id || transaksi.id)
      } catch (apiError) {
        // Error sudah di-handle di catch block utama
        throw apiError
      }
      
      if (!paymentData || !paymentData.token) {
        alert('Gagal membuat token pembayaran. Silakan coba lagi.')
        return
      }
      
      // Open Midtrans Snap popup seamless (embedded popup)
      snapAvailable.pay(paymentData.token, {
        onSuccess: async (result) => {
          console.log('Payment success:', result)
          
          // Update payment status
          try {
            await paymentAPI.checkStatus(transaksi._id || transaksi.id)
          } catch (e) {
            console.error('Error checking status:', e)
          }
          
          // Reload orders and transaksi
          window.location.reload()
          
          // Show success message after reload
          setTimeout(() => {
            alert('✅ Pembayaran berhasil! Status transaksi telah diperbarui.')
          }, 500)
        },
        onPending: async (result) => {
          console.log('Payment pending:', result)
          
          // Update payment status
          try {
            await paymentAPI.checkStatus(transaksi._id || transaksi.id)
          } catch (e) {
            console.error('Error checking status:', e)
          }
          
          // Reload orders and transaksi
          window.location.reload()
          
          // Show pending message after reload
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
          // Don't reload or leave a blank page. Show a safe in-page message
          try {
            setLoadingPayment(null)
            setMidtransResult({ type: 'info', message: 'Pembayaran dibatalkan atau belum selesai.' })
          } catch (e) {
            console.error('Error handling snap onClose:', e)
          }
        }
      })
    } catch (error) {
      console.error('Error processing payment:', error)
      const errorMessage = error.message || 'Terjadi kesalahan'
      
      // Check if it's a Midtrans configuration error
      if (errorMessage.includes('401') || 
          errorMessage.includes('unauthorized') || 
          errorMessage.includes('client or server key') ||
          errorMessage.includes('Access denied')) {
        alert('Konfigurasi Midtrans belum lengkap.\n\nSilakan hubungi administrator untuk:\n1. Mengatur MIDTRANS_SERVER_KEY di backend/.env\n2. Mengatur MIDTRANS_CLIENT_KEY di frontend/.env\n3. Mengatur MIDTRANS_IS_PRODUCTION (false untuk sandbox)')
      } else if (errorMessage.includes('404') || errorMessage.includes('not found')) {
        alert('Data transaksi tidak ditemukan. Silakan refresh halaman dan coba lagi.')
      } else {
        alert('Gagal memproses pembayaran: ' + errorMessage)
      }
    } finally {
      setLoadingPayment(null)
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

  const canPay = (orderId) => {
    const status = getPaymentStatus(orderId)
    return !status || status === 'Pending' || status === 'Menunggu' || status === 'Sebagian'
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    // Validate items for new order - if no items, show validation
    if (!isEdit && (!formData.items || formData.items.length === 0)) {
      const itemsInput = document.querySelector('input[data-items-validation]')
      if (itemsInput) {
        itemsInput.setCustomValidity('Harap tambahkan minimal satu item layanan')
        itemsInput.reportValidity()
        itemsInput.setCustomValidity('')
      } else {
        // Fallback: create a temporary hidden input for validation
        const tempInput = document.createElement('input')
        tempInput.type = 'text'
        tempInput.required = true
        tempInput.style.position = 'absolute'
        tempInput.style.left = '-9999px'
        tempInput.setCustomValidity('Harap tambahkan minimal satu item layanan')
        document.body.appendChild(tempInput)
        tempInput.reportValidity()
        document.body.removeChild(tempInput)
      }
      return
    }
    
    // If items exist, tanggal is optional - use current date if not provided
    const computedTotal = parseInt(formData.total || 0)
    if (isEdit && editId) {
      try {
        const id = editId
        const payload = {
          status_order: formData.status,
          total_order: computedTotal,
          tanggal_order: formData.tanggal || new Date()
        }
        const res = await orderAPI.update(id, payload)
        if (res && res.order) {
          setOrders(prev => prev.map(o => (o._id || o.id) === id ? res.order : o))
        }

      
        const currentIds = formData.items.map(i => i.id)
        const toDelete = originalItemIds.filter(origId => !currentIds.includes(origId))
        await Promise.all(toDelete.map(async (did) => {
          try {
            // only attempt delete if id seems like a DB id (string)
            if (did && typeof did === 'string') {
              await orderDetailAPI.delete(did)
            }
          } catch (e) {
            console.error('Error deleting order detail:', e)
          }
        }))

        await Promise.all(formData.items.map(async (it) => {
          try {
            // existing item
            if (it.id && typeof it.id === 'string') {
              await orderDetailAPI.update(it.id, {
                layanan_id: it.layananId,
                jumlah: it.jumlah,
                subtotal: it.subtotal
              })
            } else {
              // new item
              await orderDetailAPI.create({
                order_id: id,
                layanan_id: it.layananId,
                jumlah: it.jumlah,
                subtotal: it.subtotal
              })
            }
          } catch (e) {
            console.error('Error saving order detail:', e)
          }
        }))
        // show success notification on edit
        setNotif({ type: 'success', message: 'Order berhasil diperbarui' })
      } catch (e) {
        console.error('Error updating order:', e)
        setNotif({ type: 'error', message: 'Gagal memperbarui order: ' + (e.message || 'Terjadi kesalahan') })
      }
    } else {
      try {
        // find default karyawan (first with role karyawan, else admin)
        const allUsers = await userAPI.getAll()
        const karyawan = (Array.isArray(allUsers) && (allUsers.find(u => u.role === 'karyawan') || allUsers.find(u => u.role === 'admin'))) || null
        const payload = {
          pelanggan_id: user ? (user._id || user.id) : '',
          status_order: formData.status || 'Menunggu',
          total_order: computedTotal,
          tanggal_order: formData.tanggal || new Date().toISOString().split('T')[0],
          karyawan_id: karyawan ? (karyawan._id || karyawan.id) : '',
          items: formData.items || []
        }
        const res = await orderAPI.create(payload)
        if (res && res.order) {
          setOrders(prev => [...prev, res.order])
          // Reset form
          setFormData({ tanggal: '', total: 0, status: 'Menunggu', items: [] })
          setNewItem({ layananId: '', jumlah: 0, harga: 0, satuan: 'kg', subtotal: 0 })
          setNotif({ type: 'success', message: 'Order berhasil dibuat' })
        }
      } catch (e) {
        console.error('Error creating order:', e)
        setNotif({ type: 'error', message: 'Gagal membuat order: ' + (e.message || 'Terjadi kesalahan') })
      }
    }
    setShowModal(false)
  }

  return (
    <div className="min-h-screen bg-gray-50 font-poppins">
      <PelangganSidebar collapsed={collapsed} onClose={() => setCollapsed(true)} />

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
              <h1 className="text-3xl font-bold text-gray-800">Order</h1>
              <p className="text-gray-500 mt-1">Buat dan kelola order laundry Anda</p>
            </div>
            <button onClick={handleAdd} className="flex items-center gap-2 bg-[#315E8A] text-white px-6 py-3 rounded-lg hover:bg-[#2b5577] transition">
              <Plus size={20} />
              <span className="hidden sm:inline">Buat Order</span>
            </button>
          </div>

          <div className="bg-white rounded-xl shadow-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-[#315E8A] text-white">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-semibold">No. Order</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Tanggal</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Status Order</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Status Pembayaran</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Total</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map((o, idx) => {
                    const orderId = o._id || o.id
                    const paymentStatus = getPaymentStatus(orderId)
                    return (
                      <tr key={orderId} className={`border-t hover:bg-gray-50 ${idx % 2 === 0 ? 'bg-gray-50' : ''}`}>
                        <td className="px-6 py-4 text-sm font-semibold text-gray-800">{String(orderId).slice(-6)}</td>
                        <td className="px-6 py-4 text-sm text-gray-600">{o.tanggal_order ? new Date(o.tanggal_order).toLocaleDateString('id-ID') : '-'}</td>
                        <td className="px-6 py-4 text-sm"><span className={`px-3 py-1 rounded-full text-xs font-semibold ${(o.status_order === 'Selesai' ? 'bg-green-100 text-green-800' : (o.status_order === 'Dikerjakan' ? 'bg-blue-100 text-blue-800' : 'bg-yellow-100 text-yellow-800'))}`}>{o.status_order || o.status}</span></td>
                        <td className="px-6 py-4 text-sm">
                          {paymentStatus ? (
                            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getPaymentStatusColor(paymentStatus)}`}>
                              {paymentStatus}
                            </span>
                          ) : (
                            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-800">
                              Belum Bayar
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-sm font-semibold text-gray-800">Rp {(o.total_order||0).toLocaleString('id-ID')}</td>
                        <td className="px-6 py-4 text-sm space-x-2">
                          {((o.status_order || o.status) !== 'Selesai' && getPaymentStatus(orderId) !== 'Lunas') && (
                            <button onClick={() => handleEdit(o)} className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg shadow-md hover:shadow-lg hover:bg-blue-600 transition font-medium"> <Edit size={16} /> Edit</button>
                          )}
                          <button onClick={() => handleDelete(orderId)} className="inline-flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-lg shadow-md hover:shadow-lg hover:bg-red-600 transition font-medium"> <Trash2 size={16} /> Batal</button>
                          {canPay(orderId) && (
                            <button 
                              onClick={() => handlePayment(orderId)}
                              disabled={loadingPayment === orderId}
                              className="inline-flex items-center gap-2 px-4 py-2 bg-[#315E8A] text-white rounded-lg shadow-md hover:shadow-lg hover:bg-[#2b5577] transition font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              <CreditCard size={16} />
                              {loadingPayment === orderId ? 'Memproses...' : 'Bayar'}
                            </button>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <Pagination totalItems={orders.length} itemsPerPage={itemsPerPage} currentPage={currentPage} setCurrentPage={setCurrentPage} />
          </div>
        </main>
      </div>

      <ConfirmModal open={confirmOpen} title="Batalkan Order" message="Apakah Anda yakin ingin membatalkan order ini?" onConfirm={confirmDelete} onCancel={() => setConfirmOpen(false)} />

      {midtransResult && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <div className="flex justify-between items-start">
              <h3 className="text-xl font-bold">Hasil Pembayaran</h3>
              <button onClick={() => setMidtransResult(null)} className="text-gray-500">×</button>
            </div>
            <p className="mt-3 text-gray-700">{midtransResult.message}</p>
            <div className="mt-4 flex gap-3">
              <button onClick={() => { setMidtransResult(null); window.location.reload(); }} className="flex-1 px-4 py-2 bg-[#315E8A] text-white rounded-lg">Muat Ulang Data</button>
              <button onClick={() => setMidtransResult(null)} className="flex-1 px-4 py-2 border border-gray-300 rounded-lg">Tutup</button>
            </div>
          </div>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 backdrop-blur-sm bg-black/20 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold text-gray-800">{isEdit ? 'Edit Order' : 'Buat Order'}</h2>
              <button onClick={() => setShowModal(false)}>
                <X size={24} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tanggal Order</label>
                <input 
                  type="date" 
                  required={formData.items && formData.items.length === 0}
                  value={formData.tanggal} 
                  onChange={(e) => setFormData({ ...formData, tanggal: e.target.value })} 
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#315E8A]" 
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Item Order</label>
                <div className="space-y-2 mb-3">
                  {formData.items && formData.items.length > 0 ? (
                    formData.items.map((it) => (
                      <div key={it.id} className="flex items-center justify-between bg-gray-50 p-2 rounded">
                        <div>
                          <p className="font-semibold">{it.layanan}</p>
                          <p className="text-sm text-gray-600">
                            {!isEdit ? `${it.jumlah} ${it.satuan}` : (
                              <span className="flex items-center gap-2">
                                <input type="number" min="0.01" step="0.01" value={it.jumlah} onChange={(e) => updateItemJumlah(it.id, e.target.value)} className="w-24 px-2 py-1 border rounded" /> {it.satuan}
                              </span>
                            )}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <p className="font-bold">Rp {(it.subtotal||0).toLocaleString('id-ID')}</p>
                          <button type="button" onClick={() => removeItemFromForm(it.id)} className="px-3 py-1 bg-red-500 text-white rounded text-sm">Hapus</button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-gray-500">Belum ada item</p>
                  )}
                </div>

                {/* Allow adding items in edit as well so pelanggan can adjust items */}
                <div className="space-y-3 border-t pt-3">
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">Layanan</label>
                    <select 
                      value={newItem.layananId} 
                      required={false}
                      onChange={(e) => {
                        const id = e.target.value
                        const found = layananList.find(l => String(l._id || l.id) === String(id))
                        const harga = found ? (found.harga||0) : 0
                        const satuan = found ? (found.satuan||'kg') : 'kg'
                        setNewItem({ ...newItem, layananId: id, harga, satuan, subtotal: harga * (newItem.jumlah || 0) })
                      }} 
                      className="w-full px-3 py-2 border border-gray-300 rounded"
                    >
                      <option value="">Pilih layanan</option>
                      {layananList.map(l => <option key={l._id || l.id} value={l._id || l.id}>{l.nama_layanan || l.nama}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">
                      Jumlah {newItem.layananId ? `(${newItem.satuan})` : '(pilih layanan dulu)'}
                    </label>
                    <input 
                      type="number" 
                      min="0.01"
                      step="0.01"
                      required={false}
                      data-item-jumlah
                      value={newItem.jumlah || ''} 
                      onChange={(e) => {
                        const value = e.target.value
                        const jumlah = value === '' ? 0 : parseFloat(value) || 0
                        setNewItem({ ...newItem, jumlah: value === '' ? '' : jumlah, subtotal: (newItem.harga||0) * jumlah })
                      }} 
                      className="w-full px-3 py-2 border border-gray-300 rounded" 
                      placeholder="0.00"
                      disabled={!newItem.layananId}
                    />
                  </div>
                  <div>
                    <button type="button" onClick={addItemToForm} className="w-full px-3 py-2 bg-green-600 text-white rounded hover:bg-green-700">Tambah Item</button>
                  </div>
                </div>

                <div className="mt-3">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Total</label>
                  <input type="number" readOnly value={formData.total || 0} className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 font-semibold" />
                </div>
              </div>

              {isEdit && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                  <select value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg">
                    <option value="Menunggu">Menunggu</option>
                    <option value="Dikerjakan">Dikerjakan</option>
                    <option value="Selesai">Selesai</option>
                  </select>
                </div>
              )}

              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition">Batal</button>
                <button type="submit" className="flex-1 px-4 py-2 bg-[#315E8A] text-white rounded-lg hover:bg-[#2b5577] transition">{isEdit ? 'Update' : 'Simpan'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

