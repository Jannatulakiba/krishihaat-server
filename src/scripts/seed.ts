import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import { User } from "../modules/user/user.model.js";
import { Crop } from "../modules/crop/crop.model.js";
import { Batch } from "../modules/batch/batch.model.js";
import { Order } from "../modules/order/order.model.js";
import { Payment } from "../modules/payment/payment.model.js";

// Replace these with your own ImgBB direct links
const image = (name: string) => `https://placehold.co/800x600/1f5c38/ffffff/png?text=${encodeURIComponent(name)}`;

const crops = [
  ["Himsagar Mango", "Fruit", "May to July"], ["Bombai Lychee", "Fruit", "May to June"],
  ["Chinigura Rice", "Rice & Grain", "November to December"], ["Sundarbans Honey", "Honey & Dairy", "April to June"],
  ["Hilsa", "Fish", "July to October"], ["Winter Tomato", "Vegetable", "December to March"],
  ["Red Chili", "Spice", "February to April"], ["Sylhet Orange", "Fruit", "November to January"],
];

const operators = [
  { email: "operator1@krishihaat.com", name: "Rahim Uddin", farmName: "Barind Mango Growers", district: "Rajshahi" },
  { email: "operator2@krishihaat.com", name: "Salma Khatun", farmName: "Haor Harvest Cooperative", district: "Sylhet" },
];
const buyer = { email: "buyer@krishihaat.com", name: "Nusrat Jahan", district: "Dhaka" };

// crop, operator, district, total kg, price, days until harvest, status, sold kg
type Row = [string, number, string, number, number, number, "open" | "dispatched" | "delivered", number];
const rows: Row[] = [
  ["Winter Tomato", 0, "Bogura", 500, 60, 20, "open", 25],
  ["Sylhet Orange", 1, "Sylhet", 300, 180, 15, "open", 20],
  ["Red Chili", 0, "Bogura", 200, 320, 60, "open", 0],
  ["Chinigura Rice", 0, "Dinajpur", 1000, 160, 30, "open", 50],
  ["Himsagar Mango", 0, "Rajshahi", 2000, 120, 165, "open", 40],
  ["Bombai Lychee", 0, "Dinajpur", 600, 250, 160, "open", 0],
  ["Sundarbans Honey", 1, "Khulna", 150, 900, 110, "open", 10],
  ["Hilsa", 1, "Barishal", 400, 1400, 200, "open", 0],
  ["Sylhet Orange", 1, "Moulvibazar", 20, 190, 10, "open", 20],
  ["Winter Tomato", 0, "Rajshahi", 30, 55, 12, "open", 30],
  ["Chinigura Rice", 1, "Sunamganj", 100, 155, -5, "dispatched", 40],
  ["Winter Tomato", 1, "Sylhet", 80, 50, -15, "delivered", 30],
  ["Sylhet Orange", 1, "Sylhet", 60, 170, -20, "delivered", 25],
];

async function signUp(email: string, name: string, extra: object) {
  const res = await fetch(`${process.env.CLIENT_URL}/api/auth/sign-up/email`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: process.env.CLIENT_URL! },
    body: JSON.stringify({ email, name, password: process.env.SEED_PASSWORD, ...extra }),
  });
  if (!res.ok && !(await User.exists({ email }))) throw new Error(`Sign up failed for ${email}: ${await res.text()}`);
}

async function seed() {
  if (!process.env.SEED_PASSWORD) throw new Error("Set SEED_PASSWORD");
  await connectDB();
  console.log("Database:", mongoose.connection.name);
  if (await Order.exists({ tranId: /^SEED/ })) throw new Error("Seed data already exists");

  for (const o of operators) {
    await signUp(o.email, o.name, { role: "operator", farmName: o.farmName, district: o.district, phone: "01700000000" });
    await User.updateOne({ email: o.email }, { role: "operator", isVerified: true });
  }
  await signUp(buyer.email, buyer.name, { role: "user", district: buyer.district, phone: "01800000000" });

  for (const [name, category, season] of crops) {
    await Crop.updateOne({ name }, { $setOnInsert: { category, season, image: image(name!), description: `${name} from Bangladeshi farms.`, isActive: true } }, { upsert: true });
  }

  for (const [i, [cropName, op, district, totalKg, pricePerKg, days, status, sold]] of rows.entries()) {
    const crop = (await Crop.findOne({ name: cropName }))!;
    const operator = operators[op]!;
    const harvestDate = new Date(Date.now() + days * 86400000);
    const batch = await Batch.create({
      cropId: crop._id, cropName, category: crop.category, title: `${district} ${cropName}`,
      description: `Grown in ${district} by ${operator.farmName}. Sorted and packed after harvest.`,
      image: crop.image, district, harvestDate, totalKg, availableKg: totalKg - sold, pricePerKg,
      minOrderKg: 5, deliveryCharge: 100, status,
      operatorName: operator.name, operatorEmail: operator.email, farmName: operator.farmName,
    });
    if (!sold) continue;

    const tranId = `SEED${Date.now()}${i}`;
    const totalAmount = sold * pricePerKg + 100;
    const order = await Order.create({
      batchId: batch._id, batchTitle: batch.title, cropName, image: crop.image, harvestDate,
      operatorEmail: operator.email, farmName: operator.farmName, buyerName: buyer.name, buyerEmail: buyer.email,
      buyerPhone: "01800000000", deliveryAddress: "House 10, Road 5, Dhanmondi", deliveryDistrict: buyer.district,
      quantityKg: sold, pricePerKg, deliveryCharge: 100, totalAmount, tranId,
      status: status === "open" ? "confirmed" : status, paymentStatus: "paid",
    });
    await Payment.create({
      orderId: order._id, batchId: batch._id, tranId, valId: `SEED-${i}`, amount: totalAmount, status: "VALID",
      cardType: "Sandbox seed", buyerEmail: buyer.email, operatorEmail: operator.email, cropName,
    });
  }
  console.log("Seed complete");
}

seed()
  .catch((e) => { console.error(e.message); process.exitCode = 1; })
  .finally(() => mongoose.disconnect());