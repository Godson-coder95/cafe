import "dotenv/config";
import express from "express";
import helmet from "helmet";
import cors from "cors";
import rateLimit from "express-rate-limit";
import { Pool } from "pg";
import { Resend } from "resend";
import { z } from "zod";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const port = Number(process.env.PORT || 4000);
const isProduction = process.env.NODE_ENV === "production";
const __dirname = path.dirname(fileURLToPath(import.meta.url));

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is required. Add it to your server environment.");
  process.exit(1);
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: true } : undefined,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000
});

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

app.disable("x-powered-by");
app.use(helmet({
  crossOriginResourcePolicy: { policy: "same-site" },
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'"],
      objectSrc: ["'none'"],
      frameAncestors: ["'none'"],
      upgradeInsecureRequests: isProduction ? [] : null
    }
  }
}));

const allowedOrigins = (process.env.APP_ORIGIN || "http://localhost:5173")
  .split(",").map(v => v.trim()).filter(Boolean);
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error("Origin not allowed"));
  },
  methods: ["GET", "POST"],
  allowedHeaders: ["Content-Type"],
  credentials: false
}));
app.use(express.json({ limit: "20kb" }));
app.use("/api/", rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Too many requests. Please wait and try again." }
}));

const text = (max) => z.string().trim().min(1).max(max);
const phoneSchema = z.string().trim().regex(/^[+0-9()\-\s]{8,20}$/, "Enter a valid phone number.");
const emailSchema = z.string().trim().email().max(254);
const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v => {
  const d = new Date(`${v}T00:00:00+05:30`);
  return !Number.isNaN(d.getTime()) && v >= new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}, "Choose today or a future date.");

const orderSchema = z.object({
  customerName: text(80),
  phone: phoneSchema,
  email: emailSchema,
  pickupDate: dateSchema,
  pickupTime: z.string().regex(/^(0[9]|1[0-9]|2[0-1]):[0-5][0-9]$/, "Choose a pickup time between 09:00 and 21:59."),
  items: z.array(z.object({
    id: text(40), name: text(100), quantity: z.number().int().min(1).max(20),
    price: z.number().positive().max(10000)
  })).min(1).max(20),
  website: z.string().max(0).optional().default("")
});

const eventSchema = z.object({
  customerName: text(80),
  phone: phoneSchema,
  email: emailSchema,
  eventType: z.enum(["Birthday", "Anniversary", "Surprise celebration", "Other celebration"]),
  eventDate: dateSchema,
  eventTime: z.string().regex(/^(0[9]|1[0-9]|2[0-1]):[0-5][0-9]$/),
  guests: z.number().int().min(1).max(200),
  message: z.string().trim().max(1000).optional().default(""),
  website: z.string().max(0).optional().default("")
});

function makeReference(prefix) {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
}

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

async function notifyCafe(subject, rows) {
  if (!resend || !process.env.CAFE_NOTIFICATION_EMAIL || !process.env.EMAIL_FROM) {
    console.warn("Email not sent: configure Resend and cafe email environment variables.");
    return;
  }
  const html = `<div style="font-family:Arial,sans-serif;line-height:1.6">
    <h2>${escapeHtml(subject)}</h2>
    ${rows.map(([label, value]) => `<p><strong>${escapeHtml(label)}:</strong> ${escapeHtml(value)}</p>`).join("")}
    <p style="color:#777">This notification contains customer-submitted information. Handle it privately.</p>
  </div>`;
  try {
    await resend.emails.send({
      from: process.env.EMAIL_FROM,
      to: [process.env.CAFE_NOTIFICATION_EMAIL],
      subject,
      html
    });
  } catch (error) {
    // Do not log the customer payload or secret values.
    console.error("Email notification failed:", error?.message || "Unknown email error");
  }
}

app.get("/api/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", service: "Coffee Tales API" });
  } catch {
    res.status(503).json({ status: "unavailable" });
  }
});

app.post("/api/orders", async (req, res) => {
  const parsed = orderSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Please check the order details and try again." });
  if (parsed.data.website) return res.status(400).json({ error: "Unable to process request." });

  const data = parsed.data;
  const total = data.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  if (!Number.isFinite(total) || total > 100000) return res.status(400).json({ error: "Order total is invalid." });

  const reference = makeReference("CT");
  try {
    await pool.query(
      `INSERT INTO orders (reference, customer_name, phone, email, pickup_date, pickup_time, items, total_amount)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [reference, data.customerName, data.phone, data.email, data.pickupDate, data.pickupTime,
       JSON.stringify(data.items), total]
    );
    await notifyCafe(`New Coffee Tales order: ${reference}`, [
      ["Order reference", reference], ["Customer", data.customerName], ["Phone", data.phone],
      ["Email", data.email], ["Pickup", `${data.pickupDate} at ${data.pickupTime}`],
      ["Items", data.items.map(i => `${i.name} x ${i.quantity}`).join(", ")],
      ["Total", `₹${total.toFixed(2)}`]
    ]);
    res.status(201).json({ message: "Order received. The café will contact you to confirm availability.", reference });
  } catch (error) {
    console.error("Order save failed:", error?.message || "Unknown database error");
    res.status(500).json({ error: "We could not save your order. Please try again later." });
  }
});

app.post("/api/events", async (req, res) => {
  const parsed = eventSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Please check the event details and try again." });
  if (parsed.data.website) return res.status(400).json({ error: "Unable to process request." });

  const data = parsed.data;
  const reference = makeReference("EV");
  try {
    await pool.query(
      `INSERT INTO event_requests (reference, customer_name, phone, email, event_type, event_date, event_time, guests, message)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [reference, data.customerName, data.phone, data.email, data.eventType,
       data.eventDate, data.eventTime, data.guests, data.message]
    );
    await notifyCafe(`New Coffee Tales event enquiry: ${reference}`, [
      ["Reference", reference], ["Customer", data.customerName], ["Phone", data.phone],
      ["Email", data.email], ["Celebration", data.eventType],
      ["Date and time", `${data.eventDate} at ${data.eventTime}`],
      ["Guests", String(data.guests)], ["Special request", data.message || "None"]
    ]);
    res.status(201).json({ message: "Your celebration enquiry has been received. The café will contact you to discuss the details.", reference });
  } catch (error) {
    console.error("Event save failed:", error?.message || "Unknown database error");
    res.status(500).json({ error: "We could not save your enquiry. Please try again later." });
  }
});

if (isProduction) {
  const distPath = path.resolve(__dirname, "../dist");
  app.use(express.static(distPath, { index: false, maxAge: "1h" }));
  app.get("*", (_req, res) => res.sendFile(path.join(distPath, "index.html")));
}

app.use((err, _req, res, _next) => {
  console.error("Request rejected:", err?.message || "Unknown error");
  res.status(403).json({ error: "Request could not be processed." });
});

app.listen(port, () => console.log(`Coffee Tales server listening on ${port}`));
