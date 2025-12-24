import mongoose from 'mongoose'
import dotenv from 'dotenv'
import User from '../models/UserModel.js'

dotenv.config()

const MONGO = process.env.MONGO_URI || 'mongodb://localhost:27017/putilaundry'

async function run() {
  await mongoose.connect(MONGO)
  const username = process.argv[2] || 'karyawan1'
  const user = await User.findOne({ username }).lean()
  if (!user) {
    console.log('No user found for', username)
  } else {
    const { password, ...rest } = user
    console.log('User document (password omitted):')
    console.log(JSON.stringify(rest, null, 2))
    console.log('Password field exists:', !!password)
  }
  process.exit(0)
}

run().catch(err => { console.error(err); process.exit(1) })
