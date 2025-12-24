import Order_detail from '../models/Order_detailModel.js'
import Order from '../models/OrderModel.js'
import Layanan from '../models/LayananModel.js'

// GET all order details
export const getOrderDetails = async (req, res) => {
  try {
    const details = await Order_detail.find()
      .populate('order_id', 'total_order')
      .populate('layanan_id', 'nama_layanan harga satuan')
    res.status(200).json(details)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// GET order details by order ID
export const getOrderDetailsByOrderId = async (req, res) => {
  try {
    const details = await Order_detail.find({ order_id: req.params.orderId })
      .populate('layanan_id', 'nama_layanan harga satuan')
    res.status(200).json(details)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// GET order detail by ID
export const getOrderDetail = async (req, res) => {
  try {
    const detail = await Order_detail.findById(req.params.id)
      .populate('order_id', 'total_order')
      .populate('layanan_id', 'nama_layanan harga satuan')
    if (!detail) return res.status(404).json({ message: 'Order detail not found' })
    res.status(200).json(detail)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// CREATE order detail
export const createOrderDetail = async (req, res) => {
  const { order_id, layanan_id, jumlah, subtotal } = req.body

  // Validation
  if (!order_id) {
    return res.status(400).json({ message: 'order_id is required' })
  }
  if (!layanan_id) {
    return res.status(400).json({ message: 'layanan_id is required' })
  }
  if (jumlah === undefined || jumlah === null) {
    return res.status(400).json({ message: 'jumlah is required' })
  }
  if (typeof jumlah !== 'number' || jumlah <= 0) {
    return res.status(400).json({ message: 'jumlah must be a positive number' })
  }
  if (subtotal === undefined || subtotal === null) {
    return res.status(400).json({ message: 'subtotal is required' })
  }
  if (typeof subtotal !== 'number' || subtotal < 0) {
    return res.status(400).json({ message: 'subtotal must be a non-negative number' })
  }

  try {
    // Verify order and layanan exist
    const order = await Order.findById(order_id)
    const layanan = await Layanan.findById(layanan_id)

    if (!order) {
      return res.status(404).json({ message: 'Order not found' })
    }
    if (!layanan) {
      return res.status(404).json({ message: 'Layanan not found' })
    }

    const newDetail = new Order_detail({
      order_id,
      layanan_id,
      jumlah,
      subtotal
    })

    await newDetail.save()
    await newDetail.populate('layanan_id', 'nama_layanan harga satuan')

    res.status(201).json({ message: 'Order detail created successfully', detail: newDetail })
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message })
    }
    res.status(500).json({ message: error.message })
  }
}

// UPDATE order detail
export const updateOrderDetail = async (req, res) => {
  try {
    const { jumlah, subtotal } = req.body
    const updateFields = {}

    // Validate and add fields to update
    if (jumlah !== undefined) {
      if (typeof jumlah !== 'number' || jumlah <= 0) {
        return res.status(400).json({ message: 'jumlah must be a positive number' })
      }
      updateFields.jumlah = jumlah
    }

    if (subtotal !== undefined) {
      if (typeof subtotal !== 'number' || subtotal < 0) {
        return res.status(400).json({ message: 'subtotal must be a non-negative number' })
      }
      updateFields.subtotal = subtotal
    }

    if (Object.keys(updateFields).length === 0) {
      return res.status(400).json({ message: 'No valid fields to update' })
    }

    const updatedDetail = await Order_detail.findByIdAndUpdate(
      req.params.id,
      updateFields,
      { new: true, runValidators: true }
    )
      .populate('layanan_id', 'nama_layanan harga satuan')

    if (!updatedDetail) return res.status(404).json({ message: 'Order detail not found' })

    res.status(200).json({ message: 'Order detail updated successfully', detail: updatedDetail })
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message })
    }
    res.status(500).json({ message: error.message })
  }
}

// DELETE order detail
export const deleteOrderDetail = async (req, res) => {
  try {
    const deletedDetail = await Order_detail.findByIdAndDelete(req.params.id)
    if (!deletedDetail) return res.status(404).json({ message: 'Order detail not found' })

    res.status(200).json({ message: 'Order detail deleted successfully', detail: deletedDetail })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// GET order details with total calculation
export const getOrderDetailsSummary = async (req, res) => {
  try {
    const orderId = req.params.orderId
    const details = await Order_detail.find({ order_id: orderId })
      .populate('layanan_id', 'nama_layanan harga satuan')

    const summary = {
      orderId,
      items: details,
      totalItems: details.length,
      totalAmount: details.reduce((sum, detail) => sum + detail.subtotal, 0)
    }

    res.status(200).json(summary)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}
