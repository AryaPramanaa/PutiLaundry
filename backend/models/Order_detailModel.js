import mongoose from "mongoose";

const Order_detail = mongoose.Schema({
    order_id : {
        type : mongoose.Schema.Types.ObjectId,
        ref : 'Orders',
        required : true
    },
    layanan_id : {
        type : mongoose.Schema.Types.ObjectId,
        ref : 'Layanans',
        required : true
    },
    jumlah : {
        type : Number,
        required : true
    },
    subtotal : {
        type : Number,
        required : true
    }
}, { timestamps: true });

export default mongoose.model("Order_details", Order_detail)
