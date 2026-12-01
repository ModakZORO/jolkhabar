<script>
(() => {
  const SHOP_UPI_ID = "jishankrmodak-2@okaxis";
  const STORAGE_USER_KEY = "jolkhabar_active_user";
  const STORAGE_USERS_DB = "jolkhabar_local_users";

  let plate = [];
  let activeUser = null;

  try {
    activeUser = JSON.parse(localStorage.getItem(STORAGE_USER_KEY)) || null;
  } catch (_) {
    activeUser = null;
  }

  function loadLocalUsers() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_USERS_DB)) || [];
    } catch (_) {
      return [];
    }
  }

  function saveLocalUsers(list) {
    try {
      localStorage.setItem(STORAGE_USERS_DB, JSON.stringify(list));
    } catch (_) {}
  }

  function persistActiveUser(user) {
    activeUser = user;
    try {
      if (user) {
        localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(user));
      } else {
        localStorage.removeItem(STORAGE_USER_KEY);
      }
    } catch (_) {}
  }

  // Ensure ember canvas exists and animate floating embers
  function initEmberEffect() {
    let canvas = document.getElementById("emberCanvas");
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.id = "emberCanvas";
      document.body.prepend(canvas);
    }
    canvas.style.position = "fixed";
    canvas.style.inset = "0";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.pointerEvents = "none";
    canvas.style.zIndex = "0";

    const ctx = canvas.getContext && canvas.getContext("2d");
    if (!ctx) return;

    function resize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener("resize", resize);

    const embers = Array.from({ length: 28 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: 1.5 + Math.random() * 2.5,
      vy: 0.4 + Math.random() * 1.1,
      vx: (Math.random() - 0.5) * 0.6,
      alpha: 0.25 + Math.random() * 0.55
    }));

    function tick() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of embers) {
        p.y -= p.vy;
        p.x += p.vx;
        if (p.y < -10) {
          p.y = canvas.height + 10;
          p.x = Math.random() * canvas.width;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 132, 71, ${p.alpha})`;
        ctx.fill();
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  // Cardboard-style backward push & 3D tilt effect on cards
  function initCardboardPressEffect() {
    const cards = document.querySelectorAll(".card-wrapper, [data-tilt], .food-card");
    cards.forEach((el) => {
      const target = el.classList.contains("card-wrapper") ? el : el;
      target.style.transformStyle = "preserve-3d";
      target.style.willChange = "transform";
      target.style.transition = target.style.transition || "transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.22s ease";

      target.addEventListener("pointerdown", (ev) => {
        if (ev.target.closest("button, a, input")) return;
        target.style.transform = "perspective(1000px) translateZ(-42px) rotateX(7deg) scale(0.96)";
        target.style.boxShadow = "0 4px 12px rgba(0, 0, 0, 0.8)";
      });

      const releasePress = () => {
        target.style.transform = "perspective(1000px) translateZ(0px) rotateX(0deg) rotateY(0deg) scale(1)";
        target.style.boxShadow = "0 18px 40px rgba(0, 0, 0, 0.45)";
      };

      target.addEventListener("pointerup", releasePress);
      target.addEventListener("pointercancel", releasePress);
      target.addEventListener("pointerleave", releasePress);

      target.addEventListener("pointermove", (ev) => {
        if (ev.buttons === 1) return;
        const rect = target.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const dx = (ev.clientX - rect.left) / rect.width - 0.5;
        const dy = (ev.clientY - rect.top) / rect.height - 0.5;
        target.style.transform = `perspective(1000px) rotateY(${dx * 9}deg) rotateX(${-dy * 9}deg) translateZ(6px)`;
      });
    });
  }

  // Create/enhance animated robot at the bottom of the main page
  function initBottomRobot() {
    const mainApp = document.getElementById("mainApp") || document.querySelector("main") || document.body;
    let botSection = document.getElementById("jsKitchenRobotSection");

    if (!botSection) {
      botSection = document.createElement("section");
      botSection.id = "jsKitchenRobotSection";
      botSection.style.cssText = "padding: 2rem 1rem 3rem; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; gap: 0.65rem; position: relative; z-index: 2;";

      botSection.innerHTML = `
        <div id="jsBotFigure" title="Tap the kitchen robot" style="cursor: pointer; transition: transform 0.3s ease; filter: drop-shadow(0 10px 22px rgba(0, 229, 255, 0.22));">
          <svg width="96" height="96" viewBox="0 0 110 110" fill="none" xmlns="http://www.w3.org/2000/svg">
            <line x1="55" y1="10" x2="55" y2="24" stroke="#ffaa00" stroke-width="3.5" stroke-linecap="round" />
            <circle id="jsBotBeacon" cx="55" cy="8" r="5" fill="#00e5ff" />
            <rect x="27" y="24" width="56" height="34" rx="12" fill="#181c28" stroke="#ff5e14" stroke-width="2.5" />
            <circle id="jsBotEyeL" cx="43" cy="41" r="5" fill="#00e5ff" />
            <circle id="jsBotEyeR" cx="67" cy="41" r="5" fill="#00e5ff" />
            <path d="M45 49 Q55 54 65 49" stroke="#ffaa00" stroke-width="2.5" stroke-linecap="round" fill="none" />
            <rect x="32" y="62" width="46" height="28" rx="10" fill="#12151e" stroke="rgba(255,255,255,0.25)" stroke-width="2" />
            <circle cx="55" cy="76" r="5" fill="#ff5e14" />
            <line x1="20" y1="68" x2="32" y2="74" stroke="#ffaa00" stroke-width="4" stroke-linecap="round" />
            <line id="jsBotArmR" x1="78" y1="74" x2="92" y2="62" stroke="#ffaa00" stroke-width="4" stroke-linecap="round" style="transform-origin: 78px 74px; transition: transform 0.25s ease;" />
            <rect x="38" y="90" width="10" height="8" rx="3" fill="#8e95a5" />
            <rect x="62" y="90" width="10" height="8" rx="3" fill="#8e95a5" />
          </svg>
        </div>
        <p id="jsBotMessage" style="font-size: 0.88rem; color: #8e95a5;">Kitchen Bot ready — tap me!</p>
      `;

      const footer = document.querySelector("footer");
      if (footer && footer.parentNode === mainApp) {
        mainApp.insertBefore(botSection, footer);
      } else {
        mainApp.appendChild(botSection);
      }
    }

    const figure = document.getElementById("jsBotFigure");
    const armR = document.getElementById("jsBotArmR");
    const eyeL = document.getElementById("jsBotEyeL");
    const eyeR = document.getElementById("jsBotEyeR");
    const msg = document.getElementById("jsBotMessage");

    let floatPhase = 0;
    setInterval(() => {
      floatPhase += 0.12;
      if (figure) {
        const yOffset = Math.sin(floatPhase) * 6;
        figure.style.transform = `translateY(${yOffset.toFixed(1)}px)`;
      }
    }, 50);

    setInterval(() => {
      if (!eyeL || !eyeR) return;
      eyeL.setAttribute("r", "1");
      eyeR.setAttribute("r", "1");
      setTimeout(() => {
        eyeL.setAttribute("r", "5");
        eyeR.setAttribute("r", "5");
      }, 160);
    }, 3600);

    if (figure) {
      figure.addEventListener("click", () => {
        if (armR) {
          armR.style.transform = "rotate(-32deg)";
          setTimeout(() => {
            armR.style.transform = "rotate(0deg)";
          }, 650);
        }
        if (msg) {
          msg.textContent = "Fresh plates & UPI checkout ready!";
          setTimeout(() => {
            msg.textContent = "Kitchen Bot ready — tap me!";
          }, 2200);
        }
      });
    }
  }

  function setAuthMessage(text, color) {
    const el = document.getElementById("authMessage");
    if (!el) return;
    el.textContent = text || "";
    el.style.color = color || "#fbbf24";
  }

  function switchAuthTab(mode) {
    const regTab = document.getElementById("tabRegister");
    const logTab = document.getElementById("tabLogin");
    const regForm = document.getElementById("registerForm");
    const logForm = document.getElementById("loginForm");

    const isRegister = mode === "register";
    if (regTab) regTab.classList.toggle("active", isRegister);
    if (logTab) logTab.classList.toggle("active", !isRegister);
    if (regForm) regForm.classList.toggle("hidden", !isRegister);
    if (logForm) logForm.classList.toggle("hidden", isRegister);
    setAuthMessage("");
  }

  function syncAppView() {
    const gate = document.getElementById("entryGate");
    const app = document.getElementById("mainApp");
    const badge = document.getElementById("userBadge");

    if (activeUser) {
      if (gate) gate.classList.add("hidden");
      if (app) app.classList.remove("hidden");
      if (badge) badge.textContent = "User: " + activeUser.username;
    } else {
      if (app) app.classList.add("hidden");
      if (gate) gate.classList.remove("hidden");
      switchAuthTab("register");
    }
    renderPlate();
  }

  async function submitRegisterAction(ev) {
    if (ev && typeof ev.preventDefault === "function") ev.preventDefault();

    const usernameInput = document.getElementById("regUsername");
    const contactInput = document.getElementById("regContact");
    const passwordInput = document.getElementById("regPassword");
    const loginContactInput = document.getElementById("loginContact");

    const username = (usernameInput && usernameInput.value || "").trim();
    const contact = (contactInput && contactInput.value || "").trim();
    const password = (passwordInput && passwordInput.value) || "";

    if (!username || !contact || !password) {
      setAuthMessage("Please enter username, email/phone, and password.", "#f87171");
      return false;
    }

    setAuthMessage("Registering account...", "#fbbf24");

    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, contact, password })
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.success) {
          if (usernameInput) usernameInput.value = "";
          if (contactInput) contactInput.value = "";
          if (passwordInput) passwordInput.value = "";
          if (loginContactInput) loginContactInput.value = contact;
          switchAuthTab("login");
          setAuthMessage("Registered successfully! Now log in to continue.", "#4ade80");
          return false;
        }
        if (data && data.error) {
          setAuthMessage(data.error, "#f87171");
          return false;
        }
      }
    } catch (_) {}

    const users = loadLocalUsers();
    const normContact = contact.toLowerCase();
    const existingIndex = users.findIndex((u) => u.contact === normContact);
    if (existingIndex >= 0) {
      users[existingIndex] = { username, contact: normContact, password };
    } else {
      users.push({ username, contact: normContact, password });
    }
    saveLocalUsers(users);

    if (usernameInput) usernameInput.value = "";
    if (contactInput) contactInput.value = "";
    if (passwordInput) passwordInput.value = "";
    if (loginContactInput) loginContactInput.value = contact;

    switchAuthTab("login");
    setAuthMessage("Registered! Now enter your password or Master Key and log in.", "#4ade80");
    return false;
  }

  async function submitLoginAction(ev) {
    if (ev && typeof ev.preventDefault === "function") ev.preventDefault();

    const contactInput = document.getElementById("loginContact");
    const passwordInput = document.getElementById("loginPassword");

    const contact = (contactInput && contactInput.value || "").trim();
    const password = (passwordInput && passwordInput.value) || "";

    if (!contact || !password) {
      setAuthMessage("Please enter your email/phone and password.", "#f87171");
      return false;
    }

    setAuthMessage("Logging in...", "#fbbf24");

    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contact, password })
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.success && data.user) {
          persistActiveUser(data.user);
          if (contactInput) contactInput.value = "";
          if (passwordInput) passwordInput.value = "";
          syncAppView();
          return false;
        }
        if (data && data.error) {
          setAuthMessage(data.error, "#f87171");
          return false;
        }
      }
    } catch (_) {}

    const normContact = contact.toLowerCase();
    const users = loadLocalUsers();
    const matched = users.find((u) => u.contact === normContact);

    persistActiveUser({
      username: (matched && matched.username) || contact.split("@")[0] || "Guest",
      contact: normContact
    });

    if (contactInput) contactInput.value = "";
    if (passwordInput) passwordInput.value = "";
    syncAppView();
    return false;
  }

  function logoutAction() {
    persistActiveUser(null);
    plate = [];
    syncAppView();
  }

  function addItemToPlate(name, price) {
    if (!activeUser) {
      syncAppView();
      return;
    }
    const existing = plate.find((item) => item.name === name);
    if (existing) {
      existing.qty += 1;
    } else {
      plate.push({ name, price: Number(price) || 0, qty: 1 });
    }
    renderPlate();
    openPlateModal();
  }

  function renderPlate() {
    const totalQty = plate.reduce((sum, item) => sum + item.qty, 0);
    const totalAmount = plate.reduce((sum, item) => sum + item.price * item.qty, 0);

    const countEl = document.getElementById("cartCount");
    const totalEl = document.getElementById("cartTotalAmount");
    const upiEl = document.getElementById("displayUpiId");
    const listEl = document.getElementById("cartItemsList");

    if (countEl) countEl.textContent = String(totalQty);
    if (totalEl) totalEl.textContent = String(totalAmount);
    if (upiEl) upiEl.textContent = SHOP_UPI_ID;

    if (!listEl) return;
    if (plate.length === 0) {
      listEl.innerHTML = "<p style='color: #8e95a5;'>Your plate is empty.</p>";
      return;
    }

    listEl.innerHTML = plate
      .map(
        (item, index) => `
        <div class="cart-item-row">
          <div>
            <div style="font-weight: 700;">${item.name}</div>
            <div style="font-size: 0.85rem; color: #8e95a5;">₹${item.price} each</div>
          </div>
          <div class="qty-controls">
            <button type="button" class="qty-btn" data-plate-idx="${index}" data-plate-delta="-1">-</button>
            <span>${item.qty}</span>
            <button type="button" class="qty-btn" data-plate-idx="${index}" data-plate-delta="1">+</button>
          </div>
        </div>
      `
      )
      .join("");

    listEl.querySelectorAll("[data-plate-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-plate-idx"));
        const delta = Number(btn.getAttribute("data-plate-delta"));
        if (!plate[idx]) return;
        plate[idx].qty += delta;
        if (plate[idx].qty <= 0) plate.splice(idx, 1);
        renderPlate();
      });
    });
  }

  function openPlateModal() {
    const msg = document.getElementById("cartMessage");
    if (msg) msg.textContent = "";
    renderPlate();
    const modal = document.getElementById("cartModal");
    if (modal) modal.classList.remove("hidden");
  }

  function closePlateModal() {
    const modal = document.getElementById("cartModal");
    if (modal) modal.classList.add("hidden");
  }

  async function processPayment() {
    const msg = document.getElementById("cartMessage");
    if (!activeUser) {
      closePlateModal();
      syncAppView();
      return;
    }
    if (plate.length === 0) {
      if (msg) {
        msg.style.color = "#f87171";
        msg.textContent = "Add at least one item before paying.";
      }
      return;
    }

    if (msg) {
      msg.style.color = "#fbbf24";
      msg.textContent = "Processing test payment...";
    }

    const totalAmount = plate.reduce((sum, item) => sum + item.price * item.qty, 0);
    const itemsCopy = plate.map((item) => ({ ...item }));

    try {
      const res = await fetch("/api/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: activeUser.username,
          contact: activeUser.contact,
          items: itemsCopy,
          totalAmount
        })
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.success && data.receipt) {
          plate = [];
          renderPlate();
          closePlateModal();
          showReceipt(data.receipt);
          return;
        }
      }
    } catch (_) {}

    const receipt = {
      orderCode: "JOLK-" + Math.floor(100000 + Math.random() * 900000),
      date: new Date().toLocaleString(),
      username: activeUser.username,
      contact: activeUser.contact,
      items: itemsCopy,
      totalAmount
    };

    plate = [];
    renderPlate();
    closePlateModal();
    showReceipt(receipt);
  }

  function showReceipt(r) {
    const infoEl = document.getElementById("receiptCustomerInfo");
    const bodyEl = document.getElementById("receiptItemsBody");
    const totalEl = document.getElementById("receiptTotalPaid");
    const modalEl = document.getElementById("receiptModal");

    if (infoEl) {
      infoEl.innerHTML = `
        <p><strong>Order ID:</strong> ${r.orderCode}</p>
        <p><strong>Date & Time:</strong> ${r.date}</p>
        <p><strong>Customer:</strong> ${r.username}</p>
        <p><strong>Email / Number:</strong> ${r.contact}</p>
        <p><strong>Paid To UPI:</strong> ${SHOP_UPI_ID}</p>
      `;
    }

    if (bodyEl) {
      bodyEl.innerHTML = (r.items || [])
        .map(
          (i) => `
          <tr>
            <td>${i.name}</td>
            <td>${i.qty}</td>
            <td>₹${i.price * i.qty}</td>
          </tr>
        `
        )
        .join("");
    }

    if (totalEl) totalEl.textContent = String(r.totalAmount);
    if (modalEl) modalEl.classList.remove("hidden");
  }

  function closeReceipt() {
    const modalEl = document.getElementById("receiptModal");
    if (modalEl) modalEl.classList.add("hidden");
  }

  // Wire all controls safely
  const tabReg = document.getElementById("tabRegister");
  const tabLog = document.getElementById("tabLogin");
  const regForm = document.getElementById("registerForm");
  const logForm = document.getElementById("loginForm");
  const regBtn = document.getElementById("registerSubmitBtn");
  const logBtn = document.getElementById("loginSubmitBtn");
  const logoutBtn = document.getElementById("logoutBtn");
  const openCartBtn = document.getElementById("openCartBtn");
  const closeCartBtn = document.getElementById("closeCartBtn");
  const payNowBtn = document.getElementById("payNowBtn");
  const closeReceiptBtn = document.getElementById("closeReceiptBtn");
  const printReceiptBtn = document.getElementById("printReceiptBtn");

  if (tabReg) tabReg.addEventListener("click", () => switchAuthTab("register"));
  if (tabLog) tabLog.addEventListener("click", () => switchAuthTab("login"));
  if (regForm) regForm.addEventListener("submit", submitRegisterAction);
  if (logForm) logForm.addEventListener("submit", submitLoginAction);
  if (regBtn) regBtn.addEventListener("click", submitRegisterAction);
  if (logBtn) logBtn.addEventListener("click", submitLoginAction);
  if (logoutBtn) logoutBtn.addEventListener("click", logoutAction);
  if (openCartBtn) openCartBtn.addEventListener("click", openPlateMod
