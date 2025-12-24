import Transaksi from '../models/TransaksiModel.js'
import Order from '../models/OrderModel.js'

// GET all transaksi
export const getTransaksi = async (req, res) => {
  try {
    // Populate order with pelanggan info so frontend can filter by pelanggan
    const transaksi = await Transaksi.find()
      .populate({
        path: 'order_id',
        select: '_id total_order pelanggan_id',
        populate: { path: 'pelanggan_id', select: '_id nama username' }
      })
    res.status(200).json(transaksi)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// GET transaksi by ID
export const getTransaksiById = async (req, res) => {
  try {
    const transaksi = await Transaksi.findById(req.params.id)
      .populate({
        path: 'order_id',
        select: '_id total_order pelanggan_id',
        populate: { path: 'pelanggan_id', select: '_id nama username' }
      })
    if (!transaksi) return res.status(404).json({ message: 'Transaksi not found' })
    res.status(200).json(transaksi)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// CREATE transaksi
export const createTransaksi = async (req, res) => {
  const { order_id, metode_pembayaran, jumlah_bayar, status_pembayaran } = req.body

  // Validation
  if (!order_id) {
    return res.status(400).json({ message: 'order_id is required' })
  }
  if (!metode_pembayaran || metode_pembayaran.trim() === '') {
    return res.status(400).json({ message: 'metode_pembayaran is required' })
  }
  if (jumlah_bayar === undefined || jumlah_bayar === null) {
    return res.status(400).json({ message: 'jumlah_bayar is required' })
  }
  if (typeof jumlah_bayar !== 'number' || jumlah_bayar <= 0) {
    return res.status(400).json({ message: 'jumlah_bayar must be a positive number' })
  }
  if (!status_pembayaran || status_pembayaran.trim() === '') {
    return res.status(400).json({ message: 'status_pembayaran is required' })
  }

  // Validate status_pembayaran enum
  const validStatuses = ['Lunas', 'Menunggu', 'Pending', 'Sebagian', 'Batal']
  if (!validStatuses.includes(status_pembayaran)) {
    return res.status(400).json({ message: `status_pembayaran must be one of: ${validStatuses.join(', ')}` })
  }

  try {
    // Verify order exists
    const order = await Order.findById(order_id)
    if (!order) return res.status(404).json({ message: 'Order not found' })

    const newTransaksi = new Transaksi({
      order_id,
      metode_pembayaran: metode_pembayaran.trim(),
      jumlah_bayar,
      status_pembayaran: status_pembayaran.trim()
    })

    await newTransaksi.save()
    await newTransaksi.populate({
      path: 'order_id',
      select: '_id total_order pelanggan_id',
      populate: { path: 'pelanggan_id', select: '_id nama username' }
    })

    res.status(201).json({ message: 'Transaksi created successfully', transaksi: newTransaksi })
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message })
    }
    res.status(500).json({ message: error.message })
  }
}

// UPDATE transaksi
export const updateTransaksi = async (req, res) => {
  try {
    const { metode_pembayaran, jumlah_bayar, status_pembayaran } = req.body
    const updateFields = {}

    // Validate and add fields to update
    if (metode_pembayaran !== undefined) {
      if (!metode_pembayaran || metode_pembayaran.trim() === '') {
        return res.status(400).json({ message: 'metode_pembayaran cannot be empty' })
      }
      updateFields.metode_pembayaran = metode_pembayaran.trim()
    }

    if (jumlah_bayar !== undefined) {
      if (typeof jumlah_bayar !== 'number' || jumlah_bayar <= 0) {
        return res.status(400).json({ message: 'jumlah_bayar must be a positive number' })
      }
      updateFields.jumlah_bayar = jumlah_bayar
    }

    if (status_pembayaran !== undefined) {
      const validStatuses = ['Lunas', 'Menunggu', 'Pending', 'Sebagian', 'Batal']
      if (!validStatuses.includes(status_pembayaran)) {
        return res.status(400).json({ message: `status_pembayaran must be one of: ${validStatuses.join(', ')}` })
      }
      updateFields.status_pembayaran = status_pembayaran.trim()
    }

    if (Object.keys(updateFields).length === 0) {
      return res.status(400).json({ message: 'No valid fields to update' })
    }

    const updatedTransaksi = await Transaksi.findByIdAndUpdate(
      req.params.id,
      updateFields,
      { new: true, runValidators: true }
    )
      .populate({
        path: 'order_id',
        select: '_id total_order pelanggan_id',
        populate: { path: 'pelanggan_id', select: '_id nama username' }
      })

    if (!updatedTransaksi) return res.status(404).json({ message: 'Transaksi not found' })

    res.status(200).json({ message: 'Transaksi updated successfully', transaksi: updatedTransaksi })
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message })
    }
    res.status(500).json({ message: error.message })
  }
}

// DELETE transaksi
export const deleteTransaksi = async (req, res) => {
  try {
    const deletedTransaksi = await Transaksi.findByIdAndDelete(req.params.id)
    if (!deletedTransaksi) return res.status(404).json({ message: 'Transaksi not found' })

    res.status(200).json({ message: 'Transaksi deleted successfully', transaksi: deletedTransaksi })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// GET transaksi summary/analytics
export const getTransaksiSummary = async (req, res) => {
  try {
    const totalTransaksi = await Transaksi.countDocuments()
    const totalPendapatan = await Transaksi.aggregate([
      { $match: { status_pembayaran: 'Lunas' } },
      { $group: { _id: null, total: { $sum: '$jumlah_bayar' } } }
    ])

    const pendingPayment = await Transaksi.aggregate([
      { $match: { status_pembayaran: 'Pending' } },
      { $group: { _id: null, total: { $sum: '$jumlah_bayar' } } }
    ])

    res.status(200).json({
      totalTransaksi,
      totalPendapatan: totalPendapatan[0]?.total || 0,
      pendingPayment: pendingPayment[0]?.total || 0
    })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}
