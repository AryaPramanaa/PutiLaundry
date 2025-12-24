import mongoose from "mongoose";

const Transaksi = mongoose.Schema({
    order_id : {
        type : mongoose.Schema.Types.ObjectId,
        ref : 'Orders',
        required : true
    },
    tanggal_transaksi : {
        type : Date,
        default : Date.now,
        required : true
    },
    metode_pembayaran : {
        type : String,
        enum : ["Tunai", "Transfer", "Kartu Kredit"],
        required : true
    },
    jumlah_bayar : {
        type : Number,
        required : true
    },
    status_pembayaran : {
        type : String,
        enum : ["Pending", "Menunggu", "Lunas", "Sebagian", "Batal"],
        required : true
    },
    midtrans_transaction_id : {
        type : String,
        default : null
    },
    midtrans_order_id : {
        type : String,
        default : null
    },
    payment_token : {
        type : String,
        default : null
    }
}, { timestamps: true });

export default mongoose.model("Transaksis", Transaksi)