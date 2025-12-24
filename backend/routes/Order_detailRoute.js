import express from 'express'
import {
  getOrderDetails,
  getOrderDetailsByOrderId,
  getOrderDetail,
  createOrderDetail,
  updateOrderDetail,
  deleteOrderDetail,
  getOrderDetailsSummary
} from '../controllers/Order_detailController.js'

const router = express.Router()

router.get('/order-detail', getOrderDetails)
router.get('/order-detail/:id', getOrderDetail)
router.get('/order/:orderId/details', getOrderDetailsByOrderId)
router.get('/order/:orderId/summary', getOrderDetailsSummary)
router.post('/order-detail', createOrderDetail)
router.put('/order-detail/:id', updateOrderDetail)
router.delete('/order-detail/:id', deleteOrderDetail)

export default router
