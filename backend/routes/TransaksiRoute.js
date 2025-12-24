import express from 'express'
import {
  getTransaksi,
  getTransaksiById,
  createTransaksi,
  updateTransaksi,
  deleteTransaksi,
  getTransaksiSummary
} from '../controllers/TransaksiController.js'

const router = express.Router()

router.get('/transaksi', getTransaksi)
router.get('/transaksi/:id', getTransaksiById)
router.post('/transaksi', createTransaksi)
router.put('/transaksi/:id', updateTransaksi)
router.delete('/transaksi/:id', deleteTransaksi)
router.get('/transaksi/summary/stats', getTransaksiSummary)

export default router
