import React, { useState, useEffect } from 'react'
import { Trash2, Edit, Plus, X } from 'lucide-react'
import AdminSidebar from '../components/AdminSidebar'
import Topbar from '../components/Topbar'
import Pagination from '../components/Pagination'
import ConfirmModal from '../components/ConfirmModal'
import { userAPI } from '../services/api'

export default function AdminAkun() {
  const [collapsed, setCollapsed] = useState(() => (typeof window !== 'undefined' && window.innerWidth < 768) ? true : false)
  const [accounts, setAccounts] = useState([])
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 10
  const [loadingAccounts, setLoadingAccounts] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [isEdit, setIsEdit] = useState(false)
  const [formData, setFormData] = useState({ username: '', email: '', password: '', role: 'karyawan', status: 'Aktif', alamat: '', no_hp: '' })
  const [editId, setEditId] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmTargetId, setConfirmTargetId] = useState(null)
  const [notif, setNotif] = useState(null) // { type: 'success'|'error', message }

  const filteredAccounts = accounts.filter(acc =>
    (acc.username || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (acc.email || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (acc.alamat || '').toLowerCase().includes(searchTerm.toLowerCase())
  )
  

  useEffect(() => {
    const totalPages = Math.max(1, Math.ceil(filteredAccounts.length / itemsPerPage))
    if (currentPage > totalPages) setCurrentPage(1)
  }, [filteredAccounts.length])

  const handleAdd = () => {
    setFormData({ username: '', email: '', password: '', role: 'karyawan', status: 'Aktif', alamat: '', no_hp: '' })
    setIsEdit(false)
    setEditId(null)
    setShowModal(true)
  }

  const handleEdit = (account) => {
    setFormData({ username: account.username, email: account.email, password: '', role: account.role, status: account.status, alamat: account.alamat || '', no_hp: account.no_hp || '' })
    setEditId(account._id || account.id)
    setIsEdit(true)
    setShowModal(true)
  }

  const handleDelete = (id) => {
    setConfirmTargetId(id)
    setConfirmOpen(true)
  }

  const handleConfirmDelete = () => {
    const doDelete = async () => {
      if (confirmTargetId == null) return
      try {
        await userAPI.delete(confirmTargetId)
        setNotif({ type: 'success', message: 'Akun dihapus' })
        await loadAccounts()
      } catch (err) {
        setNotif({ type: 'error', message: err.message || 'Terjadi kesalahan' })
      } finally {
        setConfirmOpen(false)
        setConfirmTargetId(null)
      }
    }
    doDelete()
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const payload = {
      username: formData.username,
      email: formData.email,
      password: formData.password,
      role: formData.role,
      status: formData.status,
      alamat: formData.alamat,
      no_hp: formData.no_hp,
    }

    // Frontend validation: password must be at least 6 chars when creating,
    // and when updating if a new password is provided
    if (!isEdit && (!payload.password || payload.password.length < 6)) {
      setNotif({ type: 'error', message: 'Password minimal 6 karakter' })
      return
    }
    if (isEdit && payload.password && payload.password.length > 0 && payload.password.length < 6) {
      setNotif({ type: 'error', message: 'Password minimal 6 karakter' })
      return
    }

    const save = async () => {
      try {
        if (isEdit && editId) {
          // If editing a pelanggan, don't send password field (admin requested hiding it)
          if (formData.role === 'pelanggan') {
            const { password, ...rest } = payload
            await userAPI.update(editId, rest)
          } else {
            await userAPI.update(editId, payload)
          }
          setNotif({ type: 'success', message: 'Akun berhasil diperbarui' })
        } else {
          await userAPI.create(payload)
          setNotif({ type: 'success', message: 'Akun berhasil dibuat' })
        }
        await loadAccounts()
        setShowModal(false)
      } catch (err) {
        setNotif({ type: 'error', message: err.message || 'Terjadi kesalahan' })
      }
    }

    save()
  }

  const loadAccounts = async () => {
    setLoadingAccounts(true)
    try {
      const j = await userAPI.getAll()
      const normalized = Array.isArray(j) ? j.map(a => ({ ...a, id: a._id || a.id })) : (j.users ? j.users.map(a => ({ ...a, id: a._id || a.id })) : [])
      setAccounts(normalized)
    } catch (e) {
      console.error(e)
    } finally {
      setLoadingAccounts(false)
    }
  }

  useEffect(() => {
    loadAccounts()
  }, [])

  // auto-clear notifications
  useEffect(() => {
    if (!notif) return
    const t = setTimeout(() => setNotif(null), 4000)
    return () => clearTimeout(t)
  }, [notif])

  return (
    <div className="min-h-screen bg-gray-50 font-poppins">
      <AdminSidebar collapsed={collapsed} onClose={() => setCollapsed(true)} />

      <div className={`transition-all ${collapsed ? 'md:ml-20' : 'md:ml-64'} ml-0`}>
        <Topbar collapsed={collapsed} toggleCollapse={() => setCollapsed(!collapsed)} />

        <main className="p-6">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-800">Manajemen Akun</h1>
              <p className="text-gray-500 mt-1">Kelola akun karyawan dan pelanggan</p>
            </div>
              {notif && (
                <div className={`mt-4 p-3 rounded ${notif.type === 'success' ? 'bg-green-50 border-l-4 border-green-500 text-green-700' : 'bg-red-50 border-l-4 border-red-500 text-red-700'}`}>
                  {notif.message}
                </div>
              )}
            <button
              onClick={handleAdd}
              className="flex items-center gap-2 bg-[#315E8A] text-white px-6 py-3 rounded-lg hover:bg-[#2b5577] transition"
            >
              <Plus size={20} />
              <span className="hidden sm:inline">Tambah Akun</span>
            </button>
          </div>

          {/* Search Bar */}
          <div className="mb-6">
            <input
              type="text"
              placeholder="Cari username, email, alamat atau nomor HP..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#315E8A]"
            />
          </div>

          {/* Table - Desktop */}
          <div className="hidden md:block bg-white rounded-xl shadow-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-[#315E8A] text-white">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Username</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Email</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Alamat</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">No.Telepon</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Role</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Status</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAccounts.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map((account, idx) => (
                    <tr key={account._id || account.id} className={`border-t hover:bg-gray-50 ${idx % 2 === 0 ? 'bg-gray-50' : ''}`}>
                      <td className="px-6 py-4 text-sm text-gray-800">{account.username}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{account.email}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{account.alamat || '-'}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{account.no_hp || '-'}</td>
                      <td className="px-6 py-4 text-sm">
                        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">
                          {account.role ? account.role.charAt(0).toUpperCase() + account.role.slice(1) : ''}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          account.status === 'Aktif'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {account.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm space-x-2">
                        <button
                          onClick={() => handleEdit(account)}
                          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg shadow-md hover:shadow-lg hover:bg-blue-600 transition font-medium"
                        >
                          <Edit size={16} />
                          <span className="hidden sm:inline">Edit</span>
                        </button>
                        <button
                          onClick={() => handleDelete(account._id || account.id)}
                          className="inline-flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-lg shadow-md hover:shadow-lg hover:bg-red-600 transition font-medium"
                        >
                          <Trash2 size={16} />
                          <span className="hidden sm:inline">Hapus</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination totalItems={filteredAccounts.length} itemsPerPage={itemsPerPage} currentPage={currentPage} setCurrentPage={setCurrentPage} />
          </div>

          {/* Cards - Mobile */}
          <div className="md:hidden space-y-4">
            {filteredAccounts.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map((account) => (
              <div key={account._id || account.id} className="bg-white rounded-lg shadow-md p-4 border-l-4 border-[#315E8A]">
                <div className="flex justify-between items-start mb-3">
                    <div>
                    <h3 className="font-bold text-gray-800">{account.username}</h3>
                    <p className="text-sm text-gray-600">{account.email}</p>
                    {account.alamat && <p className="text-sm text-gray-600">{account.alamat}</p>}
                    {account.no_hp && <p className="text-sm text-gray-600">{account.no_hp}</p>}
                  </div>
                  <div className="space-x-1">
                    <button
                      onClick={() => handleEdit(account)}
                      className="inline-flex items-center gap-1 px-3 py-2 bg-blue-500 text-white rounded-lg shadow-md hover:shadow-lg hover:bg-blue-600 transition text-xs font-medium"
                    >
                      <Edit size={14} />
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(account._id || account.id)}
                      className="inline-flex items-center gap-1 px-3 py-2 bg-red-500 text-white rounded-lg shadow-md hover:shadow-lg hover:bg-red-600 transition text-xs font-medium"
                    >
                      <Trash2 size={14} />
                      Hapus
                    </button>
                  </div>
                </div>
                <div className="flex gap-2">
                  <span className="px-2 py-1 rounded text-xs bg-blue-100 text-blue-800 font-semibold">
                    {account.role}
                  </span>
                  <span className={`px-2 py-1 rounded text-xs font-semibold ${
                    account.status === 'Aktif'
                      ? 'bg-green-100 text-green-800'
                      : 'bg-red-100 text-red-800'
                  }`}>
                    {account.status}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {filteredAccounts.length === 0 && (
            <div className="bg-white rounded-lg p-8 text-center">
              <p className="text-gray-500">Tidak ada akun ditemukan</p>
            </div>
          )}
        </main>
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Hapus Akun"
        message="Apakah Anda yakin ingin menghapus akun ini?"
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmOpen(false)}
      />

      {/* Modal Form */}
      {showModal && (
        <div className="fixed inset-0 backdrop-blur-sm bg-black/20 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold text-gray-800">
                {isEdit ? 'Edit Akun' : 'Tambah Akun'}
              </h2>
              <button onClick={() => setShowModal(false)}>
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Username</label>
                <input
                  type="text"
                  required
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#315E8A]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#315E8A]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Alamat</label>
                <input
                  type="text"
                  value={formData.alamat}
                  onChange={(e) => setFormData({ ...formData, alamat: e.target.value })}
                  placeholder="Alamat"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#315E8A]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nomor HP</label>
                <input
                  type="tel"
                  value={formData.no_hp}
                  onChange={(e) => setFormData({ ...formData, no_hp: e.target.value })}
                  placeholder="08xxxxxxxx"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#315E8A]"
                />
              </div>

              {!(isEdit && formData.role === 'pelanggan') && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                  <input
                    type="password"
                    required={!isEdit}
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder={isEdit ? "Kosongkan jika tidak ingin mengubah" : "Masukkan password"}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#315E8A]"
                  />
                  <p className="text-xs text-gray-500 mt-1">Minimal 6 karakter</p>
                  {isEdit && <p className="text-xs text-gray-400 mt-0.5">Kosongkan jika tidak ingin mengubah</p>}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#315E8A]"
                >
                  <option value="admin">Admin</option>
                  <option value="karyawan">Karyawan</option>
                  <option value="pelanggan">Pelanggan</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#315E8A]"
                >
                  <option>Aktif</option>
                  <option>Nonaktif</option>
                </select>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-[#315E8A] text-white rounded-lg hover:bg-[#2b5577] transition"
                >
                  {isEdit ? 'Update' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
