import Order from '../models/OrderModel.js'
import User from '../models/UserModel.js'
import Order_detail from '../models/Order_detailModel.js'
import Transaksi from '../models/TransaksiModel.js'
import Layanan from '../models/LayananModel.js'

// GET all orders
export const getOrders = async (req, res) => {
  try {
    const orders = await Order.find()
      .populate('pelanggan_id', 'username nama email no_hp alamat')
      .populate('karyawan_id', 'username nama')
    res.status(200).json(orders)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// GET order by ID
export const getOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('pelanggan_id', 'username nama email no_hp alamat')
      .populate('karyawan_id', 'username nama')
    if (!order) return res.status(404).json({ message: 'Order not found' })
    res.status(200).json(order)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// CREATE order
export const createOrder = async (req, res) => {
  const { pelanggan_id, status_order, total_order, karyawan_id, tanggal_order, items } = req.body

  // Validation
  if (!pelanggan_id) {
    return res.status(400).json({ message: 'pelanggan_id is required' })
  }
  if (!status_order) {
    return res.status(400).json({ message: 'status_order is required' })
  }
  if (total_order === undefined || total_order === null) {
    return res.status(400).json({ message: 'total_order is required' })
  }
  if (typeof total_order !== 'number' || total_order < 0) {
    return res.status(400).json({ message: 'total_order must be a positive number' })
  }
  if (!karyawan_id) {
    return res.status(400).json({ message: 'karyawan_id is required' })
  }

  // Validate status_order enum
  const validStatuses = ['Menunggu', 'Dikerjakan', 'Selesai']
  if (!validStatuses.includes(status_order)) {
    return res.status(400).json({ message: `status_order must be one of: ${validStatuses.join(', ')}` })
  }

  // Validate items if provided
  if (items && Array.isArray(items) && items.length > 0) {
    for (const item of items) {
      if (!item.layananId) {
        return res.status(400).json({ message: 'Each item must have layananId' })
      }
      if (!item.jumlah || item.jumlah <= 0) {
        return res.status(400).json({ message: 'Each item must have a valid jumlah' })
      }
      if (item.subtotal === undefined || item.subtotal < 0) {
        return res.status(400).json({ message: 'Each item must have a valid subtotal' })
      }
    }
  }

  try {
    // Verify pelanggan and karyawan exist
    const pelanggan = await User.findById(pelanggan_id)
    const karyawan = await User.findById(karyawan_id)

    if (!pelanggan) {
      return res.status(404).json({ message: 'Pelanggan not found' })
    }
    if (!karyawan) {
      return res.status(404).json({ message: 'Karyawan not found' })
    }

    const newOrder = new Order({
      pelanggan_id,
      status_order,
      total_order,
      karyawan_id,
      tanggal_order: tanggal_order ? new Date(tanggal_order) : new Date()
    })

    await newOrder.save()

    // Create order details if items are provided
    if (items && Array.isArray(items) && items.length > 0) {
      for (const item of items) {
        // Verify layanan exists
        const layanan = await Layanan.findById(item.layananId)
        if (!layanan) {
          // If order was created, we should rollback, but for now just skip invalid items
          console.warn(`Layanan ${item.layananId} not found, skipping order detail`)
          continue
        }
        
        const orderDetail = new Order_detail({
          order_id: newOrder._id,
          layanan_id: item.layananId,
          jumlah: item.jumlah,
          subtotal: item.subtotal
        })
        await orderDetail.save()
      }
    }

    await newOrder.populate('pelanggan_id', 'username nama email no_hp alamat')
    await newOrder.populate('karyawan_id', 'username nama')

    res.status(201).json({ message: 'Order created successfully', order: newOrder })
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message })
    }
    res.status(500).json({ message: error.message })
  }
}

// UPDATE order
export const updateOrder = async (req, res) => {
  try {
    const { status_order, total_order, tanggal_order, items } = req.body
    const updateFields = {}

    // Prevent editing if order already finished or payment is Lunas
    const existingOrder = await Order.findById(req.params.id)
    if (!existingOrder) return res.status(404).json({ message: 'Order not found' })
    if ((existingOrder.status_order || existingOrder.status) === 'Selesai') {
      return res.status(400).json({ message: 'Tidak dapat mengubah order yang sudah selesai' })
    }
    const paidTxn = await Transaksi.findOne({ order_id: req.params.id, status_pembayaran: 'Lunas' })
    if (paidTxn) {
      return res.status(400).json({ message: 'Tidak dapat mengubah order dengan pembayaran Lunas' })
    }

    // Validate and add fields to update
    if (status_order !== undefined) {
      const validStatuses = ['Menunggu', 'Dikerjakan', 'Selesai']
      if (!validStatuses.includes(status_order)) {
        return res.status(400).json({ message: `status_order must be one of: ${validStatuses.join(', ')}` })
      }
      updateFields.status_order = status_order
    }

    if (total_order !== undefined) {
      if (typeof total_order !== 'number' || total_order < 0) {
        return res.status(400).json({ message: 'total_order must be a positive number' })
      }
      updateFields.total_order = total_order
    }

    if (tanggal_order !== undefined) {
      updateFields.tanggal_order = new Date(tanggal_order)
    }

    // If items provided, validate and replace order details
    if (items && Array.isArray(items)) {
      for (const item of items) {
        if (!item.layananId) return res.status(400).json({ message: 'Each item must have layananId' })
        if (!item.jumlah || item.jumlah <= 0) return res.status(400).json({ message: 'Each item must have a valid jumlah' })
        if (item.subtotal === undefined || item.subtotal < 0) return res.status(400).json({ message: 'Each item must have a valid subtotal' })
      }
      // replace existing order details
      await Order_detail.deleteMany({ order_id: req.params.id })
      for (const item of items) {
        const layanan = await Layanan.findById(item.layananId)
        if (!layanan) continue
        const orderDetail = new Order_detail({ order_id: req.params.id, layanan_id: item.layananId, jumlah: item.jumlah, subtotal: item.subtotal })
        await orderDetail.save()
      }
    }

    if (Object.keys(updateFields).length === 0 && !(items && Array.isArray(items))) {
      return res.status(400).json({ message: 'No valid fields to update' })
    }

    const updatedOrder = await Order.findByIdAndUpdate(
      req.params.id,
      updateFields,
      { new: true, runValidators: true }
    )
      .populate('pelanggan_id', 'username nama email no_hp alamat')
      .populate('karyawan_id', 'username nama')

    if (!updatedOrder) return res.status(404).json({ message: 'Order not found' })

    // If total_order not provided but items were replaced, recompute total from Order_detail
    if ((total_order === undefined || total_order === null) && items && Array.isArray(items)) {
      const details = await Order_detail.find({ order_id: req.params.id })
      const total = details.reduce((s, d) => s + (d.subtotal || 0), 0)
      updatedOrder.total_order = total
      await updatedOrder.save()
    }

    res.status(200).json({ message: 'Order updated successfully', order: updatedOrder })
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message })
    }
    res.status(500).json({ message: error.message })
  }
}

// DELETE order
export const deleteOrder = async (req, res) => {
  try {
    const orderId = req.params.id
    
    // Delete all order details associated with this order
    await Order_detail.deleteMany({ order_id: orderId })
    
    const deletedOrder = await Order.findByIdAndDelete(orderId)
    if (!deletedOrder) return res.status(404).json({ message: 'Order not found' })

    res.status(200).json({ message: 'Order deleted successfully', order: deletedOrder })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}
