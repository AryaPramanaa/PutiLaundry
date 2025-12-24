import React, { useState, useEffect } from 'react'
import { Trash2, Edit, Plus, X, ChevronDown, ChevronUp } from 'lucide-react'
import { orderAPI, orderDetailAPI, userAPI, layananAPI, transaksiAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'
import KaryawanSidebar from '../components/KaryawanSidebar'
import Topbar from '../components/Topbar'
import Pagination from '../components/Pagination'
import ConfirmModal from '../components/ConfirmModal'
 

export default function KaryawanOrder() {
  const [collapsed, setCollapsed] = useState(() => (typeof window !== 'undefined' && window.innerWidth < 768) ? true : false)
  const [orders, setOrders] = useState([])
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 10
  const [orderItemsCache, setOrderItemsCache] = useState({})
  const [transaksiMap, setTransaksiMap] = useState({}) // Map order_id -> transaksi
  const { user } = useAuth()

  const [showModal, setShowModal] = useState(false)
  const [showStatusModal, setShowStatusModal] = useState(false)
  const [expandedRow, setExpandedRow] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmTargetId, setConfirmTargetId] = useState(null)
  const [notif, setNotif] = useState(null) // { type: 'success'|'error', message }

  const [formData, setFormData] = useState({
    pelanggan: '',
    pelangganBaru: false,
    namaPelanggan: '',
    noHpPelanggan: '',
    alamatPelanggan: '',
    emailPelanggan: '',
    tanggal: '',
    status: 'Menunggu',
    total: 0,
    items: [],
  })

  const [statusUpdate, setStatusUpdate] = useState({
    orderId: null,
    newStatus: '',
    paymentStatus: ''
  })

  const [editId, setEditId] = useState(null)
  const [layananList, setLayananList] = useState([])
  const [newItem, setNewItem] = useState({ layananId: '', jumlah: 0, harga: 0, satuan: 'kg', subtotal: 0 })
  const [originalItemIds, setOriginalItemIds] = useState([])

  useEffect(() => {
    let mounted = true
    layananAPI.getAll().then((res) => {
      if (!mounted) return
      if (Array.isArray(res)) setLayananList(res)
    }).catch(() => {})

    const load = async () => {
      try {
        const res = await orderAPI.getAll()

        // Normalize response to an array regardless of API shape
        let data = []
        if (Array.isArray(res)) data = res
        else if (res && Array.isArray(res.orders)) data = res.orders
        else if (res && Array.isArray(res.data)) data = res.data
        console.debug('[KaryawanOrder] fetched orders:', (data && data.length) || 0)

        // Show all orders to karyawan (include orders from other pelanggan as well)

        setOrders(data)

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
                // normalize Pending -> Menunggu
                if (transaksi.status_pembayaran === 'Pending') transaksi.status_pembayaran = 'Menunggu'
                transaksiData[orderId] = transaksi
              }
            })
          }
        } catch (e) {
          console.error('Error loading transaksi:', e)
        }
        setTransaksiMap(transaksiData)
      } catch (e) { console.error(e) }
    }

    // reload when user changes (auth may initialize after mount)
    if (mounted) load()
    return () => { mounted = false }
  }, [user])

  const filteredOrders = orders.filter(
    (o) =>
      ((o._id || o.id) && String(o._id || o.id).toLowerCase().includes(searchTerm.toLowerCase())) ||
      ((o.pelanggan_id && (o.pelanggan_id.nama || o.pelanggan_id.username)) || '').toLowerCase().includes(searchTerm.toLowerCase())
  )

  useEffect(() => {
    const totalPages = Math.max(1, Math.ceil(filteredOrders.length / itemsPerPage))
    if (currentPage > totalPages) setCurrentPage(1)
  }, [filteredOrders.length])

  // auto-clear notifications
  useEffect(() => {
    if (!notif) return
    const t = setTimeout(() => setNotif(null), 4000)
    return () => clearTimeout(t)
  }, [notif])

  const handleAdd = () => {
    setFormData({
      pelanggan: '',
      pelangganBaru: false,
      namaPelanggan: '',
      noHpPelanggan: '',
      alamatPelanggan: '',
      tanggal: '',
      status: 'Menunggu',
      total: 0,
      items: [],
    })
    setEditId(null)
    setNewItem({ layananId: '', jumlah: 0, harga: 0, satuan: 'kg', subtotal: 0 })
    setShowModal(true)
  }

  const handleEdit = async (order) => {
    const status = order.status_order || order.status
    if (status === 'Selesai') return
    const orderId = order._id || order.id
    const pstatus = getPaymentStatus(orderId)
    if (pstatus === 'Lunas') return

    // Load order details from API so we have real ids
    let items = []
    try {
      const details = await orderDetailAPI.getByOrderId(orderId)
      if (Array.isArray(details)) {
        items = details.map(d => ({
          id: d._id || d.id,
          layananId: d.layanan_id?._id || d.layanan_id,
          layanan: d.layanan_id?.nama_layanan || d.layanan || '',
          jumlah: d.jumlah,
          satuan: d.layanan_id?.satuan || d.satuan || 'kg',
          harga: d.layanan_id?.harga || d.harga || 0,
          subtotal: d.subtotal
        }))
      }
    } catch (e) {
      console.error('Error loading order details for edit:', e)
      // fallback to embedded items
      items = order.items || []
    }

    setFormData({ pelanggan: (order.pelanggan_id && (order.pelanggan_id.nama || order.pelanggan_id.username)) || '', pelangganBaru: false, namaPelanggan: '', noHpPelanggan: '', alamatPelanggan: '', emailPelanggan: '', tanggal: order.tanggal_order? order.tanggal_order.split('T')[0] : '', status: order.status_order || order.status, total: order.total_order || order.total, items })
    setOriginalItemIds(items.map(i => i.id))
    setEditId(orderId)
    setShowModal(true)
  }

  const handleDelete = (id) => {
    setConfirmTargetId(id)
    setConfirmOpen(true)
  }

  const handleConfirmDelete = async () => {
    if (confirmTargetId != null) {
      try {
        await orderAPI.delete(confirmTargetId)
        setOrders(prev => prev.filter((o) => (o._id || o.id) !== confirmTargetId))
        setNotif({ type: 'success', message: 'Order berhasil dihapus' })
      } catch (e) {
        console.error('Error deleting order:', e)
        setNotif({ type: 'error', message: 'Gagal menghapus order: ' + (e.message || 'Terjadi kesalahan') })
      }
    }
    setConfirmOpen(false)
    setConfirmTargetId(null)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    // Validate items for new order using HTML5 validation
    if (!editId && (!formData.items || formData.items.length === 0)) {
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

    if (editId) {
      try {
        const id = editId
        const payload = { status_order: formData.status, total_order: parseInt(formData.total || 0), tanggal_order: formData.tanggal }
        const res = await orderAPI.update(id, payload)
        if (res && res.order) setOrders(prev => prev.map(o => (o._id || o.id) === id ? res.order : o))
        // Persist order detail changes:
        const currentIds = formData.items.map(i => i.id)
        const toDelete = originalItemIds.filter(origId => !currentIds.includes(origId))
        await Promise.all(toDelete.map(async (did) => {
          try {
            if (did && typeof did === 'string') {
              await orderDetailAPI.delete(did)
            }
          } catch (e) { console.error('Error deleting order detail:', e) }
        }))

        await Promise.all(formData.items.map(async (it) => {
          try {
            if (it.id && typeof it.id === 'string') {
              await orderDetailAPI.update(it.id, { layanan_id: it.layananId, jumlah: it.jumlah, subtotal: it.subtotal })
            } else {
              await orderDetailAPI.create({ order_id: id, layanan_id: it.layananId, jumlah: it.jumlah, subtotal: it.subtotal })
            }
          } catch (e) { console.error('Error saving order detail:', e) }
        }))
        // show success notification on edit
        setNotif({ type: 'success', message: 'Order berhasil diperbarui' })
      } catch (err) { 
        console.error(err)
        setNotif({ type: 'error', message: 'Gagal memperbarui order: ' + (err.message || 'Terjadi kesalahan') })
      }
    } else {
      try {
        let pelangganId = ''
        
        if (formData.pelangganBaru) {
          // Validate using HTML5 validation - fields already have required attribute
          const namaInput = document.querySelector('input[name="namaPelanggan"]')
          const noHpInput = document.querySelector('input[name="noHpPelanggan"]')
          
          if (namaInput && !namaInput.checkValidity()) {
            namaInput.reportValidity()
            return
          }
          
          if (noHpInput && !noHpInput.checkValidity()) {
            noHpInput.reportValidity()
            return
          }

          const emailInput = document.querySelector('input[name="emailPelanggan"]')
          if (emailInput && emailInput.value && !emailInput.checkValidity()) {
            emailInput.reportValidity()
            return
          }
          
          // Buat pelanggan baru jika tidak ada akun
          if (!formData.namaPelanggan || !formData.noHpPelanggan) {
            return
          }
          
          // Generate username dari nama (lowercase, replace spasi dengan underscore)
          const generatedUsername = formData.namaPelanggan.toLowerCase().replace(/\s+/g, '_') + '_' + Date.now().toString().slice(-6)
          
          // Buat user baru dengan role pelanggan
          const newUserData = {
            username: generatedUsername,
            password: 'pelanggan123', // Default password, bisa diubah nanti
            role: 'pelanggan',
            no_hp: formData.noHpPelanggan,
            alamat: formData.alamatPelanggan || '',
            email: formData.emailPelanggan || '',
            status: 'Aktif'
          }
          
          const newUser = await userAPI.create(newUserData)
          if (newUser && newUser.user) {
            pelangganId = newUser.user._id || newUser.user.id
            try {
              // Notify other views (e.g., pelanggan list) that a new user was created
              if (typeof window !== 'undefined' && window.dispatchEvent) {
                window.dispatchEvent(new CustomEvent('user:created', { detail: newUser.user }))
              }
            } catch (e) {}
          } else {
            setNotif({ type: 'error', message: 'Gagal membuat akun pelanggan baru' })
            return
          }
        } else {
          // Cari pelanggan yang sudah ada
          if (formData.pelanggan) {
            const allUsers = await userAPI.getAll()
            const pelanggan = Array.isArray(allUsers) 
              ? allUsers.find(u => u.username === formData.pelanggan && u.role === 'pelanggan')
              : (allUsers.users ? allUsers.users.find(u => u.username === formData.pelanggan && u.role === 'pelanggan') : null)
            if (pelanggan) {
              pelangganId = pelanggan._id || pelanggan.id
            } else {
              const pelangganInput = document.querySelector('input[name="pelanggan"]')
              if (pelangganInput) {
                pelangganInput.setCustomValidity('Pelanggan tidak ditemukan. Silakan pilih "Pelanggan Baru" jika pelanggan belum punya akun.')
                pelangganInput.reportValidity()
                pelangganInput.setCustomValidity('')
              }
              return
            }
          } else {
            const pelangganInput = document.querySelector('input[name="pelanggan"]')
            if (pelangganInput) {
              pelangganInput.setCustomValidity('Pilih pelanggan atau isi data pelanggan baru')
              pelangganInput.reportValidity()
              pelangganInput.setCustomValidity('')
            }
            return
          }
        }

        // Create order - use current date if tanggal not provided
        const payload = { 
          pelanggan_id: pelangganId, 
          status_order: formData.status, 
          total_order: parseInt(formData.total || 0), 
          tanggal_order: formData.tanggal || new Date().toISOString().split('T')[0], 
          karyawan_id: user ? (user._id || user.id) : '',
          items: formData.items || []
        }
        const res = await orderAPI.create(payload)
        if (res && res.order) {
          setOrders(prev => [...prev, res.order])
          // Reset form
          setFormData({
            pelanggan: '',
            pelangganBaru: false,
            namaPelanggan: '',
            noHpPelanggan: '',
            alamatPelanggan: '',
            emailPelanggan: '',
            tanggal: '',
            status: 'Menunggu',
            total: 0,
            items: [],
          })
          setNewItem({ layananId: '', jumlah: 0, harga: 0, satuan: 'kg', subtotal: 0 })
          // show notifications: if a new pelanggan was created, show that first,
          // then show the order-created message
          if (formData.pelangganBaru) {
            setNotif({ type: 'success', message: 'Pelanggan berhasil dibuat' })
            setTimeout(() => setNotif({ type: 'success', message: 'Order berhasil dibuat' }), 1400)
          } else {
            setNotif({ type: 'success', message: 'Order berhasil dibuat' })
          }
        }
      } catch (err) { 
        console.error(err)
        setNotif({ type: 'error', message: 'Gagal membuat order: ' + (err.message || 'Terjadi kesalahan') })
      }
    }
    setShowModal(false)
  }

  const addItemToForm = (e) => {
    if (e) e.preventDefault()
    if (!newItem.layananId) {
      const select = document.querySelector('select:not([name])')
      if (select) {
        select.setCustomValidity('Pilih layanan terlebih dahulu')
        select.reportValidity()
        select.setCustomValidity('')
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

  const handleStatusChange = (orderId) => {
    const transaksi = transaksiMap[orderId]
    // map Pending -> Menunggu for UI
    const currentPaymentStatus = transaksi ? ((transaksi.status_pembayaran === 'Pending') ? 'Menunggu' : (transaksi.status_pembayaran || '')) : ''
    setStatusUpdate({ orderId, newStatus: '', paymentStatus: currentPaymentStatus })
    setShowStatusModal(true)
  }

  const handleConfirmStatus = async () => {
    const id = statusUpdate.orderId
    if (!id) return

    // Update order status if provided
    if (statusUpdate.newStatus) {
      try {
        const payload = { status_order: statusUpdate.newStatus }
        const res = await orderAPI.update(id, payload)
        if (res && res.order) setOrders(prev => prev.map((o) => (o._id || o.id) === id ? res.order : o))
      } catch (e) { console.error(e) }
    }

    // Update or create transaksi/payment status when requested
    if (statusUpdate.paymentStatus !== undefined && statusUpdate.paymentStatus !== null) {
      try {
        const transaksi = transaksiMap[id]
        const chosen = statusUpdate.paymentStatus || ''

        // Normalize Pending -> Menunggu
        const normalized = chosen === 'Pending' ? 'Menunggu' : chosen

        if (transaksi) {
          // update existing transaksi
          try {
            await transaksiAPI.update(transaksi._id || transaksi.id, { status_pembayaran: normalized })
            // refresh transaksiMap locally
            setTransaksiMap(prev => ({ ...prev, [id]: { ...transaksi, status_pembayaran: normalized } }))
          } catch (err) {
            console.error('Failed to update transaksi:', err)
          }
        } else {
          // no transaksi exists: create one only if user selects Menunggu or Lunas or Sebagian
          if (['Menunggu', 'Lunas', 'Sebagian'].includes(normalized)) {
            const order = orders.find(o => (o._id || o.id) === id)
            const jumlah = Number(order?.total_order || order?.total || 0)
            try {
              const created = await transaksiAPI.create({ order_id: id, metode_pembayaran: 'Tunai', jumlah_bayar: jumlah, status_pembayaran: normalized })
              // created may return message and transaksi object
              const trx = created.transaksi || created
              if (trx) setTransaksiMap(prev => ({ ...prev, [id]: trx }))
            } catch (err) { console.error('Failed to create transaksi:', err) }
          }
        }
      } catch (e) { console.error(e) }
    }

    setShowStatusModal(false)
    setStatusUpdate({ orderId: null, newStatus: '', paymentStatus: '' })
    // reload transaksi list in background
    try {
      const allTransaksi = await transaksiAPI.getAll()
      const transaksiData = {}
      if (Array.isArray(allTransaksi)) {
        allTransaksi.forEach(t => {
          // normalize Pending -> Menunggu
          if (t.status_pembayaran === 'Pending') t.status_pembayaran = 'Menunggu'
          const orderId = String(t.order_id?._id || t.order_id)
          transaksiData[orderId] = t
        })
      }
      setTransaksiMap(transaksiData)
    } catch (err) { console.error(err) }
  }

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

  const getPaymentStatus = (orderId) => {
    const transaksi = transaksiMap[orderId]
    if (!transaksi) return null
    // normalize Pending -> Menunggu
    const s = transaksi.status_pembayaran || transaksi.status
    return s === 'Pending' ? 'Menunggu' : s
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

  return (
    <div className="min-h-screen bg-gray-50 font-poppins">
      <KaryawanSidebar collapsed={collapsed} onClose={() => setCollapsed(true)} />

      <div className={`transition-all ${collapsed ? 'md:ml-20' : 'md:ml-64'} ml-0`}>
        <Topbar collapsed={collapsed} toggleCollapse={() => setCollapsed(!collapsed)} />

        <main className="p-6">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-800">Manajemen Order <span className="text-sm font-medium text-gray-500">({orders.length})</span></h1>
              <p className="text-gray-500 mt-1">Kelola order pelanggan</p>
            </div>
            {notif && (
              <div className={`ml-4 p-3 rounded ${notif.type === 'success' ? 'bg-green-50 border-l-4 border-green-500 text-green-700' : 'bg-red-50 border-l-4 border-red-500 text-red-700'}`}>
                {notif.message}
              </div>
            )}
            <button
              onClick={handleAdd}
              className="flex items-center gap-2 bg-[#315E8A] text-white px-6 py-3 rounded-lg hover:bg-[#2b5577] transition"
            >
              <Plus size={20} />
              <span className="hidden sm:inline">Buat Order</span>
            </button>
          </div>

          {/* Search Bar */}
          <div className="mb-6">
            <input
              type="text"
              placeholder="Cari nomor order, username, alamat atau nomor HP..."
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
                        <td className="px-6 py-4 text-sm text-gray-600">{order.tanggal_order ? new Date(order.tanggal_order).toLocaleDateString('id-ID'): '-'}</td>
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
                              // load items for this order
                              try {
                                const items = await orderDetailAPI.getByOrderId(id)
                                if (Array.isArray(items)) {
                                  // Map items to include satuan from layanan_id
                                  const mappedItems = items.map(item => ({
                                    ...item,
                                    layanan: item.layanan_id?.nama_layanan || item.layanan || '',
                                    satuan: item.layanan_id?.satuan || item.satuan || 'kg'
                                  }))
                                  setOrderItemsCache(prev => ({ ...prev, [id]: mappedItems }))
                                }
                              } catch (e) { console.error(e) }
                              setExpandedRow(id)
                            }}
                            className="inline-flex items-center gap-2 px-3 py-2 bg-indigo-500 text-white rounded-lg shadow-md hover:shadow-lg hover:bg-indigo-600 transition font-medium text-xs"
                          >
                            {expandedRow === (order._id || order.id) ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                            Item
                          </button>
                          <button
                            onClick={() => handleStatusChange(order._id || order.id)}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-orange-500 text-white rounded-lg shadow-md hover:shadow-lg hover:bg-orange-600 transition font-medium"
                          >
                            <Edit size={16} />
                            <span className="hidden sm:inline">Status</span>
                          </button>
                          {((order.status_order || order.status) !== 'Selesai' && getPaymentStatus(order._id || order.id) !== 'Lunas') && (
                            <button
                              onClick={() => handleEdit(order)}
                              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg shadow-md hover:shadow-lg hover:bg-blue-600 transition font-medium"
                            >
                              <Edit size={16} />
                              <span className="hidden sm:inline">Edit</span>
                            </button>
                          )}
                          <button
                            onClick={() => handleDelete(order._id || order.id)}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-lg shadow-md hover:shadow-lg hover:bg-red-600 transition font-medium"
                          >
                            <Trash2 size={16} />
                            <span className="hidden sm:inline">Hapus</span>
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

                  <button
                    onClick={async () => {
                      const id = (order._id || order.id)
                      if (expandedRow === id) return setExpandedRow(null)
                      try {
                        const items = await orderDetailAPI.getByOrderId(id)
                        if (Array.isArray(items)) {
                          // Map items to include satuan from layanan_id
                          const mappedItems = items.map(item => ({
                            ...item,
                            layanan: item.layanan_id?.nama_layanan || item.layanan || '',
                            satuan: item.layanan_id?.satuan || item.satuan || 'kg'
                          }))
                          setOrderItemsCache(prev => ({ ...prev, [id]: mappedItems }))
                        }
                      } catch (e) { console.error(e) }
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

                  <div className="flex flex-wrap gap-2 items-center">
                    <button
                      onClick={() => handleStatusChange(order._id || order.id)}
                      className="flex-1 sm:flex-none inline-flex items-center gap-2 px-3 py-2 bg-orange-500 text-white rounded-lg shadow-sm hover:shadow-md hover:bg-orange-600 transition text-sm font-medium justify-center"
                    >
                      <Edit size={14} />
                      <span className="hidden sm:inline">Status</span>
                    </button>

                    {((order.status_order || order.status) !== 'Selesai' && getPaymentStatus(order._id || order.id) !== 'Lunas') && (
                      <button
                        onClick={() => handleEdit(order)}
                        className="flex-1 sm:flex-none inline-flex items-center gap-2 px-3 py-2 bg-blue-500 text-white rounded-lg shadow-sm hover:shadow-md hover:bg-blue-600 transition text-sm font-medium justify-center"
                      >
                        <Edit size={14} />
                        <span className="hidden sm:inline">Edit</span>
                      </button>
                    )}

                    <button
                      onClick={() => handleDelete(order._id || order.id)}
                      className="flex-1 sm:flex-none inline-flex items-center gap-2 px-3 py-2 bg-red-500 text-white rounded-lg shadow-sm hover:shadow-md hover:bg-red-600 transition text-sm font-medium justify-center"
                    >
                      <Trash2 size={14} />
                      <span className="hidden sm:inline">Hapus</span>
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

      <ConfirmModal
        open={confirmOpen}
        title="Hapus Order"
        message="Apakah Anda yakin ingin menghapus order ini?"
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmOpen(false)}
      />

      {/* Modal Form */}
      {showModal && (
        <div className="fixed inset-0 backdrop-blur-sm bg-black/20 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold text-gray-800">{editId ? 'Edit Order' : 'Buat Order'}</h2>
              <button onClick={() => setShowModal(false)}>
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {!editId && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <input
                      type="checkbox"
                      checked={formData.pelangganBaru}
                      onChange={(e) => setFormData({ ...formData, pelangganBaru: e.target.checked, pelanggan: '', namaPelanggan: '', noHpPelanggan: '', alamatPelanggan: '', emailPelanggan: '' })}
                      className="mr-2"
                    />
                    Pelanggan Baru (Tidak punya akun)
                  </label>
                </div>
              )}

              {formData.pelangganBaru ? (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Nama Pelanggan *</label>
                    <input
                      type="text"
                      name="namaPelanggan"
                      required
                      value={formData.namaPelanggan}
                      onChange={(e) => setFormData({ ...formData, namaPelanggan: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#315E8A]"
                      placeholder="Nama lengkap pelanggan"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                    <input
                      type="email"
                      name="emailPelanggan"
                      value={formData.emailPelanggan}
                      onChange={(e) => setFormData({ ...formData, emailPelanggan: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#315E8A]"
                      placeholder="email@contoh.com (opsional)"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">No. HP *</label>
                    <input
                      type="text"
                      name="noHpPelanggan"
                      required
                      value={formData.noHpPelanggan}
                      onChange={(e) => setFormData({ ...formData, noHpPelanggan: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#315E8A]"
                      placeholder="081234567890"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Alamat</label>
                    <textarea
                      value={formData.alamatPelanggan}
                      onChange={(e) => setFormData({ ...formData, alamatPelanggan: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#315E8A]"
                      placeholder="Alamat lengkap pelanggan"
                      rows="2"
                    />
                  </div>
                </>
              ) : (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{editId ? 'Pelanggan' : 'Username Pelanggan *'}</label>
                  <input
                    type="text"
                    name="pelanggan"
                    {...(editId ? { disabled: true } : { required: true })}
                    value={formData.pelanggan}
                    onChange={(e) => setFormData({ ...formData, pelanggan: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#315E8A] disabled:bg-gray-50"
                    placeholder={editId ? '' : 'Username pelanggan yang sudah terdaftar'}
                  />
                </div>
              )}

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
                            {!editId ? `${it.jumlah} ${it.satuan}` : (
                              <span className="flex items-center gap-2">
                                <input type="number" min="0.01" step="0.01" value={it.jumlah} onChange={(e) => updateItemJumlah(it.id, e.target.value)} className="w-24 px-2 py-1 border rounded" /> {it.satuan}
                              </span>
                            )}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <p className="font-bold">Rp { (it.subtotal||0).toLocaleString('id-ID')}</p>
                          <button type="button" onClick={() => removeItemFromForm(it.id)} className="px-3 py-1 bg-red-500 text-white rounded">Hapus</button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-gray-500">Belum ada item</p>
                  )}
                </div>

                <div className="space-y-3">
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
                  <input type="number" readOnly value={formData.total || 0} className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50" />
                </div>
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
                  {editId ? 'Update' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Status Modal */}
      {showStatusModal && (
        <div className="fixed inset-0 backdrop-blur-sm bg-black/20 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold text-gray-800">Update Status Order</h2>
              <button onClick={() => setShowStatusModal(false)}>
                <X size={24} />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                handleConfirmStatus()
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status Order</label>
                <select
                  required
                  value={statusUpdate.newStatus}
                  onChange={(e) => setStatusUpdate({ ...statusUpdate, newStatus: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#315E8A]"
                >
                  <option value="">Pilih Status</option>
                  <option value="Menunggu">Menunggu</option>
                  <option value="Dikerjakan">Dikerjakan</option>
                  <option value="Selesai">Selesai</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status Pembayaran</label>
                <select
                  value={statusUpdate.paymentStatus}
                  onChange={(e) => setStatusUpdate({ ...statusUpdate, paymentStatus: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#315E8A]"
                >
                  <option value="">Pilih Status Pembayaran</option>
                  <option value="Belum Bayar">Belum Bayar</option>
                  <option value="Menunggu">Menunggu</option>
                  <option value="Lunas">Lunas</option>
                </select>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowStatusModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-[#315E8A] text-white rounded-lg hover:bg-[#2b5577] transition"
                >
                  Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
