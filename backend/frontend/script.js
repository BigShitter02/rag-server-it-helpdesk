
/* ========================================
   1. API CONFIGURATION
======================================== */

const API_BASE_URL = "http://127.0.0.1:8000";

let tickets = [];
let ticketChart = null;


/* ========================================
   2. AUTHENTICATION CONFIGURATION
======================================== */

let authToken = localStorage.getItem("helpdesk_access_token");
let currentAdmin = null;

function saveToken(token) {
    authToken = token;
    localStorage.setItem("helpdesk_access_token", token);
}

function clearToken() {
    authToken = null;
    currentAdmin = null;
    localStorage.removeItem("helpdesk_access_token");
}

// Request khusus endpoint admin
async function adminFetch(url, options = {}) {
    const headers = new Headers(options.headers || {});

    if (authToken) {
        headers.set("Authorization", `Bearer ${authToken}`);
    }

    const response = await fetch(url, {
        ...options,
        headers
    });

    if (response.status === 401) {
        clearToken();
        showLoginScreen("Sesi login berakhir. Silakan login kembali.");
        throw new Error("Sesi login berakhir.");
    }

    if (response.status === 403) {
        throw new Error("Akses ditolak. Khusus administrator.");
    }

    return response;
}


/* ========================================
   3. DOM ELEMENTS
======================================== */

const elements = {
    total: document.getElementById("totalTickets"),
    open: document.getElementById("openTickets"),
    progress: document.getElementById("progressTickets"),
    resolved: document.getElementById("resolvedTickets"),

    summaryOpen: document.getElementById("summaryOpen"),
    summaryProgress: document.getElementById("summaryProgress"),
    summaryResolved: document.getElementById("summaryResolved"),

    completionRate: document.getElementById("completionRate"),
    completionBar: document.getElementById("completionBar"),

    tableBody: document.getElementById("ticketTableBody"),
    ticketCount: document.getElementById("ticketCount"),

    search: document.getElementById("searchInput"),
    filter: document.getElementById("statusFilter"),

    refresh: document.getElementById("refreshBtn"),
    viewAll: document.getElementById("viewAllBtn"),
    currentDate: document.getElementById("currentDate")
};


/* ========================================
   4. HELPER FUNCTIONS
======================================== */

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];
    });
}

function formatDate(dateString) {
    if (!dateString) return "-";

    const date = new Date(dateString);

    if (Number.isNaN(date.getTime())) return "-";

    return date.toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

function getStatusLabel(status) {
    const labels = {
        open: "Open",
        in_progress: "In Progress",
        resolved: "Resolved"
    };

    return labels[status] || status;
}

function getStatusClass(status) {
    const allowed = ["open", "in_progress", "resolved"];

    return allowed.includes(status)
        ? `status-${status}`
        : "";
}


/* ========================================
   5. ADMIN LOGIN SCREEN
======================================== */

function createLoginScreen() {
    if (document.getElementById("helpdeskLogin")) return;

    const style = document.createElement("style");

    style.id = "helpdeskLoginStyles";

    style.textContent = `
        #helpdeskLogin {
            position: fixed;
            inset: 0;
            z-index: 9999;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
            background: #f5f7fc;
            font-family: 'DM Sans', sans-serif;
        }

        .login-card {
            width: 100%;
            max-width: 420px;
            padding: 38px;
            background: white;
            border: 1px solid #edf0f6;
            border-radius: 18px;
            box-shadow: 0 15px 50px rgba(35,48,85,.09);
        }

        .login-brand {
            text-align: center;
            margin-bottom: 30px;
        }

        .login-brand-icon {
            width: 55px;
            height: 55px;
            margin: 0 auto 15px;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 15px;
            background: linear-gradient(135deg,#6486ff,#8064ed);
            color: white;
        }

        .login-brand h2 {
            color: #202b45;
            font-size: 23px;
            font-weight: 800;
        }

        .login-brand p {
            color: #8490a8;
            font-size: 12px;
            margin-top: 7px;
        }

        .login-field {
            margin-bottom: 18px;
        }

        .login-field label {
            display: block;
            margin-bottom: 8px;
            color: #45516a;
            font-size: 12px;
            font-weight: 700;
        }

        .login-field input {
            width: 100%;
            height: 46px;
            padding: 0 13px;
            border: 1px solid #e1e6f0;
            border-radius: 9px;
            outline: none;
            font-size: 13px;
            box-sizing: border-box;
        }

        .login-field input:focus {
            border-color: #5577f5;
            box-shadow: 0 0 0 3px rgba(85,119,245,.1);
        }

        .login-submit {
            width: 100%;
            height: 47px;
            border: none;
            border-radius: 9px;
            background: #5577f5;
            color: white;
            font-size: 13px;
            font-weight: 700;
            cursor: pointer;
        }

        .login-submit:hover {
            background: #3e5ed8;
        }

        .login-submit:disabled {
            opacity: .6;
            cursor: not-allowed;
        }

        .login-error {
            display: none;
            margin-bottom: 16px;
            padding: 11px;
            border-radius: 8px;
            background: #fff0f0;
            color: #d34d4d;
            font-size: 12px;
        }

        .login-footer {
            margin-top: 22px;
            text-align: center;
            color: #9aa4b7;
            font-size: 10px;
        }
    `;

    document.head.appendChild(style);

    const login = document.createElement("div");

    login.id = "helpdeskLogin";

    login.innerHTML = `
        <div class="login-card">

            <div class="login-brand">
                <div class="login-brand-icon">
                    <i data-lucide="headset"></i>
                </div>

                <h2>Helpdesk.</h2>

                <p>IT SUPPORT ADMINISTRATION</p>
            </div>

            <div id="loginError" class="login-error"></div>

            <form id="adminLoginForm">

                <div class="login-field">
                    <label>Username</label>

                    <input
                        type="text"
                        id="loginUsername"
                        placeholder="Masukkan username"
                        autocomplete="username"
                        required
                    >
                </div>

                <div class="login-field">
                    <label>Password</label>

                    <input
                        type="password"
                        id="loginPassword"
                        placeholder="Masukkan password"
                        autocomplete="current-password"
                        required
                    >
                </div>

                <button class="login-submit" type="submit">
                    Login sebagai Admin
                </button>

            </form>

            <div class="login-footer">
                RAG Server IT Helpdesk · Secure Admin Access
            </div>

        </div>
    `;

    document.body.appendChild(login);

    if (window.lucide) {
        lucide.createIcons();
    }

    document.getElementById("adminLoginForm")
        .addEventListener("submit", handleAdminLogin);
}


function showLoginScreen(message = "") {
    const app = document.querySelector(".app-container");

    if (app) {
        app.style.display = "none";
    }

    createLoginScreen();

    const login = document.getElementById("helpdeskLogin");

    login.style.display = "flex";

    const error = document.getElementById("loginError");

    if (message) {
        error.textContent = message;
        error.style.display = "block";
    } else {
        error.textContent = "";
        error.style.display = "none";
    }
}


function showAdminDashboard(user) {
    currentAdmin = user;

    const login = document.getElementById("helpdeskLogin");

    if (login) {
        login.remove();
    }

    const app = document.querySelector(".app-container");

    if (app) {
        app.style.display = "";
    }

    updateAdminProfile(user);
}


/* ========================================
   6. HANDLE ADMIN LOGIN
======================================== */

async function handleAdminLogin(event) {
    event.preventDefault();

    const username = document
        .getElementById("loginUsername")
        .value
        .trim();

    const password = document
        .getElementById("loginPassword")
        .value;

    const button = document.querySelector(".login-submit");
    const error = document.getElementById("loginError");

    button.disabled = true;
    button.textContent = "Memverifikasi...";

    error.style.display = "none";

    try {
        const body = new URLSearchParams();

        body.append("username", username);
        body.append("password", password);

        // Login ke FastAPI
        const response = await fetch(`${API_BASE_URL}/auth/login`, {
            method: "POST",

            headers: {
                "Content-Type": "application/x-www-form-urlencoded"
            },

            body
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.detail || "Username atau password salah."
            );
        }

        const token = result.access_token;

        if (!token) {
            throw new Error("Token login tidak ditemukan.");
        }

        // Verifikasi profil dan role
        const profileResponse = await fetch(
            `${API_BASE_URL}/auth/me`,
            {
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        const profile = await profileResponse.json();

        if (!profileResponse.ok) {
            throw new Error("Gagal memverifikasi akun.");
        }

        if (profile.role !== "admin") {
            throw new Error("Akun ini bukan administrator.");
        }

        if (!profile.is_active) {
            throw new Error("Akun administrator tidak aktif.");
        }

        saveToken(token);

        showAdminDashboard(profile);

        showNotification(
            "Login admin berhasil.",
            "success"
        );

        await loadTickets();

    } catch (err) {
        error.textContent = err.message;
        error.style.display = "block";

    } finally {
        button.disabled = false;
        button.textContent = "Login sebagai Admin";
    }
}


/* ========================================
   7. ADMIN PROFILE
======================================== */

function updateAdminProfile(user) {
    const profile = document.querySelector(".admin-profile");

    if (!profile) return;

    const name = profile.querySelector("div:nth-child(2) strong");
    const role = profile.querySelector("div:nth-child(2) small");
    const avatar = profile.querySelector(".avatar");

    if (name) {
        name.textContent = user.username;
    }

    if (role) {
        role.textContent = "Administrator";
    }

    if (avatar) {
        avatar.textContent = user.username
            .substring(0, 2)
            .toUpperCase();
    }

    if (!document.getElementById("adminLogoutBtn")) {
        const logout = document.createElement("button");

        logout.id = "adminLogoutBtn";
        logout.textContent = "Logout";

        logout.style.cssText = `
            margin-left: 8px;
            padding: 7px 10px;
            border: 1px solid rgba(255,255,255,.2);
            border-radius: 7px;
            background: transparent;
            color: white;
            font-size: 10px;
            cursor: pointer;
        `;

        logout.addEventListener("click", logoutAdmin);

        profile.appendChild(logout);
    }
}


function logoutAdmin() {
    clearToken();

    tickets = [];

    if (ticketChart) {
        ticketChart.destroy();
        ticketChart = null;
    }

    showLoginScreen("Kamu telah logout.");
}


/* ========================================
   8. VERIFY EXISTING SESSION
======================================== */

async function initializeAuthentication() {
    showLoginScreen();

    if (!authToken) {
        return;
    }

    try {
        const response = await fetch(
            `${API_BASE_URL}/auth/me`,
            {
                headers: {
                    "Authorization": `Bearer ${authToken}`
                }
            }
        );

        if (!response.ok) {
            throw new Error("Token tidak valid.");
        }

        const user = await response.json();

        if (user.role !== "admin" || !user.is_active) {
            throw new Error("Akun tidak memiliki akses admin.");
        }

        showAdminDashboard(user);

        await loadTickets();

    } catch (error) {
        console.error("Authentication Error:", error);

        clearToken();

        showLoginScreen("Silakan login kembali.");
    }
}


/* ========================================
   9. LOAD TICKETS FROM FASTAPI
======================================== */

async function loadTickets() {
    if (!authToken || !currentAdmin) {
        return;
    }

    elements.tableBody.innerHTML = `
        <tr>
            <td colspan="7" class="empty-state">
                <i data-lucide="loader-circle"></i>
                <p>Memuat data tiket...</p>
            </td>
        </tr>
    `;

    try {
        const response = await adminFetch(
            `${API_BASE_URL}/tickets`
        );

        if (!response.ok) {
            throw new Error(`HTTP Error: ${response.status}`);
        }

        const result = await response.json();

        tickets = Array.isArray(result.data)
            ? result.data
            : [];

        updateDashboard();

        renderTickets();

    } catch (error) {
        console.error("Gagal mengambil tiket:", error);

        if (authToken) {
            elements.tableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="empty-state">
                        Tidak dapat mengambil data tiket.
                        <br>
                        ${escapeHTML(error.message)}
                    </td>
                </tr>
            `;

            showNotification(
                error.message || "Gagal mengambil data tiket.",
                "error"
            );
        }

    } finally {
        if (window.lucide) {
            lucide.createIcons();
        }
    }
}


/* ========================================
   10. UPDATE STATISTICS
======================================== */

function updateDashboard() {
    const total = tickets.length;

    const open = tickets.filter(
        ticket => ticket.status === "open"
    ).length;

    const progress = tickets.filter(
        ticket => ticket.status === "in_progress"
    ).length;

    const resolved = tickets.filter(
        ticket => ticket.status === "resolved"
    ).length;

    elements.total.textContent = total;
    elements.open.textContent = open;
    elements.progress.textContent = progress;
    elements.resolved.textContent = resolved;

    elements.summaryOpen.textContent = open;
    elements.summaryProgress.textContent = progress;
    elements.summaryResolved.textContent = resolved;

    const completion = total > 0
        ? Math.round((resolved / total) * 100)
        : 0;

    elements.completionRate.textContent = `${completion}%`;

    elements.completionBar.style.width = `${completion}%`;

    updateChart(open, progress, resolved);
}


/* ========================================
   11. UPDATE CHART
======================================== */

function updateChart(open, progress, resolved) {
    const canvas = document.getElementById("ticketChart");

    if (!canvas || typeof Chart === "undefined") {
        return;
    }

    const chartData = {
        labels: ["Open", "In Progress", "Resolved"],

        datasets: [{
            data: [open, progress, resolved],

            backgroundColor: [
                "#f5a742",
                "#9870ed",
                "#25b88a"
            ],

            borderWidth: 0,
            hoverOffset: 7
        }]
    };

    if (ticketChart) {
        ticketChart.data = chartData;
        ticketChart.update();
        return;
    }

    ticketChart = new Chart(canvas, {
        type: "doughnut",

        data: chartData,

        options: {
            responsive: true,
            maintainAspectRatio: false,

            cutout: "72%",

            plugins: {
                legend: {
                    position: "bottom",

                    labels: {
                        usePointStyle: true,
                        pointStyle: "circle",
                        padding: 20,

                        font: {
                            family: "DM Sans",
                            size: 11
                        }
                    }
                },

                tooltip: {
                    enabled: true
                }
            }
        }
    });
}


/* ========================================
   12. RENDER TICKET TABLE
======================================== */

function renderTickets() {
    const keyword = elements.search.value
        .toLowerCase()
        .trim();

    const selectedStatus = elements.filter.value;

    const filteredTickets = tickets
        .filter(ticket => {
            const searchable = [
                ticket.id,
                ticket.requester,
                ticket.category,
                ticket.location
            ].join(" ").toLowerCase();

            const matchesKeyword = searchable.includes(keyword);

            const matchesStatus =
                selectedStatus === "all" ||
                ticket.status === selectedStatus;

            return matchesKeyword && matchesStatus;
        })
        .sort((a, b) => {
            return new Date(b.created_at) -
                new Date(a.created_at);
        });

    elements.ticketCount.textContent =
        `Menampilkan ${filteredTickets.length} dari ${tickets.length} tiket`;

    if (filteredTickets.length === 0) {
        elements.tableBody.innerHTML = `
            <tr>
                <td colspan="7" class="empty-state">
                    <i data-lucide="inbox"></i>
                    <p>Tidak ada tiket yang ditemukan.</p>
                </td>
            </tr>
        `;

        if (window.lucide) {
            lucide.createIcons();
        }

        return;
    }

    elements.tableBody.innerHTML = filteredTickets
        .map(ticket => `
            <tr>
                <td>
                    <span class="ticket-id">
                        #${escapeHTML(ticket.id.slice(0, 8))}
                    </span>
                </td>

                <td>
                    <span class="requester-name">
                        ${escapeHTML(ticket.requester)}
                    </span>
                </td>

                <td>${escapeHTML(ticket.category)}</td>

                <td>${escapeHTML(ticket.location || "-")}</td>

                <td>
                    <span class="status-badge ${getStatusClass(ticket.status)}">
                        ${escapeHTML(getStatusLabel(ticket.status))}
                    </span>
                </td>

                <td>${formatDate(ticket.created_at)}</td>

                <td>
                    <button class="action-btn"
                        data-action="detail"
                        data-id="${escapeHTML(ticket.id)}">
                        Detail
                    </button>

                    <button class="action-btn"
                        data-action="update"
                        data-id="${escapeHTML(ticket.id)}">
                        Update
                    </button>

                    <button class="action-btn"
                        data-action="delete"
                        data-id="${escapeHTML(ticket.id)}">
                        Hapus
                    </button>
                </td>
            </tr>
        `)
        .join("");

    if (window.lucide) {
        lucide.createIcons();
    }
}


/* ========================================
   13. TICKET DETAIL
======================================== */

function showTicketDetail(ticket) {
    const modal = document.createElement("div");

    modal.className = "custom-modal";

    modal.innerHTML = `
        <div class="modal-content">

            <div class="modal-header">
                <h3>Detail Tiket</h3>

                <button class="modal-close">&times;</button>
            </div>

            <div class="detail-content">

                <p>
                    <strong>ID Tiket</strong><br>
                    ${escapeHTML(ticket.id)}
                </p>

                <p>
                    <strong>Pelapor</strong><br>
                    ${escapeHTML(ticket.requester)}
                </p>

                <p>
                    <strong>Kategori</strong><br>
                    ${escapeHTML(ticket.category)}
                </p>

                <p>
                    <strong>Deskripsi</strong><br>
                    ${escapeHTML(ticket.description)}
                </p>

                <p>
                    <strong>Lokasi</strong><br>
                    ${escapeHTML(ticket.location || "-")}
                </p>

                <p>
                    <strong>Status</strong><br>
                    ${escapeHTML(getStatusLabel(ticket.status))}
                </p>

                <p>
                    <strong>Tanggal Dibuat</strong><br>
                    ${formatDate(ticket.created_at)}
                </p>

            </div>
        </div>
    `;

    document.body.appendChild(modal);

    modal.querySelector(".modal-close").onclick = () => {
        modal.remove();
    };

    modal.onclick = event => {
        if (event.target === modal) {
            modal.remove();
        }
    };
}


/* ========================================
   14. UPDATE TICKET STATUS
======================================== */

async function updateTicketStatus(ticketId) {
    const ticket = tickets.find(
        item => item.id === ticketId
    );

    if (!ticket) return;

    const newStatus = prompt(
        "Masukkan status baru:\n\n" +
        "1. open\n" +
        "2. in_progress\n" +
        "3. resolved",
        ticket.status
    );

    if (newStatus === null) return;

    const validStatuses = [
        "open",
        "in_progress",
        "resolved"
    ];

    const status = newStatus.trim().toLowerCase();

    if (!validStatuses.includes(status)) {
        showNotification("Status tidak valid.", "error");
        return;
    }

    try {
        const response = await adminFetch(
            `${API_BASE_URL}/tickets/${encodeURIComponent(ticketId)}/status?status=${encodeURIComponent(status)}`,
            {
                method: "PATCH"
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.detail || "Gagal memperbarui status"
            );
        }

        showNotification(
            "Status tiket berhasil diperbarui.",
            "success"
        );

        await loadTickets();

    } catch (error) {
        console.error(error);

        showNotification(error.message, "error");
    }
}


/* ========================================
   15. DELETE TICKET
======================================== */

async function deleteTicket(ticketId) {
    const confirmation = confirm(
        "Apakah kamu yakin ingin menghapus tiket ini?"
    );

    if (!confirmation) return;

    try {
        const response = await adminFetch(
            `${API_BASE_URL}/tickets/${encodeURIComponent(ticketId)}`,
            {
                method: "DELETE"
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.detail || "Gagal menghapus tiket"
            );
        }

        showNotification(
            "Tiket berhasil dihapus.",
            "success"
        );

        await loadTickets();

    } catch (error) {
        console.error(error);

        showNotification(error.message, "error");
    }
}


/* ========================================
   16. NOTIFICATION
======================================== */

function showNotification(message, type = "success") {
    const notification = document.createElement("div");

    notification.className = `notification ${type}`;

    notification.textContent = message;

    document.body.appendChild(notification);

    setTimeout(() => {
        notification.remove();
    }, 3500);
}


/* ========================================
   17. EVENT LISTENERS
======================================== */

elements.search.addEventListener("input", renderTickets);

elements.filter.addEventListener("change", renderTickets);

elements.refresh.addEventListener("click", loadTickets);

elements.viewAll.addEventListener("click", () => {
    elements.search.value = "";
    elements.filter.value = "all";

    renderTickets();

    document.getElementById("tickets").scrollIntoView({
        behavior: "smooth"
    });
});

elements.tableBody.addEventListener("click", event => {
    const button = event.target.closest(
        "button[data-action]"
    );

    if (!button) return;

    const ticketId = button.dataset.id;
    const action = button.dataset.action;

    if (action === "detail") {
        const ticket = tickets.find(
            item => item.id === ticketId
        );

        if (ticket) {
            showTicketDetail(ticket);
        }
    }

    if (action === "update") {
        updateTicketStatus(ticketId);
    }

    if (action === "delete") {
        deleteTicket(ticketId);
    }
});


/* ========================================
   18. INITIALIZE DASHBOARD
======================================== */

function initializeDashboard() {
    if (elements.currentDate) {
        elements.currentDate.textContent =
            new Date().toLocaleDateString("id-ID", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric"
            });
    }

    // Jangan langsung load tiket.
    // Periksa JWT dan role admin terlebih dahulu.
    initializeAuthentication();
}


/* ==========================================
   19. AI HELPDESK CHAT - RAG API
========================================== */

const CHAT_API_URL = `${API_BASE_URL}/chat`;

const chatForm = document.getElementById("chatForm");
const chatInput = document.getElementById("chatInput");
const chatMessages = document.getElementById("chatMessages");
const chatSendBtn = document.getElementById("chatSendBtn");


/* ========================================
   20. CHAT MESSAGE
======================================== */

function addChatMessage(message, sender) {
    const messageWrapper = document.createElement("div");

    messageWrapper.className =
        `chat-message ${sender}-message`;

    const avatar = document.createElement("div");

    avatar.className = "chat-avatar";

    const icon = document.createElement("i");

    icon.setAttribute(
        "data-lucide",
        sender === "bot" ? "bot" : "user"
    );

    avatar.appendChild(icon);

    const bubble = document.createElement("div");

    bubble.className = "chat-bubble";

    const name = document.createElement("strong");

    name.textContent =
        sender === "bot" ? "AI Helpdesk" : "Kamu";

    const text = document.createElement("p");

    text.textContent = message;

    bubble.appendChild(name);
    bubble.appendChild(text);

    messageWrapper.appendChild(avatar);
    messageWrapper.appendChild(bubble);

    chatMessages.appendChild(messageWrapper);

    chatMessages.scrollTop = chatMessages.scrollHeight;

    if (window.lucide) {
        lucide.createIcons();
    }

    return messageWrapper;
}


/* ========================================
   21. CHAT LOADING INDICATOR
======================================== */

function showChatLoading() {
    const loading = document.createElement("div");

    loading.className = "chat-message bot-message";
    loading.id = "chatLoading";

    loading.innerHTML = `
        <div class="chat-avatar">
            <i data-lucide="bot"></i>
        </div>

        <div class="chat-bubble">
            <strong>AI Helpdesk</strong>

            <div class="chat-loading">
                Sedang menganalisis pertanyaan...

                <div class="chat-loading-dots">
                    <span></span>
                    <span></span>
                    <span></span>
                </div>
            </div>
        </div>
    `;

    chatMessages.appendChild(loading);

    chatMessages.scrollTop = chatMessages.scrollHeight;

    if (window.lucide) {
        lucide.createIcons();
    }

    return loading;
}


/* ========================================
   22. SEND QUESTION TO RAG API
======================================== */

if (chatForm) {
    chatForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const question = chatInput.value.trim();

        if (question.length < 3) {
            addChatMessage(
                "Silakan masukkan pertanyaan minimal 3 karakter.",
                "bot"
            );

            return;
        }

        addChatMessage(question, "user");

        chatInput.value = "";

        chatSendBtn.disabled = true;

        const loading = showChatLoading();

        try {
            const response = await fetch(CHAT_API_URL, {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    question: question
                })
            });

            if (!response.ok) {
                const errorData = await response
                    .json()
                    .catch(() => null);

                throw new Error(
                    errorData?.detail ||
                    `API Error: ${response.status}`
                );
            }

            const result = await response.json();

            loading.remove();

            const answer =
                result.answer || "AI tidak memberikan jawaban.";

            addChatMessage(answer, "bot");

            if (isKnowledgeBaseMiss(answer)) {
                showTicketForm(question);
            }

        } catch (error) {
            loading.remove();

            console.error("AI Chat Error:", error);

            addChatMessage(
                "Maaf, terjadi kesalahan saat menghubungi AI Helpdesk. Pastikan server FastAPI sedang berjalan, lalu coba kembali.",
                "bot"
            );

        } finally {
            chatSendBtn.disabled = false;
            chatInput.focus();
        }
    });
}


/* ==========================================
   23. SMART TICKET CREATION
========================================== */

function isKnowledgeBaseMiss(answer) {
    const normalizedAnswer = String(answer || "")
        .toLowerCase();

    const missingKnowledgePatterns = [
        /belum tersedia di knowledge base/,
        /tidak tersedia di knowledge base/,
        /tidak tersedia dalam knowledge base/,
        /tidak ditemukan di knowledge base/,
        /tidak ditemukan dalam knowledge base/,
        /belum ada di knowledge base/,
        /informasi .* belum tersedia/
    ];

    return missingKnowledgePatterns.some(pattern =>
        pattern.test(normalizedAnswer)
    );
}


/* ========================================
   24. SHOW SMART TICKET FORM
======================================== */

function showTicketForm(originalQuestion) {
    if (!chatMessages) return;

    const existingForm = chatMessages.querySelector(
        ".ticket-chat-wrapper"
    );

    if (existingForm) {
        existingForm.remove();
    }

    const wrapper = document.createElement("div");

    wrapper.className = "ticket-chat-wrapper";

    const card = document.createElement("div");

    card.className = "ticket-chat-card";

    const heading = document.createElement("h4");

    heading.textContent = "Buat Helpdesk Ticket";

    const description = document.createElement("p");

    description.textContent =
        "Informasi belum tersedia di Knowledge Base. Lengkapi formulir berikut agar tim IT dapat membantu.";

    const form = document.createElement("form");

    form.className = "chat-ticket-form";


    function createField(labelText, field) {
        const group = document.createElement("div");

        group.className = "ticket-form-field";

        const label = document.createElement("label");

        label.textContent = labelText;

        group.appendChild(label);
        group.appendChild(field);

        return group;
    }


    // Nama pemohon
    const requesterInput = document.createElement("input");

    requesterInput.type = "text";
    requesterInput.name = "requester";
    requesterInput.placeholder = "Masukkan nama kamu";
    requesterInput.minLength = 2;
    requesterInput.required = true;
    requesterInput.autocomplete = "name";


    // Kategori
    const categorySelect = document.createElement("select");

    categorySelect.name = "category";
    categorySelect.required = true;

    const categoryOptions = [
        ["", "Pilih kategori"],
        ["Printer", "Printer"],
        ["Komputer", "Komputer"],
        ["Jaringan", "Jaringan"],
        ["Software", "Software"],
        ["Hardware", "Hardware"],
        ["Lainnya", "Lainnya"]
    ];

    categoryOptions.forEach(([value, label]) => {
        const option = document.createElement("option");

        option.value = value;
        option.textContent = label;

        categorySelect.appendChild(option);
    });


    // Deskripsi masalah
    const descriptionInput = document.createElement("textarea");

    descriptionInput.name = "description";
    descriptionInput.minLength = 5;
    descriptionInput.required = true;
    descriptionInput.rows = 3;

    descriptionInput.placeholder =
        "Jelaskan masalah yang kamu alami";

    descriptionInput.value = originalQuestion;


    // Lokasi
    const locationInput = document.createElement("input");

    locationInput.type = "text";
    locationInput.name = "location";

    locationInput.placeholder = "Contoh: Ruang IT";


    // Tombol submit
    const submitButton = document.createElement("button");

    submitButton.type = "submit";

    submitButton.textContent = "Kirim Helpdesk Ticket";


    // Masukkan field ke form
    form.appendChild(
        createField("Nama Pemohon", requesterInput)
    );

    form.appendChild(
        createField("Kategori Masalah", categorySelect)
    );

    form.appendChild(
        createField("Deskripsi Masalah", descriptionInput)
    );

    form.appendChild(
        createField("Lokasi", locationInput)
    );

    form.appendChild(submitButton);


    // Masukkan form ke chat
    card.appendChild(heading);
    card.appendChild(description);
    card.appendChild(form);

    wrapper.appendChild(card);

    chatMessages.appendChild(wrapper);

    chatMessages.scrollTop = chatMessages.scrollHeight;


    /* ========================================
       SUBMIT SMART TICKET
    ======================================== */

    form.addEventListener("submit", async function (event) {
        event.preventDefault();

        if (!form.reportValidity()) {
            return;
        }

        const ticketData = {
            requester: requesterInput.value.trim(),
            category: categorySelect.value,
            description: descriptionInput.value.trim(),
            location: locationInput.value.trim() || null
        };

        submitButton.disabled = true;

        submitButton.textContent = "Mengirim tiket...";

        try {
            const response = await fetch(
                `${API_BASE_URL}/tickets`,
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify(ticketData)
                }
            );

            const result = await response
                .json()
                .catch(() => ({}));

            if (!response.ok) {
                let errorMessage = "Gagal membuat tiket.";

                if (Array.isArray(result.detail)) {
                    errorMessage = result.detail
                        .map(item => item.msg || "Data tidak valid")
                        .join(", ");

                } else if (typeof result.detail === "string") {
                    errorMessage = result.detail;
                }

                throw new Error(errorMessage);
            }

            const createdTicket = result.data || {};

            wrapper.remove();

            addChatMessage(
                "Tiket berhasil dibuat!\n\n" +
                "ID Tiket: " + (createdTicket.id || "-") + "\n" +
                "Pemohon: " +
                    (createdTicket.requester || ticketData.requester) + "\n" +
                "Kategori: " +
                    (createdTicket.category || ticketData.category) + "\n" +
                "Status: " + (createdTicket.status || "open") + "\n\n" +
                "Laporan kamu sudah tersimpan. Tim IT dapat menindaklanjutinya.",
                "bot"
            );

            // Perbarui tabel jika admin sedang login.
            if (authToken && currentAdmin) {
                await loadTickets();
            }

        } catch (error) {
            console.error("Ticket Creation Error:", error);

            submitButton.disabled = false;

            submitButton.textContent = "Coba Kirim Lagi";

            showNotification(
                error.message ||
                "Terjadi kesalahan saat membuat tiket.",
                "error"
            );
        }
    });
}

/* ========================================
   25. START APPLICATION
======================================== */

initializeDashboard();
