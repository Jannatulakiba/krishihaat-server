import express from "express";
import cors from "cors";
import { connectDB } from "./config/db.js";
import { errorHandler } from "./middlewares/error.js";
import cropRoutes from "./modules/crop/crop.route.js";
import batchRoutes from "./modules/batch/batch.route.js";
import orderRoutes from "./modules/order/order.route.js";
import paymentRoutes from "./modules/payment/payment.route.js";
import adminRoutes from "./modules/admin/admin.route.js";
import operatorRoutes from "./modules/operator/operator.route.js";
import userRoutes from "./modules/user/user.route.js";
import aiRoutes from "./modules/ai/ai.route.js";

const app = express();

const allowedOrigins = [
    process.env.CLIENT_URL,
    "http://localhost:3000",
    "https://krishihaat-client-rouge.vercel.app",
]
    .filter((origin): origin is string => Boolean(origin))
    .map((origin) => origin.trim().replace(/\/+$/, ""));

app.use(cors({ origin: allowedOrigins }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(async (_req, _res, next) => { await connectDB(); next(); });

app.get("/", (_req, res) => { res.send("KrishiHaat API running"); });
app.use("/api/admin", adminRoutes);
app.use("/api", operatorRoutes);
app.use("/api/user", userRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/crops", cropRoutes);
app.use("/api/batches", batchRoutes);
app.use((_req, res) => res.status(404).json({ message: "Not found" }));
app.use(errorHandler);

if (!process.env.VERCEL) app.listen(process.env.PORT || 5000, () => console.log("Server ready"));
export default app;