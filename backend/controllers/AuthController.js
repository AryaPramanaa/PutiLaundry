import User from '../models/UserModel.js'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'

const JWT_SECRET = process.env.JWT_SECRET || 'putilaundry_secret'

export const register = async (req, res) => {
  try {
    const { username, password, email, role = 'pelanggan', no_hp, alamat, phone, address } = req.body

    if (!username || !password) {
      return res.status(400).json({ message: 'username and password required' })
    }

    const existing = await User.findOne({ $or: [{ username }, { email }] })
    if (existing) {
      if (existing.username === username) return res.status(400).json({ message: 'Username already taken' })
      if (email && existing.email === email) return res.status(400).json({ message: 'Email already in use' })
      return res.status(400).json({ message: 'Username or email already exists' })
    }

    const hashed = await bcrypt.hash(password, 10)
    // Support both phone/address (from frontend) and no_hp/alamat (direct API)
    const user = new User({ 
      username, 
      email, 
      password: hashed, 
      role,
      no_hp: no_hp || phone || '',
      alamat: alamat || address || '',
      status: 'Aktif'
    })
    await user.save()

    const userToReturn = user.toObject()
    delete userToReturn.password

    const token = jwt.sign({ id: user._id, username: user.username, role: user.role }, JWT_SECRET, { expiresIn: '7d' })

    res.status(201).json({ user: userToReturn, token })
  } catch (error) {
    // handle duplicate key errors gracefully
    if (error.code === 11000) {
      const key = Object.keys(error.keyValue || {})[0]
      return res.status(400).json({ message: key ? `${key} already exists` : 'Duplicate key' })
    }
    res.status(500).json({ message: error.message })
  }
}

export const login = async (req, res) => {
  try {
    const { username, password } = req.body

    if (!username || !password) {
      return res.status(400).json({ message: 'username and password required' })
    }

    // Cari user berdasarkan username
    const user = await User.findOne({ username })
    
    // Untuk keamanan, selalu berikan pesan yang sama
    // Tidak membedakan apakah username tidak ditemukan atau password salah
    if (!user) {
      return res.status(400).json({ message: 'Username atau password salah' })
    }

    // Cek status akun
    if (user.status === 'Nonaktif') {
      return res.status(403).json({ message: 'Akun belum aktif' })
    }

    // Verifikasi password
    const match = await bcrypt.compare(password, user.password)
    if (!match) {
      return res.status(400).json({ message: 'Username atau password salah' })
    }

    const userToReturn = user.toObject()
    delete userToReturn.password

    const token = jwt.sign({ id: user._id, username: user.username, role: user.role }, JWT_SECRET, { expiresIn: '7d' })

    res.status(200).json({ user: userToReturn, token })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

export default { register, login }
