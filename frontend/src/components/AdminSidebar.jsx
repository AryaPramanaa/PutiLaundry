import React from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Home, User, Headphones, ClipboardList, FileText, Activity, CreditCard, LogOut } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function AdminSidebar({ collapsed = false, onClose = () => {} }) {
  const location = useLocation()

  const isActive = (path) => {
    return location.pathname === path
  }

  const getNavLinkClass = (path) => {
    const baseClass = `flex items-center gap-3 px-3 py-3 rounded-md transition ${collapsed ? 'justify-center' : ''}`
    const activeClass = isActive(path)
      ? 'bg-[#2d7fa6] text-white'
      : 'hover:bg-[#1f5676] text-cyan-100'
    return `${baseClass} ${activeClass}`
  }

  // For small screens: when collapsed === true -> hide sidebar; collapsed === false -> show overlay
  const mobileHiddenClass = collapsed ? '-translate-x-full' : 'translate-x-0'
  const desktopWidthClass = collapsed ? 'md:w-20' : 'md:w-64'

  return (
    <>
      {/* backdrop for mobile when sidebar visible */}
      {!collapsed && (
        <div className="md:hidden fixed inset-0 bg-black/40 z-30" onClick={() => onClose()} />
      )}

      <aside className={`fixed left-0 top-0 z-40 min-h-screen pb-8 bg-[#315E8A] text-white transition-all transform ${mobileHiddenClass} ${desktopWidthClass} w-64 md:translate-x-0`}>
      <div className={`px-4 py-6 ${collapsed ? 'flex flex-col items-center' : ''}`}>
        <Link to="/admin" className={`flex items-center gap-3 ${collapsed ? 'flex-col' : ''}`}>
          <div className="w-10 h-10 bg-[#2b6b91] rounded-full flex items-center justify-center font-bold text-white">P<span className="text-cyan-500">T</span></div>
          {!collapsed && (
            <div>
              <div className="text-lg font-bold">PUTI <span className="text-cyan-500">LAUNDRY</span></div>
            </div>
          )}
        </Link>
      </div>

      <nav className="mt-4 px-2 space-y-1">
        <Link to="/admin" className={getNavLinkClass('/admin')} title="Dashboard">
          <Home className={isActive('/admin') ? 'text-white' : 'text-cyan-200'} />
          {!collapsed && <span className={isActive('/admin') ? 'text-white font-semibold' : 'text-cyan-100'}>Dashboard</span>}
        </Link>

        <Link to="/admin/akun" className={getNavLinkClass('/admin/akun')} title="Akun">
          <User className={isActive('/admin/akun') ? 'text-white' : 'text-cyan-100'} />
          {!collapsed && <span className={isActive('/admin/akun') ? 'text-white font-semibold' : 'text-cyan-100'}>Akun</span>}
        </Link>

        <Link to="/admin/layanan" className={getNavLinkClass('/admin/layanan')} title="Layanan">
          <Headphones className={isActive('/admin/layanan') ? 'text-white' : 'text-cyan-100'} />
          {!collapsed && <span className={isActive('/admin/layanan') ? 'text-white font-semibold' : 'text-cyan-100'}>Layanan</span>}
        </Link>

        <Link to="/admin/order" className={getNavLinkClass('/admin/order')} title="Order">
          <ClipboardList className={isActive('/admin/order') ? 'text-white' : 'text-cyan-100'} />
          {!collapsed && <span className={isActive('/admin/order') ? 'text-white font-semibold' : 'text-cyan-100'}>Order</span>}
        </Link>

        <Link to="/admin/laporan" className={getNavLinkClass('/admin/laporan')} title="Laporan">
          <FileText className={isActive('/admin/laporan') ? 'text-white' : 'text-cyan-100'} />
          {!collapsed && <span className={isActive('/admin/laporan') ? 'text-white font-semibold' : 'text-cyan-100'}>Laporan</span>}
        </Link>

        <Link to="/admin/aktivitas" className={getNavLinkClass('/admin/aktivitas')} title="Aktivitas">
          <Activity className={isActive('/admin/aktivitas') ? 'text-white' : 'text-cyan-100'} />
          {!collapsed && <span className={isActive('/admin/aktivitas') ? 'text-white font-semibold' : 'text-cyan-100'}>Aktivitas</span>}
        </Link>

        <Link to="/admin/transaksi" className={getNavLinkClass('/admin/transaksi')} title="Transaksi">
          <CreditCard className={isActive('/admin/transaksi') ? 'text-white' : 'text-cyan-100'} />
          {!collapsed && <span className={isActive('/admin/transaksi') ? 'text-white font-semibold' : 'text-cyan-100'}>Transaksi</span>}
        </Link>
      </nav>

      {(() => {
        const { logout } = useAuth()
        return (
          <div className={`absolute bottom-6 left-4 right-4 ${collapsed ? 'flex items-center justify-center' : ''}`}>
            <button onClick={() => logout()} className="w-full bg-[#FF6565] text-white py-2 rounded-full font-semibold shadow flex items-center justify-center gap-2 hover:bg-[#FF5050] transition">
              <LogOut size={16} />
              {!collapsed && <span>Log out</span>}
            </button>
          </div>
        )
      })()}
    </aside>
    </>
  )
}
