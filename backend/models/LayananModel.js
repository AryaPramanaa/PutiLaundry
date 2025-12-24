import mongoose from "mongoose";

const Layanan = mongoose.Schema({
    nama_layanan : {
        type : String,
        required : true
    },
    harga : {
        type : Number,
        required : true
    },
    satuan : {
        type : String,
        required : true
    }
}, { timestamps: true })

export default mongoose.model('Layanans', Layanan)