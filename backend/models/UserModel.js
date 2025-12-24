import mongoose  from "mongoose";

const User = mongoose.Schema({
    username: {
        type: String,
        required: true,
        unique: true,
    },
    password:{
        type : String,
        required : true
    },
    role: {
        type: String,
        enum: ["admin", "karyawan", "pelanggan"],
        required: true,
    },
    no_hp: {
        type: String,
    },
    alamat: {
        type: String,
    },
    email: {
        type: String,
        unique: true,
        sparse: true,
    },
    status: {
        type: String,
        enum: ['Aktif', 'Nonaktif'],
        default: 'Aktif'
    },
});

// create indexes for unique fields
User.index({ username: 1 }, { unique: true })
User.index({ email: 1 }, { unique: true, sparse: true })

export default mongoose.model('Users', User)
