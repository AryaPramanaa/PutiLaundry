import mongoose from 'mongoose'
import dotenv from 'dotenv'
import bcrypt from 'bcrypt'
import User from '../models/UserModel.js'

dotenv.config()

const MONGO = process.env.MONGO_URI || 'mongodb://localhost:27017/putilaundry'

async function run() {
  await mongoose.connect(MONGO, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })

  const username = process.env.ADMIN_USERNAME || 'admin'
  const password = process.env.ADMIN_PASSWORD || 'admin'
  const alamat = process.env.ADMIN_ALAMAT || 'Jl. Admin No.1'
  const no_hp = process.env.ADMIN_PHONE || process.env.ADMIN_NO_HP || ''
  const email = process.env.ADMIN_EMAIL || process.env.ADMIN_EMAIL_ADDRESS || undefined

  let existing = await User.findOne({ username })
  if (!existing && email) {
    existing = await User.findOne({ email })
  }
  if (existing) {
    console.log('Admin user already exists:', existing.username || username)
    process.exit(0)
  }

  const hashed = await bcrypt.hash(password, 10)
  const adminData = { username, password: hashed, role: 'admin', alamat, no_hp }
  if (email) adminData.email = email
  const admin = new User(adminData)
  await admin.save()
  console.log('Admin user created:')
  console.log('  username:', username)
  console.log('  password:', password)
  if (email) console.log('  email:', email)
  if (alamat) console.log('  alamat:', alamat)
  if (no_hp) console.log('  no_hp:', no_hp)
  process.exit(0)
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
