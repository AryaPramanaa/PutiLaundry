import midtransClient from 'midtrans-client'
import Transaksi from '../models/TransaksiModel.js'
import Order from '../models/OrderModel.js'
import User from '../models/UserModel.js'
import dotenv from 'dotenv'

dotenv.config()

// Validate Midtrans configuration
const MIDTRANS_SERVER_KEY = process.env.MIDTRANS_SERVER_KEY
const MIDTRANS_CLIENT_KEY = process.env.MIDTRANS_CLIENT_KEY
const MIDTRANS_IS_PRODUCTION = process.env.MIDTRANS_IS_PRODUCTION === 'true'

if (!MIDTRANS_SERVER_KEY || !MIDTRANS_CLIENT_KEY) {
  console.warn('⚠️  Midtrans keys not configured. Payment features will not work.')
  console.warn('Please set MIDTRANS_SERVER_KEY and MIDTRANS_CLIENT_KEY in backend/.env')
}

// Initialize Midtrans Snap
let snap = null
try {
  if (MIDTRANS_SERVER_KEY && MIDTRANS_CLIENT_KEY) {
    snap = new midtransClient.Snap({
      isProduction: MIDTRANS_IS_PRODUCTION,
      serverKey: MIDTRANS_SERVER_KEY,
      clientKey: MIDTRANS_CLIENT_KEY
    })
    console.log('✅ Midtrans Snap initialized successfully')
    console.log('   Mode:', MIDTRANS_IS_PRODUCTION ? 'PRODUCTION' : 'SANDBOX')
  } else {
    console.warn('❌ Midtrans Snap not initialized - missing keys')
  }
} catch (error) {
  console.error('❌ Error initializing Midtrans Snap:', error.message)
}

// Create payment transaction
export const createPayment = async (req, res) => {
  try {
    // Re-check environment variables at runtime
    const serverKey = process.env.MIDTRANS_SERVER_KEY
    const clientKey = process.env.MIDTRANS_CLIENT_KEY
    const isProduction = process.env.MIDTRANS_IS_PRODUCTION === 'true'
    
    // Check if Midtrans is configured
    if (!snap) {
      // Try to initialize again if keys exist
      if (serverKey && clientKey) {
        try {
          snap = new midtransClient.Snap({
            isProduction: isProduction,
            serverKey: serverKey,
            clientKey: clientKey
          })
          console.log('✅ Midtrans Snap initialized on-demand')
        } catch (initError) {
          console.error('❌ Failed to initialize Midtrans Snap:', initError.message)
          return res.status(500).json({ 
            message: 'Midtrans configuration is incomplete',
            error_messages: [
              'Access denied due to unauthorized transaction, please check client or server key',
              'Please set MIDTRANS_SERVER_KEY and MIDTRANS_CLIENT_KEY in backend/.env file',
              'Make sure to restart the server after setting environment variables'
            ]
          })
        }
      } else {
        return res.status(500).json({ 
          message: 'Midtrans configuration is incomplete',
          error_messages: [
            'Access denied due to unauthorized transaction, please check client or server key',
            'Please set MIDTRANS_SERVER_KEY and MIDTRANS_CLIENT_KEY in backend/.env file',
            'Make sure to restart the server after setting environment variables'
          ]
        })
      }
    }

    const { transaksi_id } = req.body

    if (!transaksi_id) {
      return res.status(400).json({ message: 'transaksi_id is required' })
    }

    // Get transaksi
    const transaksi = await Transaksi.findById(transaksi_id)
      .populate({
        path: 'order_id',
        populate: { path: 'pelanggan_id', select: 'nama email no_hp username' }
      })

    if (!transaksi) {
      return res.status(404).json({ message: 'Transaksi not found' })
    }

    // Check if payment already exists
    if (transaksi.midtrans_order_id && transaksi.payment_token) {
      return res.status(200).json({
        message: 'Payment token already exists',
        token: transaksi.payment_token,
        order_id: transaksi.midtrans_order_id,
        transaksi: transaksi
      })
    }

    const order = transaksi.order_id
    const pelanggan = order.pelanggan_id

    // Prepare customer details
    const customerDetails = {
      first_name: pelanggan?.nama || pelanggan?.username || 'Customer',
      email: pelanggan?.email || 'customer@example.com',
      phone: pelanggan?.no_hp || '081234567890'
    }

    // Create Midtrans transaction
    // sanitize frontend base URL to avoid double slashes
    const frontendBase = (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/+$/, '')

    const parameter = {
      transaction_details: {
        order_id: `PUTI-${transaksi._id}-${Date.now()}`,
        gross_amount: transaksi.jumlah_bayar
      },
      customer_details: customerDetails,
      item_details: [
        {
          id: `ORDER-${order._id}`,
          price: transaksi.jumlah_bayar,
          quantity: 1,
          name: `Pembayaran Order #${String(order._id).slice(-6)}`
        }
      ],
      callbacks: {
        finish: `${frontendBase}/pelanggan/order`,
        error: `${frontendBase}/pelanggan/order`,
        pending: `${frontendBase}/pelanggan/order`
      }
    }

    const transaction = await snap.createTransaction(parameter)
    
    // Update transaksi with Midtrans data
    transaksi.midtrans_order_id = parameter.transaction_details.order_id
    transaksi.payment_token = transaction.token
    await transaksi.save()

    res.status(200).json({
      message: 'Payment token created successfully',
      token: transaction.token,
      order_id: parameter.transaction_details.order_id,
      redirect_url: transaction.redirect_url,
      transaksi: transaksi
    })
  } catch (error) {
    console.error('Error creating payment:', error)
    
    // Handle Midtrans API errors
    if (error.apiResponse) {
      const apiError = error.apiResponse
      if (apiError.status_code === 401) {
        return res.status(401).json({ 
          message: 'Midtrans API authentication failed',
          error_messages: apiError.error_messages || [
            'Access denied due to unauthorized transaction, please check client or server key',
            'Visit https://docs.midtrans.com/reference/backend-integration for more details'
          ]
        })
      }
      return res.status(apiError.status_code || 500).json({ 
        message: apiError.status_message || 'Midtrans API error',
        error_messages: apiError.error_messages || [error.message]
      })
    }
    
    res.status(500).json({ 
      message: error.message || 'Failed to create payment',
      error_messages: [error.message || 'Unknown error occurred']
    })
  }
}

// Handle Midtrans notification/webhook
export const handleNotification = async (req, res) => {
  try {
    const notificationJson = req.body

    // Verify notification using Midtrans
    const orderId = notificationJson.order_id
    const transactionStatus = notificationJson.transaction_status
    const fraudStatus = notificationJson.fraud_status

    // Find transaksi by midtrans_order_id
    const transaksi = await Transaksi.findOne({ midtrans_order_id: orderId })
      .populate('order_id')

    if (!transaksi) {
      return res.status(404).json({ message: 'Transaksi not found' })
    }

    // Update transaction status based on Midtrans notification
    if (transactionStatus === 'capture') {
      if (fraudStatus === 'challenge') {
        transaksi.status_pembayaran = 'Pending'
      } else if (fraudStatus === 'accept') {
        transaksi.status_pembayaran = 'Lunas'
        transaksi.midtrans_transaction_id = notificationJson.transaction_id
      }
    } else if (transactionStatus === 'settlement') {
      transaksi.status_pembayaran = 'Lunas'
      transaksi.midtrans_transaction_id = notificationJson.transaction_id
    } else if (transactionStatus === 'pending') {
      // Use Indonesian term for display consistency
      transaksi.status_pembayaran = 'Menunggu'
    } else if (transactionStatus === 'deny' || transactionStatus === 'expire' || transactionStatus === 'cancel') {
      transaksi.status_pembayaran = 'Batal'
    }

    await transaksi.save()

    res.status(200).json({ message: 'Notification processed', transaksi })
  } catch (error) {
    console.error('Error handling notification:', error)
    res.status(500).json({ message: error.message || 'Failed to process notification' })
  }
}

// Check payment status by transaksi_id or midtrans_order_id
export const checkPaymentStatus = async (req, res) => {
  try {
    // Check if Midtrans is configured
    if (!snap) {
      return res.status(500).json({ 
        message: 'Midtrans configuration is incomplete',
        error_messages: [
          'Please set MIDTRANS_SERVER_KEY and MIDTRANS_CLIENT_KEY in backend/.env file'
        ]
      })
    }

    const { transaksi_id } = req.params
    const { order_id } = req.query // Support query parameter for midtrans_order_id

    let transaksi = null

    // Try to find by transaksi_id first
    if (transaksi_id) {
      transaksi = await Transaksi.findById(transaksi_id)
    }

    // If not found and order_id provided, try to find by midtrans_order_id
    if (!transaksi && order_id) {
      transaksi = await Transaksi.findOne({ midtrans_order_id: order_id })
    }

    // If still not found, try to find by order_id pattern (PUTI-xxx-xxx)
    if (!transaksi && order_id && order_id.startsWith('PUTI-')) {
      transaksi = await Transaksi.findOne({ midtrans_order_id: order_id })
    }

    if (!transaksi) {
      return res.status(404).json({ 
        message: 'Transaksi not found',
        hint: order_id ? `No transaksi found with midtrans_order_id: ${order_id}` : `No transaksi found with id: ${transaksi_id}`
      })
    }

    if (!transaksi.midtrans_order_id) {
      return res.status(400).json({ message: 'No Midtrans order ID found' })
    }

    // Check status from Midtrans
    const statusResponse = await snap.transaction.status(transaksi.midtrans_order_id)

    // Update local status if needed
    if (statusResponse.transaction_status === 'settlement' || statusResponse.transaction_status === 'capture') {
      if (statusResponse.fraud_status === 'accept' || !statusResponse.fraud_status) {
        transaksi.status_pembayaran = 'Lunas'
        transaksi.midtrans_transaction_id = statusResponse.transaction_id
      }
    } else if (statusResponse.transaction_status === 'pending') {
      transaksi.status_pembayaran = 'Menunggu'
    } else if (statusResponse.transaction_status === 'deny' || statusResponse.transaction_status === 'expire' || statusResponse.transaction_status === 'cancel') {
      transaksi.status_pembayaran = 'Batal'
    }

    await transaksi.save()

    res.status(200).json({
      transaksi: transaksi,
      midtrans_status: statusResponse
    })
  } catch (error) {
    console.error('Error checking payment status:', error)
    res.status(500).json({ message: error.message || 'Failed to check payment status' })
  }
}
