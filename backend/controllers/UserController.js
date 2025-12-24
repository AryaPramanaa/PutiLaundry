import User from '../models/UserModel.js'
import bcrypt from 'bcrypt'

// GET all users
export const getUsers = async (req, res) => {
  try {
    const users = await User.find().select('-password')
    res.status(200).json(users)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// GET user by ID
export const getUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password')
    if (!user) return res.status(404).json({ message: 'User not found' })
    res.status(200).json(user)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// CREATE user
export const createUser = async (req, res) => {
  const { username, email, password, role, no_hp, alamat, status } = req.body

  // Basic validation
  if (!username || !password || !role) {
    return res.status(400).json({ message: 'username, password and role are required' })
  }

  // Password length validation
  if (typeof password === 'string' && password.length < 6) {
    return res.status(400).json({ message: 'Password minimal 6 karakter' })
  }

  try {
    // Check if username already exists
    const existingUser = await User.findOne({ $or: [{ username }, { email }] })
    if (existingUser) {
      if (existingUser.username === username) return res.status(400).json({ message: 'Username already exists' })
      if (email && existingUser.email === email) return res.status(400).json({ message: 'Email already exists' })
      return res.status(400).json({ message: 'Username or email already exists' })
    }

    const hashed = await bcrypt.hash(password, 10)

    const newUser = new User({
      username,
      email,
      password: hashed,
      role,
      no_hp,
      alamat,
      status: status || 'Aktif'
    })

    await newUser.save()
    const userToReturn = newUser.toObject()
    delete userToReturn.password
    res.status(201).json({ message: 'User created successfully', user: userToReturn })
  } catch (error) {
    if (error.code === 11000) {
      const key = Object.keys(error.keyValue || {})[0]
      return res.status(400).json({ message: key ? `${key} already exists` : 'Duplicate key' })
    }
    res.status(500).json({ message: error.message })
  }
}

// UPDATE user
export const updateUser = async (req, res) => {
  try {
    const { username, email, role, no_hp, alamat, status, password } = req.body

    // check for username/email conflicts with other users
    if (username) {
      const u = await User.findOne({ username })
      if (u && u._id.toString() !== req.params.id) return res.status(400).json({ message: 'Username already exists' })
    }
    if (email) {
      const e = await User.findOne({ email })
      if (e && e._id.toString() !== req.params.id) return res.status(400).json({ message: 'Email already exists' })
    }

    const updateFields = { username, email, role, no_hp, alamat, status }
    if (password) {
      if (typeof password === 'string' && password.length < 6) {
        return res.status(400).json({ message: 'Password minimal 6 karakter' })
      }
      updateFields.password = await bcrypt.hash(password, 10)
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.params.id,
      updateFields,
      { new: true }
    ).select('-password')

    if (!updatedUser) return res.status(404).json({ message: 'User not found' })

    res.status(200).json({ message: 'User updated successfully', user: updatedUser })
  } catch (error) {
    if (error.code === 11000) {
      const key = Object.keys(error.keyValue || {})[0]
      return res.status(400).json({ message: key ? `${key} already exists` : 'Duplicate key' })
    }
    res.status(500).json({ message: error.message })
  }
}

// DELETE user
export const deleteUser = async (req, res) => {
  try {
    const deletedUser = await User.findByIdAndDelete(req.params.id)
    if (!deletedUser) return res.status(404).json({ message: 'User not found' })

    res.status(200).json({ message: 'User deleted successfully', user: deletedUser })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}
