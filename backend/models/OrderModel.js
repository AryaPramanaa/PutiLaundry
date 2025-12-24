import mongoose from "mongoose";

const Order = mongoose.Schema({
    pelanggan_id : {
        type : mongoose.Schema.Types.ObjectId,
        ref : 'Users',
        required : true
    },
    tanggal_order : {
        type : Date,
        default : Date.now,
        required : true
    },
    status_order : {
        type : String,
        enum : ["Menunggu", "Dikerjakan", "Selesai"],
        required : true,
        default : "Menunggu"
    },
    total_order : {
        type : Number,
        required : true
    },
    karyawan_id : {
        type : mongoose.Schema.Types.ObjectId,
        ref : 'Users',
        required : true
    }
}, { timestamps: true });

export default mongoose.model("Orders", Order)