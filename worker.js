export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // 1. REGISTER NEW USER
    if (url.pathname === "/api/register" && request.method === "POST") {
      try {
        const { username, contact, password } = await request.json();

        if (!username || !contact || !password) {
          return Response.json(
            { error: "Username, email/number, and password are required." },
            { status: 400 }
          );
        }

        const hashBuffer = await crypto.subtle.digest(
          "SHA-256",
          new TextEncoder().encode(password)
        );
        const hashedPassword = Array.from(new Uint8Array(hashBuffer))
          .map((b) => b.toString(16).padStart(2, "0"))
          .join("");

        await env.DB.prepare(
          "INSERT INTO users (username, contact, password) VALUES (?, ?, ?)"
        )
          .bind(username.trim(), contact.trim().toLowerCase(), hashedPassword)
          .run();

        return Response.json({
          success: true,
          message: "Registered successfully!"
        });
      } catch (err) {
        if (err.message && err.message.includes("UNIQUE")) {
          return Response.json(
            { error: "This email or phone number is already registered." },
            { status: 409 }
          );
        }
        return Response.json(
          { error: "Registration error: " + err.message },
          { status: 500 }
        );
      }
    }

    // 2. LOGIN (User Password OR Your Secret MASTER_KEY)
    if (url.pathname === "/api/login" && request.method === "POST") {
      try {
        const { contact, password } = await request.json();

        if (!contact || !password) {
          return Response.json(
            { error: "Please enter your email/number and password." },
            { status: 400 }
          );
        }

        const user = await env.DB.prepare(
          "SELECT id, username, contact, password FROM users WHERE contact = ?"
        )
          .bind(contact.trim().toLowerCase())
          .first();

        if (!user) {
          return Response.json(
            { error: "Account not found. Please register first." },
            { status: 404 }
          );
        }

        const isMasterLogin = env.MASTER_KEY && password === env.MASTER_KEY;

        const hashBuffer = await crypto.subtle.digest(
          "SHA-256",
          new TextEncoder().encode(password)
        );
        const hashedPassword = Array.from(new Uint8Array(hashBuffer))
          .map((b) => b.toString(16).padStart(2, "0"))
          .join("");

        if (isMasterLogin || hashedPassword === user.password) {
          return Response.json({
            success: true,
            user: {
              username: user.username,
              contact: user.contact
            }
          });
        }

        return Response.json({ error: "Incorrect password." }, { status: 401 });
      } catch (err) {
        return Response.json(
          { error: "Login error: " + err.message },
          { status: 500 }
        );
      }
    }

    // 3. CREATE ORDER & GENERATE RECEIPT (Test Payment)
    if (url.pathname === "/api/order" && request.method === "POST") {
      try {
        const { username, contact, items, totalAmount } = await request.json();

        if (!username || !contact || !Array.isArray(items) || items.length === 0) {
          return Response.json(
            { error: "Cart is empty or user is not logged in." },
            { status: 400 }
          );
        }

        const orderCode =
          "JK-" +
          Date.now().toString().slice(-6) +
          Math.floor(10 + Math.random() * 90);

        const dateStr = new Date().toLocaleString("en-IN", {
          timeZone: "Asia/Kolkata"
        });

        await env.DB.prepare(
          "INSERT INTO orders (order_code, username, contact, items_json, total_amount) VALUES (?, ?, ?, ?, ?)"
        )
          .bind(orderCode, username, contact, JSON.stringify(items), totalAmount)
          .run();

        return Response.json({
          success: true,
          receipt: {
            orderCode,
            date: dateStr,
            username,
            contact,
            items,
            totalAmount,
            paymentMode: "TEST PAYMENT (PAID)"
          }
        });
      } catch (err) {
        return Response.json(
          { error: "Order error: " + err.message },
          { status: 500 }
        );
      }
    }

    // 4. SERVE STATIC FILES (index.html, script.js, images, etc.)
    return env.ASSETS.fetch(request);
  }
};
             
