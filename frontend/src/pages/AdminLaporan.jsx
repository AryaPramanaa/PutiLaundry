import React, { useState, useEffect } from 'react'
import { Download, Eye, X } from 'lucide-react'
import * as XLSX from 'xlsx'
import { orderAPI, transaksiAPI } from '../services/api'
import AdminSidebar from '../components/AdminSidebar'
import Topbar from '../components/Topbar'

export default function AdminLaporan() {
  const [collapsed, setCollapsed] = useState(() => (typeof window !== 'undefined' && window.innerWidth < 768) ? true : false)
  const [laporan, setLaporan] = useState([])
  const [totalRevenue, setTotalRevenue] = useState(0)
  const [totalOrder, setTotalOrder] = useState(0)
  const [orders, setOrders] = useState([])
  const [transaksi, setTransaksi] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [selectedLaporan, setSelectedLaporan] = useState(null)
  const [expandedWeekId, setExpandedWeekId] = useState(null)
  const [filterTipe, setFilterTipe] = useState('Semua')

  const filteredLaporan = laporan.filter(l =>
    filterTipe === 'Semua' || l.tipe === filterTipe
  )

  const handleView = (item) => {
    setSelectedLaporan(item)
    setShowModal(true)
  }

  const handleDownload = (item) => {
    try {
      // Buat workbook baru
      const wb = XLSX.utils.book_new()

      // Sheet 1: Ringkasan Laporan
      const summaryData = [
        ['LAPORAN LAUNDRY - PUTI LAUNDRY'],
        [''],
        ['Tipe Laporan', item.tipe],
        ['Periode', item.bulan || item.minggu],
        ['Tanggal Laporan', item.tanggal ? new Date(item.tanggal).toLocaleDateString('id-ID', { 
          weekday: 'long', 
          day: 'numeric', 
          month: 'long', 
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        }) : '-'],
        [''],
        ['RINGKASAN'],
        ['Total Order', item.totalOrder],
        ['Total Pendapatan', `Rp ${item.totalPendapatan.toLocaleString('id-ID')}`],
        ['Rata-rata Per Order', `Rp ${item.totalOrder > 0 ? Math.round(item.totalPendapatan / item.totalOrder).toLocaleString('id-ID') : '0'}`],
      ]
      const ws1 = XLSX.utils.aoa_to_sheet(summaryData)
      
      // Set column widths untuk ringkasan
      ws1['!cols'] = [
        { wch: 25 },
        { wch: 30 }
      ]
      
      XLSX.utils.book_append_sheet(wb, ws1, 'Ringkasan')

      if (item.tipe === 'Laporan Bulanan' && item.subweeks) {
        // Sheet 2: Rincian Mingguan (untuk laporan bulanan)
        const weeklyData = [
          ['RINCIAN MINGGUAN'],
          [''],
          ['Minggu', 'Periode', 'Order', 'Pendapatan'],
          ...item.subweeks.map(sw => [
            sw.mingguLabel,
            `${new Date(sw.start).toLocaleDateString('id-ID')} - ${new Date(sw.end).toLocaleDateString('id-ID')}`,
            sw.totalOrder,
            `Rp ${sw.totalPendapatan.toLocaleString('id-ID')}`
          ])
        ]
        const ws2 = XLSX.utils.aoa_to_sheet(weeklyData)
        
        // Set column widths
        ws2['!cols'] = [
          { wch: 30 },
          { wch: 25 },
          { wch: 10 },
          { wch: 20 }
        ]
        
        XLSX.utils.book_append_sheet(wb, ws2, 'Rincian Mingguan')

        // Sheet 3+: Detail Harian per Minggu (untuk laporan bulanan)
        item.subweeks.forEach((sw) => {
          if (sw.daily && sw.daily.length > 0) {
            const dailyWeeklyData = [
              [`PENDAPATAN PER HARI - ${sw.mingguLabel}`],
              [''],
              ['Periode', `${new Date(sw.start).toLocaleDateString('id-ID')} - ${new Date(sw.end).toLocaleDateString('id-ID')}`],
              ['Total Order', sw.totalOrder],
              ['Total Pendapatan', `Rp ${sw.totalPendapatan.toLocaleString('id-ID')}`],
              [''],
              ['Tanggal', 'Pendapatan'],
              ...sw.daily.map(d => [
                new Date(d.date).toLocaleDateString('id-ID', { 
                  weekday: 'long', 
                  day: 'numeric', 
                  month: 'long', 
                  year: 'numeric' 
                }),
                `Rp ${d.revenue.toLocaleString('id-ID')}`
              ])
            ]
            const wsDaily = XLSX.utils.aoa_to_sheet(dailyWeeklyData)
            
            // Set column widths
            wsDaily['!cols'] = [
              { wch: 40 },
              { wch: 20 }
            ]
            
            XLSX.utils.book_append_sheet(wb, wsDaily, `Minggu ${sw.mingguNumber}`)
          }
        })
      } else if (item.tipe === 'Laporan Mingguan' && item.daily) {
        // Sheet 2: Rincian Harian (untuk laporan mingguan)
        const dailyData = [
          ['RINCIAN HARIAN'],
          [''],
          ['Periode', item.minggu],
          ['Total Order', item.totalOrder],
          ['Total Pendapatan', `Rp ${item.totalPendapatan.toLocaleString('id-ID')}`],
          [''],
          ['Tanggal', 'Pendapatan'],
          ...item.daily.map(d => [
            new Date(d.date).toLocaleDateString('id-ID', { 
              weekday: 'long', 
              day: 'numeric', 
              month: 'long', 
              year: 'numeric' 
            }),
            `Rp ${d.revenue.toLocaleString('id-ID')}`
          ])
        ]
        const ws2 = XLSX.utils.aoa_to_sheet(dailyData)
        
        // Set column widths
        ws2['!cols'] = [
          { wch: 40 },
          { wch: 20 }
        ]
        
        XLSX.utils.book_append_sheet(wb, ws2, 'Rincian Harian')
      }

      // Generate filename
      const periodName = (item.bulan || item.minggu).replace(/\s+/g, '_').replace(/[^\w_]/g, '')
      const fileName = `Laporan_${item.tipe.replace(/\s+/g, '_')}_${periodName}_${new Date().toISOString().slice(0, 10)}.xlsx`

      // Download file
      XLSX.writeFile(wb, fileName)
    } catch (error) {
      console.error('Error downloading report:', error)
      alert('Gagal mengunduh laporan: ' + (error.message || 'Terjadi kesalahan'))
    }
  }

  useEffect(() => {
    const load = async () => {
      try {
        const [ordersRes, trxRes] = await Promise.all([orderAPI.getAll(), transaksiAPI.getAll()])
        const allOrders = Array.isArray(ordersRes) ? ordersRes : []
        const allTrx = Array.isArray(trxRes) ? trxRes : []
        setOrders(allOrders)
        setTransaksi(allTrx)

        // Compute totals
        const totalRevenue = allTrx.reduce((s, t) => s + (t.jumlah_bayar || t.jumlah || 0), 0)
        const totalOrder = allOrders.length

        // Build basic reports: current month and last 7 days
        const now = new Date()
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
        const last7 = new Date(now)
        last7.setDate(now.getDate() - 6)

        const monthTrx = allTrx.filter(t => new Date(t.tanggal_transaksi || t.createdAt) >= monthStart)
        const weekTrx = allTrx.filter(t => new Date(t.tanggal_transaksi || t.createdAt) >= last7)
        const getDateKey = (d) => new Date(d).toISOString().slice(0,10)

        const getWeeklyRangesForMonth = (year, month) => {
          const ranges = []
          const startDate = new Date(year, month, 1)
          const endDate = new Date(year, month + 1, 0)
          let currentStart = new Date(startDate)
          let weekIndex = 1
          while (currentStart <= endDate) {
            const currentEnd = new Date(currentStart)
            currentEnd.setDate(currentStart.getDate() + 6)
            if (currentEnd > endDate) currentEnd.setTime(endDate.getTime())
            ranges.push({ weekIndex, start: new Date(currentStart), end: new Date(currentEnd) })
            weekIndex++
            currentStart = new Date(currentEnd)
            currentStart.setDate(currentStart.getDate() + 1)
          }
          return ranges
        }

        const computeRevenueBetween = (start, end) => {
          const s = new Date(start).setHours(0,0,0,0)
          const e = new Date(end).setHours(23,59,59,999)
          return allTrx.reduce((sum, t) => {
            const td = new Date(t.tanggal_transaksi || t.createdAt)
            if (!isNaN(td)) {
              const ts = td.setHours(0,0,0,0)
              if (ts >= s && ts <= e) return sum + (t.jumlah_bayar || t.jumlah || 0)
            }
            return sum
          }, 0)
        }

        const computeOrdersBetween = (start, end) => {
          const s = new Date(start).setHours(0,0,0,0)
          const e = new Date(end).setHours(23,59,59,999)
          return allOrders.filter(o => {
            const od = new Date(o.tanggal_order)
            if (isNaN(od)) return false
            const os = od.setHours(0,0,0,0)
            return os >= s && os <= e
          }).length
        }

        const reportMonthly = {
          id: `month-${now.getFullYear()}-${now.getMonth() + 1}`,
          tipe: 'Laporan Bulanan',
          bulan: now.toLocaleString('id-ID', { month: 'long', year: 'numeric' }),
          totalOrder: allOrders.filter(o => new Date(o.tanggal_order) >= monthStart).length,
          totalPendapatan: monthTrx.reduce((s, t) => s + (t.jumlah_bayar || t.jumlah || 0), 0),
          tanggal: now.toISOString(),
        }
        // compute subweeks for this month
        const weeklyRanges = getWeeklyRangesForMonth(now.getFullYear(), now.getMonth())
        const computeDailyBetween = (start, end) => {
          const list = []
          let cur = new Date(start)
          while (cur <= new Date(end)) {
            const dayStart = new Date(cur)
            const dayEnd = new Date(cur)
            dayEnd.setHours(23,59,59,999)
            const dayRev = allTrx.reduce((s, t) => {
              const td = new Date(t.tanggal_transaksi || t.createdAt)
              if (!isNaN(td)) {
                if (td >= dayStart && td <= dayEnd) return s + (t.jumlah_bayar || t.jumlah || 0)
              }
              return s
            }, 0)
            list.push({ date: new Date(cur).toISOString().slice(0,10), revenue: dayRev })
            cur.setDate(cur.getDate() + 1)
          }
          return list
        }

        const subweeks = weeklyRanges.map(r => {
          const rev = computeRevenueBetween(r.start, r.end)
          const ord = computeOrdersBetween(r.start, r.end)
          const daily = computeDailyBetween(r.start, r.end)
          return {
            id: `monthly-week-${String(r.start.toISOString()).slice(0,10)}`,
            mingguNumber: r.weekIndex,
            mingguLabel: `Minggu ke-${r.weekIndex} ${now.toLocaleString('id-ID', { month: 'long' })} ${now.getFullYear()}`,
            start: r.start.toISOString(),
            end: r.end.toISOString(),
            totalOrder: ord,
            totalPendapatan: rev
            , daily
          }
        })
        reportMonthly.subweeks = subweeks
        const weekIndexForLast7 = Math.ceil(last7.getDate() / 7)
        const weekMonthLabel = `${last7.toLocaleString('id-ID', { month: 'long' })} ${last7.getFullYear()}`
        const reportWeekly = {
          id: `week-${now.toISOString().slice(0,10)}`,
          tipe: 'Laporan Mingguan',
          minggu: `Minggu ke-${weekIndexForLast7} ${weekMonthLabel}`,
          totalOrder: allOrders.filter(o => new Date(o.tanggal_order) >= last7).length,
          totalPendapatan: weekTrx.reduce((s, t) => s + (t.jumlah_bayar || t.jumlah || 0), 0),
          tanggal: now.toISOString(),
        }
        // compute daily breakdown for this weekly report
        const days = []
        const cur = new Date(last7)
        while (cur <= now) {
          const dayKey = getDateKey(cur)
          const dayStart = new Date(cur)
          const dayEnd = new Date(cur)
          dayEnd.setHours(23,59,59,999)
          const dayRev = allTrx.reduce((s, t) => {
            const td = new Date(t.tanggal_transaksi || t.createdAt)
            if (!isNaN(td)) {
              if (td >= dayStart && td <= dayEnd) return s + (t.jumlah_bayar || t.jumlah || 0)
            }
            return s
          }, 0)
          days.push({ date: dayKey, revenue: dayRev })
          cur.setDate(cur.getDate() + 1)
        }
        reportWeekly.daily = days

        setTotalRevenue(totalRevenue)
        setTotalOrder(totalOrder)
        setLaporan([reportMonthly, reportWeekly])
      } catch (e) {
        console.error('Error loading laporan', e)
      }
    }
    load()
  }, [])

  useEffect(() => {
    // Reset expanded week when a new laporan is selected or modal closes
    setExpandedWeekId(null)
  }, [selectedLaporan, showModal])

  const formatDateTime = (iso) => {
    if (!iso) return '-'
    try {
      const d = new Date(iso)
      const date = d.toLocaleDateString('id-ID')
      const hh = String(d.getHours()).padStart(2, '0')
      const mm = String(d.getMinutes()).padStart(2, '0')
      const ss = String(d.getSeconds()).padStart(2, '0')
      return `${date}, ${hh}.${mm}.${ss}`
    } catch (e) {
      return iso
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 font-poppins">
      <AdminSidebar collapsed={collapsed} onClose={() => setCollapsed(true)} />

      <div className={`transition-all ${collapsed ? 'md:ml-20' : 'md:ml-64'} ml-0`}>
        <Topbar collapsed={collapsed} toggleCollapse={() => setCollapsed(!collapsed)} />

        <main className="p-6">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-800">Laporan & Analitik</h1>
              <p className="text-gray-500 mt-1">Lihat laporan bisnis dan analitik pendapatan</p>
            </div>
          </div>

          {/* Summary Stats */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div className="bg-blue-500 rounded-lg p-6 text-white shadow-lg">
              <p className="text-sm font-semibold opacity-90">TOTAL PENDAPATAN</p>
                <p className="text-3xl font-bold mt-2">
                Rp {totalRevenue.toLocaleString('id-ID')}
              </p>
              <p className="text-xs mt-2 opacity-75">Dari semua laporan</p>
            </div>
            <div className="bg-green-500 rounded-lg p-6 text-white shadow-lg">
              <p className="text-sm font-semibold opacity-90">TOTAL ORDER</p>
                <p className="text-3xl font-bold mt-2">
                {totalOrder} Order
              </p>
              <p className="text-xs mt-2 opacity-75">Dari semua laporan</p>
            </div>
          </div>

          {/* Filter */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">Filter Tipe Laporan</label>
            <select
              value={filterTipe}
              onChange={(e) => setFilterTipe(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#315E8A]"
            >
              <option>Semua</option>
              <option>Laporan Bulanan</option>
              <option>Laporan Mingguan</option>
            </select>
          </div>

          {/* Table - Desktop */}
          <div className="hidden md:block bg-white rounded-xl shadow-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-[#315E8A] text-white">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Tipe Laporan</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Periode</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Total Order</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Pendapatan</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Tanggal</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLaporan.map((item, idx) => (
                    <tr key={item.id} className={`border-t hover:bg-gray-50 ${idx % 2 === 0 ? 'bg-gray-50' : ''}`}>
                      <td className="px-6 py-4 text-sm font-semibold text-gray-800">{item.tipe}</td>
                      <td className="px-6 py-4 text-sm text-gray-800">{item.bulan || item.minggu}</td>
                      <td className="px-6 py-4 text-sm text-gray-800">{item.totalOrder}</td>
                      <td className="px-6 py-4 text-sm font-semibold text-gray-800">
                        Rp {item.totalPendapatan.toLocaleString('id-ID')}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">{item.tanggal ? new Date(item.tanggal).toLocaleDateString('id-ID') : '-'}</td>
                      <td className="px-6 py-4 text-sm space-x-2">
                        <button
                          onClick={() => handleView(item)}
                          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg shadow-md hover:shadow-lg hover:bg-blue-600 transition font-medium"
                        >
                          <Eye size={16} />
                          <span className="hidden sm:inline">Lihat</span>
                        </button>
                        <button
                          onClick={() => handleDownload(item)}
                          className="inline-flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded-lg shadow-md hover:shadow-lg hover:bg-green-600 transition font-medium"
                        >
                          <Download size={16} />
                          <span className="hidden sm:inline">Download Excel</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Cards - Mobile */}
          <div className="md:hidden space-y-4">
            {filteredLaporan.map((item) => (
                    <div key={item.id} className="bg-white rounded-lg shadow-md p-4 border-l-4 border-[#315E8A]">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h3 className="font-bold text-gray-800">{item.tipe}</h3>
                    <p className="text-sm text-gray-600">{item.bulan || item.minggu}</p>
                  </div>
                    <div className="space-x-1">
                    <button
                      onClick={() => handleView(item)}
                      className="inline-flex items-center gap-1 px-3 py-2 bg-blue-500 text-white rounded-lg shadow-md hover:shadow-lg hover:bg-blue-600 transition text-xs font-medium"
                    >
                      <Eye size={14} />
                      Lihat
                    </button>
                    <button
                      onClick={() => handleDownload(item)}
                      className="inline-flex items-center gap-1 px-3 py-2 bg-green-500 text-white rounded-lg shadow-md hover:shadow-lg hover:bg-green-600 transition text-xs font-medium"
                    >
                      <Download size={14} />
                      Excel
                    </button>
                  </div>
                </div>
                <div className="space-y-2 text-sm">
                  <p className="text-gray-600">Total Order: {item.totalOrder}</p>
                  <p className="font-semibold text-gray-800">Rp {item.totalPendapatan.toLocaleString('id-ID')}</p>
                  <p className="text-xs text-gray-500">{item.tanggal ? new Date(item.tanggal).toLocaleDateString('id-ID') : '-'}</p>
                </div>
              </div>
            ))}
          </div>

          {filteredLaporan.length === 0 && (
            <div className="bg-white rounded-lg p-8 text-center">
              <p className="text-gray-500">Tidak ada laporan ditemukan</p>
            </div>
          )}
        </main>
      </div>

      {/* Detail Modal */}
      {showModal && selectedLaporan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm bg-black/20 p-4">
          <div className="absolute inset-0" onClick={() => setShowModal(false)} />
          <div className="relative bg-white rounded-lg p-0 max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-lg">
            <div className="sticky top-0 z-20 bg-white px-6 py-4 border-b">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-3xl font-bold text-gray-800">Detail Laporan</h2>
                  <p className="text-sm text-gray-500 mt-1">{selectedLaporan.tipe}</p>
                </div>
                <button onClick={() => setShowModal(false)} className="text-gray-500 hover:text-gray-700 p-2 rounded-full hover:bg-gray-100">
                  <X size={24} />
                </button>
              </div>
            </div>
            <div className="p-6">
              <div className="space-y-3 text-gray-700">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                  <div>
                    <p className="text-xs text-gray-500 font-semibold">Periode</p>
                    <p className="text-2xl font-bold text-gray-900">{selectedLaporan.bulan || selectedLaporan.minggu}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 font-semibold">Tanggal Laporan</p>
                    <p className="text-lg font-semibold">{formatDateTime(selectedLaporan.tanggal)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 font-semibold">Tipe</p>
                    <div className="mt-2">
                      <span className="inline-block bg-orange-50 text-orange-700 text-sm px-3 py-1 rounded-full">{selectedLaporan.tipe.includes('Bulanan') ? 'Bulanan' : 'Mingguan'}</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="border-t pt-3">
                <p className="text-xs text-gray-500 font-semibold">Total Order</p>
                <p className="text-2xl font-bold text-blue-600">{selectedLaporan.totalOrder} Order</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 font-semibold">Total Pendapatan</p>
                <p className="text-2xl font-bold text-green-600">
                  Rp {selectedLaporan.totalPendapatan.toLocaleString('id-ID')}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500 font-semibold">Rata-rata Per Order</p>
                <p className="font-semibold">
                  Rp {selectedLaporan.totalOrder > 0 ? Math.round(selectedLaporan.totalPendapatan / selectedLaporan.totalOrder).toLocaleString('id-ID') : '0'}
                </p>
              </div>
            </div>

            {/* Subweek / Daily details for monthly or weekly fits here */}
            {selectedLaporan.tipe === 'Laporan Bulanan' && selectedLaporan.subweeks && (
              <div className="mt-4">
                <h3 className="text-md font-semibold mb-2">Rincian Mingguan - {selectedLaporan.bulan}</h3>
                <div className="bg-gray-50 rounded-md p-3">
                  <table className="w-full">
                    <thead className="text-xs text-gray-500">
                      <tr>
                        <th className="py-2 text-left">Minggu</th>
                        <th className="py-2 text-left">Periode</th>
                        <th className="py-2 text-right">Order</th>
                        <th className="py-2 text-right">Pendapatan</th>
                        <th className="py-2 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedLaporan.subweeks.map(sw => (
                        <React.Fragment key={sw.id}>
                          <tr className="border-t">
                            <td className="py-2 text-sm">{sw.mingguLabel}</td>
                            <td className="py-2 text-sm">{new Date(sw.start).toLocaleDateString('id-ID')} - {new Date(sw.end).toLocaleDateString('id-ID')}</td>
                            <td className="py-2 text-sm text-right">{sw.totalOrder}</td>
                            <td className="py-2 text-sm text-right">Rp {sw.totalPendapatan.toLocaleString('id-ID')}</td>
                            <td className="py-2 text-right">
                              <button className="px-3 py-1 bg-blue-500 text-white rounded-md text-xs" onClick={() => setExpandedWeekId(expandedWeekId === sw.id ? null : sw.id)}>
                                {expandedWeekId === sw.id ? 'Sembunyikan' : 'Detail'}
                              </button>
                            </td>
                          </tr>
                          {expandedWeekId === sw.id && (
                            <tr>
                              <td colSpan={5} className="bg-white">
                                <div className="p-3">
                                  <h4 className="text-sm font-semibold mb-2">Pendapatan per Hari</h4>
                                  <div className="overflow-x-auto">
                                    <table className="w-full text-sm">
                                      <thead className="text-xs text-gray-500">
                                        <tr>
                                          <th className="py-1 text-left">Tanggal</th>
                                          <th className="py-1 text-right">Pendapatan</th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {sw.daily.map(d => (
                                          <tr key={d.date} className="border-t">
                                            <td className="py-1">{new Date(d.date).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</td>
                                            <td className="py-1 text-right font-semibold">Rp {d.revenue.toLocaleString('id-ID')}</td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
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
            )}

            {selectedLaporan.tipe === 'Laporan Mingguan' && selectedLaporan.daily && (
              <div className="mt-4">
                <h3 className="text-md font-semibold mb-2">Rincian Harian - {selectedLaporan.minggu}</h3>
                <div className="bg-gray-50 rounded-md p-3">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="text-xs text-gray-500">
                        <tr>
                          <th className="py-1 text-left">Tanggal</th>
                          <th className="py-1 text-right">Pendapatan</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedLaporan.daily.map(d => (
                          <tr key={d.date} className="border-t">
                            <td className="py-1">{new Date(d.date).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</td>
                            <td className="py-1 text-right font-semibold">Rp {d.revenue.toLocaleString('id-ID')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            <div className="mt-6 pb-6 px-6">
              <button
                onClick={() => setShowModal(false)}
                className="w-full px-4 py-3 bg-[#315E8A] text-white rounded-lg hover:bg-[#274e6d] transition font-medium"
              >
                Tutup
              </button>
              <div className="mt-3">
                <button
                  onClick={() => handleDownload(selectedLaporan)}
                  className="w-full px-4 py-3 bg-green-500 text-white rounded-lg hover:bg-green-600 transition font-medium flex items-center justify-center gap-2"
                >
                  <Download size={16} />
                  Download
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
