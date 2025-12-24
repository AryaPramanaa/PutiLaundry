import express from "express"
import cors from "cors"
import mongoose from "mongoose"
import dotenv from "dotenv"

// Load environment variables first
dotenv.config()

import UserRoute from "./routes/UserRoute.js"
import AuthRoute from "./routes/AuthRoute.js"
import LayananRoute from "./routes/LayananRoute.js"
import OrderRoute from "./routes/OrderRoute.js"
import Order_detailRoute from "./routes/Order_detailRoute.js"
import TransaksiRoute from "./routes/TransaksiRoute.js"
import PaymentRoute from "./routes/PaymentRoute.js"

const app = express()
mongoose.connect("mongodb://localhost:27017/putilaundry",{
    useNewUrlParser: true,
    useUnifiedTopology: true
});
const db = mongoose.connection
db.on("error",(error) => console.log(error));
db.once("open",() => console.log("Database connected...."))

app.use(cors());
app.use(express.json());

// Routes
app.use("/api", UserRoute)
app.use("/api/auth", AuthRoute)
app.use("/api", LayananRoute)
app.use("/api", OrderRoute)
app.use("/api", Order_detailRoute)
app.use("/api", TransaksiRoute)
app.use("/api", PaymentRoute)

app.listen(5000, ()=>console.info("Server berhasil running.."))