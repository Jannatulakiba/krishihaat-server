/**
 * Idempotent seed for the Krishihat database.
 *
 * - Upserts by stable keys (crop name, batch title+operator, order tranId prefix,
 *   user email) — running it twice never creates duplicates and never deletes
 *   anything, including data you added by hand.
 * - Creates BetterAuth users + credential accounts directly in MongoDB, so the
 *   Next.js client does not need to be running.
 * - Replaces placehold.co placeholder images with free-license Wikimedia
 *   Commons photos (each verified HTTP 200 at seed-writing time).
 * - `--dry-run` prints the exact changes without writing anything.
 *
 * Usage:
 *   npm run seed -- --dry-run   # preview only
 *   npm run seed                # preview, then apply
 *
 * SEED_PASSWORD is only required when a seed account still has to be created;
 * existing accounts keep their current password.
 *
 * Image credits (Wikimedia Commons, free license):
 *   Mangos - single and halved.jpg            CC BY-SA 4.0
 *   Lychee fruits and seed.jpg                CC BY-SA 4.0
 *   Chinigura - ... - Paddy - DSC00610.jpg    CC BY-SA 4.0
 *   Fresh honeycomb dripping honey India.jpg  CC BY-SA 4.0
 *   Hilsa fishes of Padma river.jpg           CC BY 4.0
 *   Ripe tomato on tomato plant... (CC0)
 *   Basket of chili peppers in Laos.jpg       CC BY-SA 4.0
 *   Oranges - whole-halved-segment.jpg        CC BY-SA 4.0
 */
import mongoose from "mongoose";
import { randomBytes, scrypt } from "node:crypto";
import { connectDB } from "../config/db.js";
import { Crop } from "../modules/crop/crop.model.js";
import { Batch } from "../modules/batch/batch.model.js";
import { Order } from "../modules/order/order.model.js";
import { Payment } from "../modules/payment/payment.model.js";

const dryRun = process.argv.includes("--dry-run");

// Same algorithm BetterAuth uses: NFKC password, hex salt, scrypt N=16384 r=16 p=1.
function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  return new Promise((resolve, reject) => {
    scrypt(password.normalize("NFKC"), salt, 64, { N: 16384, r: 16, p: 1, maxmem: 128 * 16384 * 16 * 2 },
      (err, key) => (err ? reject(err) : resolve(`${salt}:${key.toString("hex")}`)));
  });
}

// Free-license photos, verified HTTP 200 (see credits above).
const images: Record<string, string> = {
  "Himsagar Mango": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/74/Mangos_-_single_and_halved.jpg/960px-Mangos_-_single_and_halved.jpg",
  "Bombai Lychee": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5c/Lychee_fruits_and_seed.jpg/960px-Lychee_fruits_and_seed.jpg",
  "Chinigura Rice": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a0/Chinigura_-_%E0%A6%9A%E0%A6%BF%E0%A6%A8%E0%A6%BF%E0%A6%97%E0%A7%81%E0%A6%A1%E0%A6%BC%E0%A6%BE_-_Paddy_-_DSC00610.jpg/960px-Chinigura_-_%E0%A6%9A%E0%A6%BF%E0%A6%A8%E0%A6%BF%E0%A6%97%E0%A7%81%E0%A6%A1%E0%A6%BC%E0%A6%BE_-_Paddy_-_DSC00610.jpg",
  "Sundarbans Honey": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e6/Fresh_honeycomb_dripping_honey_India.jpg/960px-Fresh_honeycomb_dripping_honey_India.jpg",
  "Hilsa": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8d/Hilsa_fishes_of_Padma_river.jpg/960px-Hilsa_fishes_of_Padma_river.jpg",
  "Winter Tomato": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/61/Ripe_tomato_on_tomato_plant_in_home_garden.jpg/960px-Ripe_tomato_on_tomato_plant_in_home_garden.jpg",
  "Red Chili": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e3/Basket_of_chili_peppers_in_Laos.jpg/960px-Basket_of_chili_peppers_in_Laos.jpg",
  "Sylhet Orange": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e3/Oranges_-_whole-halved-segment.jpg/960px-Oranges_-_whole-halved-segment.jpg",
};

const crops = [
  ["Himsagar Mango", "Fruit", "May to July"], ["Bombai Lychee", "Fruit", "May to June"],
  ["Chinigura Rice", "Rice & Grain", "November to December"], ["Sundarbans Honey", "Honey & Dairy", "April to June"],
  ["Hilsa", "Fish", "July to October"], ["Winter Tomato", "Vegetable", "December to March"],
  ["Red Chili", "Spice", "February to April"], ["Sylhet Orange", "Fruit", "November to January"],
] as const;

type SeedUser = {
  email: string; name: string; role: "admin" | "operator" | "user";
  isVerified: boolean; phone: string; district: string; farmName?: string;
};
const users: SeedUser[] = [
  { email: "admin@krishihaat.com", name: "KrishiHaat Admin", role: "admin", isVerified: true, phone: "01700000001", district: "Dhaka" },
  { email: "operator1@krishihaat.com", name: "Rahim Uddin", role: "operator", isVerified: true, phone: "01700000000", district: "Rajshahi", farmName: "Barind Mango Growers" },
  { email: "operator2@krishihaat.com", name: "Salma Khatun", role: "operator", isVerified: true, phone: "01700000000", district: "Sylhet", farmName: "Haor Harvest Cooperative" },
  { email: "buyer@krishihaat.com", name: "Nusrat Jahan", role: "user", isVerified: false, phone: "01800000000", district: "Dhaka" },
];

const operators = [
  { email: "operator1@krishihaat.com", name: "Rahim Uddin", farmName: "Barind Mango Growers" },
  { email: "operator2@krishihaat.com", name: "Salma Khatun", farmName: "Haor Harvest Cooperative" },
];

// crop, operator index, district, total kg, price/kg, days until harvest, status, sold kg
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

type Action = "create" | "update";
type Change = { coll: string; action: Action; key: string; detail: string; run: () => Promise<void> };
const changes: Change[] = [];
const note = (coll: string, action: Action, key: string, detail: string, run: () => Promise<void>) =>
  changes.push({ coll, action, key, detail, run });

const isPlaceholder = (url?: string) => !url || url.includes("placehold.co") || url.includes("placehold");

async function seed() {
  await connectDB();
  const db = mongoose.connection.db!;
  console.log(`Database: ${db.databaseName}${dryRun ? "  (dry run — nothing will be written)" : ""}`);

  // ---------- users + credential accounts (BetterAuth collections) ----------
  const userCol = db.collection("user");
  const accountCol = db.collection("account");
  const existingUsers = await userCol.find({ email: { $in: users.map((u) => u.email) } }).toArray();
  let needsPassword = false;
  for (const u of users) {
    const found = existingUsers.find((e) => e.email === u.email);
    if (!found) { needsPassword = true; continue; }
    const hasCred = await accountCol.findOne({ userId: found._id, providerId: "credential" });
    if (!hasCred) needsPassword = true;
  }
  if (needsPassword && !process.env.SEED_PASSWORD)
    throw new Error("SEED_PASSWORD is not set. Add it to krishihaat-server/.env (never commit it) and re-run.");

  for (const u of users) {
    const found = existingUsers.find((e) => e.email === u.email);
    if (!found) {
      note("user", "create", u.email, `role=${u.role} verified=${u.isVerified}`, async () => {
        const password = process.env.SEED_PASSWORD!;
        const hash = await hashPassword(password);
        const now = new Date();
        const { insertedId } = await userCol.insertOne({
          name: u.name, email: u.email, emailVerified: true, image: "",
          createdAt: now, updatedAt: now,
          role: u.role, isVerified: u.isVerified, phone: u.phone, district: u.district,
          ...(u.farmName ? { farmName: u.farmName } : {}),
        });
        await accountCol.insertOne({
          accountId: String(insertedId), providerId: "credential", userId: insertedId,
          password: hash, createdAt: now, updatedAt: now,
        });
      });
      continue;
    }
    // Existing seed account: ensure role/verification, fill missing profile gaps only.
    const set: Record<string, unknown> = {};
    if (found.role !== u.role) set.role = u.role;
    if (found.isVerified !== u.isVerified) set.isVerified = u.isVerified;
    if (u.farmName && !found.farmName) set.farmName = u.farmName;
    if (!found.district && u.district) set.district = u.district;
    if (!found.phone && u.phone) set.phone = u.phone;
    if (Object.keys(set).length)
      note("user", "update", u.email, Object.keys(set).join(", "), async () => {
        await userCol.updateOne({ _id: found._id }, { $set: set });
      });
  }

  // ---------- crops ----------
  for (const [name, category, season] of crops) {
    const image = images[name]!;
    const found = await Crop.findOne({ name }).lean();
    if (!found) {
      note("crops", "create", name, category, async () => {
        await Crop.updateOne({ name }, { $setOnInsert: {
          name, category, season, image, isActive: true,
          description: `${name} from Bangladeshi farms, harvested in season.`,
        } }, { upsert: true });
      });
      continue;
    }
    const set: Record<string, unknown> = {};
    if (isPlaceholder(found.image)) set.image = image;           // swap broken placeholder
    if (!found.season) set.season = season;
    if (!found.description) set.description = `${name} from Bangladeshi farms, harvested in season.`;
    if (Object.keys(set).length)
      note("crops", "update", name, Object.keys(set).join(", "), async () => {
        await Crop.updateOne({ name }, { $set: set });
      });
  }

  // ---------- batches ----------
  for (const [cropName, opIdx, district, totalKg, pricePerKg, days, status, sold] of rows) {
    const operator = operators[opIdx]!;
    const title = `${district} ${cropName}`;
    const found = await Batch.findOne({ title, operatorEmail: operator.email }).lean();
    if (!found) {
      note("batches", "create", title, `${totalKg}kg @ ৳${pricePerKg} (${status})`, async () => {
        const crop = await Crop.findOne({ name: cropName });
        if (!crop) throw new Error(`Crop missing during apply: ${cropName}`);
        await Batch.create({
          cropId: crop._id, cropName, category: crop.category, title,
          description: `Grown in ${district} by ${operator.farmName}. Sorted and packed after harvest.`,
          image: images[cropName]!, district, harvestDate: new Date(Date.now() + days * 86400000),
          totalKg, availableKg: totalKg - sold, pricePerKg, minOrderKg: 5, deliveryCharge: 100, status,
          operatorName: operator.name, operatorEmail: operator.email, farmName: operator.farmName,
        });
      });
      continue;
    }
    // Existing batch: only upgrade a broken placeholder image. Never touch
    // availableKg/harvestDate/status — real orders may have changed them.
    if (isPlaceholder(found.image))
      note("batches", "update", title, "image", async () => {
        const crop = await Crop.findOne({ name: cropName });
        await Batch.updateOne({ _id: found._id }, { $set: { image: crop?.image ?? images[cropName]! } });
      });  }

  // ---------- orders + payments (only for rows with sold kg) ----------
  for (const [i, [cropName, opIdx, district, , pricePerKg, , status, sold]] of rows.entries()) {
    if (!sold) continue;
    const operator = operators[opIdx]!;
    const title = `${district} ${cropName}`;
    const totalAmount = sold * pricePerKg + 100;
    const existing = await Order.findOne({ batchTitle: title, buyerEmail: "buyer@krishihaat.com", tranId: /^SEED/ }).lean();
    if (existing) {
      const pay = await Payment.findOne({ tranId: existing.tranId }).lean();
      const existingTran = String(existing.tranId);
      if (!pay)
        note("payments", "create", existingTran, `৳${totalAmount} VALID`, async () => {
          await Payment.create({
            orderId: existing._id, batchId: existing.batchId, tranId: existingTran,
            valId: `SEED-${i}`, amount: existing.totalAmount, status: "VALID",
            cardType: "Sandbox seed", buyerEmail: "buyer@krishihaat.com",
            operatorEmail: operator.email, cropName,
          });
        });
      continue;
    }
    const tranId = `SEED-${String(i).padStart(4, "0")}`;
    note("orders", "create", title, `${sold}kg ৳${totalAmount} (${status})`, async () => {
      const batch = await Batch.findOne({ title, operatorEmail: operator.email });
      if (!batch) throw new Error(`Batch missing during apply: ${title}`);
      const order = await Order.create({
        batchId: batch._id, batchTitle: title, cropName, image: images[cropName]!,
        harvestDate: batch.harvestDate, operatorEmail: operator.email, farmName: batch.farmName,
        buyerName: "Nusrat Jahan", buyerEmail: "buyer@krishihaat.com", buyerPhone: "01800000000",
        deliveryAddress: "House 10, Road 5, Dhanmondi", deliveryDistrict: "Dhaka",
        quantityKg: sold, pricePerKg, deliveryCharge: 100, totalAmount, tranId,
        status: status === "open" ? "confirmed" : status, paymentStatus: "paid",
      });
      await Payment.create({
        orderId: order._id, batchId: batch._id, tranId, valId: `SEED-${i}`, amount: totalAmount,
        status: "VALID", cardType: "Sandbox seed", buyerEmail: "buyer@krishihaat.com",
        operatorEmail: operator.email, cropName,
      });
    });
  }

  // ---------- report ----------
  const counts: Record<string, Record<string, number>> = {};
  for (const c of changes) {
    counts[c.coll] ??= { create: 0, update: 0 };
    counts[c.coll][c.action]++;
    console.log(`${c.action === "create" ? "+" : "~"} ${c.coll.padEnd(8)} ${c.key}  [${c.detail}]`);
  }
  const total = changes.length;
  if (!total) console.log("Nothing to do — database already matches the seed.");
  else if (dryRun) console.log(`\nDry run: ${total} change(s) planned, nothing written. Re-run without --dry-run to apply.`);
  else {
    for (const c of changes) await c.run();
    const [uC, cC, bC, oC, pC] = await Promise.all([
      db.collection("user").countDocuments(), Crop.countDocuments(), Batch.countDocuments(),
      Order.countDocuments(), Payment.countDocuments(),
    ]);
    console.log(`\nApplied ${total} change(s).`);
    console.log(`Now in DB: ${uC} users, ${cC} crops, ${bC} batches, ${oC} orders, ${pC} payments.`);
    console.log("Seed accounts keep any password you set earlier; new ones use SEED_PASSWORD.");
  }
}

seed()
  .catch((e) => { console.error(e.message); process.exitCode = 1; })
  .finally(() => mongoose.disconnect());
