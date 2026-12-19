const UPI_ID = "jishankrmodak-1@oksbi";
const PAYEE_NAME = "Jolkhabar Tiffin Corner";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders },
  });
}

async function hashPassword(password, salt) {
  const enc = new TextEncoder();
  const data = enc.encode(password + ":" + salt);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function generateToken() {
  const arr = new Uint8Array(24);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function getUserFromRequest(request, env) {
  const auth = request.headers.get("Authorization") || "";
  if (!auth.startsWith("Bearer ")) return null;
  const token = auth.slice(7).trim();
  if (!token) return null;
  return await env.DB.prepare(
    `SELECT u.id, u.name, u.email, u.created_at
     FROM sessions s
     JOIN users u ON s.user_id = u.id
     WHERE s.token = ?`
  )
    .bind(token)
    .first();
}

async function sendBrevoEmail(env, toEmail, subject, htmlContent) {
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "api-key": env.BREVO_API_KEY,
    },
    body: JSON.stringify({
      sender: {
        name: PAYEE_NAME,
        email: env.SENDER_EMAIL || "no-reply@jolkhabar.dpdns.org",
      },
      to: [{ email: toEmail }],
      subject,
      htmlContent,
    }),
  });
  return res.ok;
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    const url = new URL(request.url);
    const path = url.pathname;

    try {
      if (path === "/api/send-otp" && request.method === "POST") {
        const { email } = await request.json();
        if (!email || !email.includes("@")) {
          return json({ error: "Enter a valid email address." }, 400);
        }
        const normalized = email.trim().toLowerCase();
        const code = String(Math.floor(100000 + Math.random() * 900000));
        const expiresAt = Date.now() + 10 * 60 * 1000;

        await env.DB.prepare(
          `INSERT INTO otps (email, code, expires_at)
           VALUES (?, ?, ?)
           ON CONFLICT(email) DO UPDATE SET code = excluded.code, expires_at = excluded.expires_at`
        )
          .bind(normalized, code, expiresAt)
          .run();

        const sent = await sendBrevoEmail(
          env,
          normalized,
          `Your Jolkhabar OTP: ${code}`,
          `<div style="font-family:sans-serif;padding:16px;">
             <h2>${PAYEE_NAME}</h2>
             <p>Your 6-digit OTP is:</p>
             <h1 style="letter-spacing:4px;color:#2874f0;">${code}</h1>
             <p>Valid for 10 minutes.</p>
           </div>`
        );

        if (!sent) {
          return json({ error: "Brevo email failed. Check BREVO_API_KEY and SENDER_EMAIL." }, 500);
        }
        return json({ ok: true, message: "OTP sent to your email." });
      }

      if (path === "/api/register" && request.method === "POST") {
        const { name, email, password, otp } = await request.json();
        if (!name || !email || !password || !otp) {
          return json({ error: "All fields including OTP are required." }, 400);
        }
        const normalized = email.trim().toLowerCase();
        const otpRow = await env.DB.prepare("SELECT code, expires_at FROM otps WHERE email = ?")
          .bind(normalized)
          .first();

        if (!otpRow || otpRow.code !== String(otp).trim() || Date.now() > otpRow.expires_at) {
          return json({ error: "Invalid or expired OTP." }, 400);
        }

        const existing = await env.DB.prepare("SELECT id FROM users WHERE email = ?")
          .bind(normalized)
          .first();
        if (existing) {
          return json({ error: "Email already registered. Please login." }, 409);
        }

        const pwHash = await hashPassword(password, env.MASTER_KEY || "jolkhabar-salt");
        const result = await env.DB.prepare(
          "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)"
        )
          .bind(name.trim(), normalized, pwHash)
          .run();

        await env.DB.prepare("DELETE FROM otps WHERE email = ?").bind(normalized).run();

        const token = generateToken();
        await env.DB.prepare("INSERT INTO sessions (token, user_id) VALUES (?, ?)")
          .bind(token, result.meta.last_row_id)
          .run();

        return json({
          ok: true,
          token,
          user: { id: result.meta.last_row_id, name: name.trim(), email: normalized },
        });
      }

      if (path === "/api/login" && request.method === "POST") {
        const { email, password } = await request.json();
        if (!email || !password) {
          return json({ error: "Email and password are required." }, 400);
        }
        const normalized = email.trim().toLowerCase();
        const user = await env.DB.prepare(
          "SELECT id, name, email, password_hash FROM users WHERE email = ?"
        )
          .bind(normalized)
          .first();
        if (!user) return json({ error: "Account not found." }, 401);

        const pwHash = await hashPassword(password, env.MASTER_KEY || "jolkhabar-salt");
        if (pwHash !== user.password_hash) {
          return json({ error: "Wrong password." }, 401);
        }

        const token = generateToken();
        await env.DB.prepare("INSERT INTO sessions (token, user_id) VALUES (?, ?)")
          .bind(token, user.id)
          .run();

        return json({
          ok: true,
          token,
          user: { id: user.id, name: user.name, email: user.email },
        });
      }

      if (path === "/api/orders" && request.method === "POST") {
        const user = await getUserFromRequest(request, env);
        if (!user) return json({ error: "Please login first." }, 401);

        const { items, totalAmount, paymentMethod, masterKeyOverride } = await request.json();
        if (!Array.isArray(items) || items.length === 0) {
          return json({ error: "Cart is empty." }, 400);
        }

        const method = paymentMethod || "UPI";
        let status = "AWAITING UPI VERIFICATION";
        if (masterKeyOverride && masterKeyOverride === env.MASTER_KEY) {
          status = "PAID (MASTER KEY)";
        } else if (method === "COD") {
          status = "CONFIRMED (COD)";
        }

        const orderCode =
          "JKB-" +
          Date.now().toString(36).toUpperCase() +
          "-" +
          Math.floor(100 + Math.random() * 900);

        await env.DB.prepare(
          `INSERT INTO orders (order_code, user_id, items_json, total_amount, upi_id, payment_method, status)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
          .bind(orderCode, user.id, JSON.stringify(items), totalAmount, UPI_ID, method, status)
          .run();

        return json({
          ok: true,
          order: {
            order_code: orderCode,
            items,
            total_amount: totalAmount,
            upi_id: UPI_ID,
            payment_method: method,
            status,
            created_at: new Date().toISOString(),
          },
        });
      }

      if (path === "/api/orders" && request.method === "GET") {
        const user = await getUserFromRequest(request, env);
        if (!user) return json({ error: "Unauthorized" }, 401);

        const rows = await env.DB.prepare(
          `SELECT order_code, items_json, total_amount, upi_id, payment_method, status, created_at
           FROM orders
           WHERE user_id = ?
           ORDER BY id DESC`
        )
          .bind(user.id)
          .all();

        const orders = (rows.results || []).map((r) => ({
          ...r,
          items: JSON.parse(r.items_json),
        }));
        return json({ ok: true, orders });
      }

      return json({ error: "Not found" }, 404);
    } catch (err) {
      return json({ error: err.message || "Server error" }, 500);
    }
  },
};
