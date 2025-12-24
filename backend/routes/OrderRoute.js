import express from 'express'
import {
  getOrders,
  getOrder,
  createOrder,
  updateOrder,
  deleteOrder
} from '../controllers/OrderController.js'

const router = express.Router()

router.get('/order', getOrders)
router.get('/order/:id', getOrder)
router.post('/order', createOrder)
router.put('/order/:id', updateOrder)
router.delete('/order/:id', deleteOrder)

export default router
