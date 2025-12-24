import express from 'express'
import {
  createPayment,
  handleNotification,
  checkPaymentStatus
} from '../controllers/PaymentController.js'

const router = express.Router()

// Create payment token
router.post('/payment/create', createPayment)

// Midtrans notification webhook
router.post('/payment/notification', handleNotification)

// Check payment status
router.get('/payment/status/:transaksi_id', checkPaymentStatus)

export default router
