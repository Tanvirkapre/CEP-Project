
const STORAGE_KEY = "societycare_complaints_v2";
const VOTES_KEY = "societycare_votes_v2";

const sampleComplaints = [
    {
        id: 1,
        title: "Water leakage near Block A",
        category: "Water Supply",
        location: "Block A · Ground Floor",
        description: "Water has been leaking near the entrance since yesterday. The floor becomes slippery.",
        reporter: "Rahul Sharma",
        status: "Pending",
        votes: 12,
        created: "2026-10-21"
    },
    {
        id: 2,
        title: "Lift not working properly",
        category: "Lift",
        location: "Block B · 4th Floor",
        description: "The lift stops between floors occasionally. Please arrange a safety inspection.",
        reporter: "Priya Patil",
        status: "In Progress",
        votes: 8,
        created: "2026-10-20"
    },
    {
        id: 3,
        title: "Garbage near the main gate",
        category: "Cleanliness",
        location: "Main Entrance",
        description: "Garbage collection has been delayed. The area needs cleaning.",
        reporter: "Amit Deshmukh",
        status: "Resolved",
        votes: 15,
        created: "2026-10-18"
    },
    {
        id: 4,
        title: "Parking light is not working",
        category: "Electricity",
        location: "Basement Parking",
        description: "The lights near parking slots 20–25 are not working at night.",
        reporter: "Sneha Kulkarni",
        status: "Pending",
        votes: 5,
        created: "2026-10-22"
    }
];

function loadJSON(key, fallback) {
    try {
        const value = localStorage.getItem(key);
        return value ? JSON.parse(value) : fallback;
    } catch {
        return fallback;
    }
}

let complaints = loadJSON(STORAGE_KEY, sampleComplaints.map(item => ({ ...item })));
let votes = loadJSON(VOTES_KEY, {});

const $ = id => document.getElementById(id);
const list = $("complaintList");
const modal = $("reportModal");
const form = $("reportForm");
const toast = $("toast");

function saveComplaints() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(complaints));
}

function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
}

function categoryIcon(category) {
    return {
        "Water Supply": "💧",
        "Electricity": "⚡",
        "Cleanliness": "🧹",
        "Lift": "🛗",
        "Security": "🛡️",
        "Parking": "🚗",
        "Other": "📌"
    }[category] || "📌";
}

function statusClass(status) {
    if (status === "Resolved") return "status-resolved";
    if (status === "In Progress") return "status-progress";
    return "status-pending";
}

function formatDate(dateString) {
    return new Date(dateString + "T12:00:00").toLocaleDateString("en-IN", {
        day: "numeric", month: "short", year: "numeric"
    });
}

function updateStats() {
    $("totalCount").textContent = complaints.length;
    $("pendingCount").textContent = complaints.filter(x => x.status === "Pending").length;
    $("progressCount").textContent = complaints.filter(x => x.status === "In Progress").length;
    $("resolvedCount").textContent = complaints.filter(x => x.status === "Resolved").length;
}

function renderComplaints() {
    const query = $("searchInput").value.toLowerCase().trim();
    const category = $("categoryFilter").value;
    const status = $("statusFilter").value;

    const filtered = complaints
        .filter(x => category === "All" || x.category === category)
        .filter(x => status === "All" || x.status === status)
        .filter(x => [x.title, x.category, x.location, x.description, x.reporter]
            .some(value => value.toLowerCase().includes(query)))
        .sort((a, b) => b.votes - a.votes);

    list.innerHTML = filtered.map(item => {
        const voted = Boolean(votes[item.id]);

        return `
        <article class="issue-card">
            <div class="issue-symbol">${categoryIcon(item.category)}</div>
            <div class="issue-body">
                <div class="issue-heading">
                    <h3>${escapeHTML(item.title)}</h3>
                    <span class="status ${statusClass(item.status)}">${escapeHTML(item.status)}</span>
                </div>
                <p>${escapeHTML(item.description)}</p>
                <div class="issue-meta">
                    <span>⌖ ${escapeHTML(item.location)}</span>
                    <span>▤ ${escapeHTML(item.category)}</span>
                    <span>◷ ${formatDate(item.created)}</span>
                </div>
                <div class="issue-footer">
                    <span class="reporter">Reported by ${escapeHTML(item.reporter)}</span>
                    <button class="vote-btn ${voted ? "voted" : ""}"
                        data-vote="${item.id}" aria-pressed="${voted}">
                        ${voted ? "✓ Supported" : "↑ Support"} (${item.votes})
                    </button>
                </div>
            </div>
        </article>`;
    }).join("");

    $("emptyState").classList.toggle("hidden", filtered.length !== 0);
    updateStats();
    renderSecretaryDashboard();
}

function renderSecretaryDashboard() {
    const query = $("secretarySearch").value.toLowerCase().trim();

    const filtered = complaints.filter(item =>
        [item.title, item.category, item.location, item.description, item.reporter, item.status]
            .some(value => value.toLowerCase().includes(query))
    );

    $("secretaryTotal").textContent = complaints.length;
    $("secretaryPending").textContent = complaints.filter(x => x.status !== "Resolved").length;
    $("secretaryResolved").textContent = complaints.filter(x => x.status === "Resolved").length;

    $("secretaryList").innerHTML = filtered.map(item => `
        <article class="secretary-issue">
            <div class="issue-heading">
                <h4>${categoryIcon(item.category)} ${escapeHTML(item.title)}</h4>
                <span class="status ${statusClass(item.status)}">${escapeHTML(item.status)}</span>
            </div>
            <p>${escapeHTML(item.description)}</p>
            <div class="secretary-issue-meta">
                <div><strong>Location:</strong> ${escapeHTML(item.location)}</div>
                <div><strong>Category:</strong> ${escapeHTML(item.category)}</div>
                <div><strong>Reported by:</strong> ${escapeHTML(item.reporter)}</div>
                <div><strong>Date:</strong> ${formatDate(item.created)}</div>
                <div><strong>Community support:</strong> ${item.votes}</div>
            </div>
            <div class="secretary-status-row">
                <label for="status-${item.id}">Update complaint status</label>
                <select id="status-${item.id}" data-status="${item.id}">
                    <option ${item.status === "Pending" ? "selected" : ""}>Pending</option>
                    <option ${item.status === "In Progress" ? "selected" : ""}>In Progress</option>
                    <option ${item.status === "Resolved" ? "selected" : ""}>Resolved</option>
                </select>
            </div>
        </article>
    `).join("");

    $("secretaryEmpty").classList.toggle("hidden", filtered.length !== 0);
}

function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => toast.classList.remove("show"), 2800);
}

function openModal() {
    modal.classList.remove("hidden");
    $("issueTitle").focus();
}

function closeModal() {
    modal.classList.add("hidden");
    form.reset();
}

$("openReport").addEventListener("click", openModal);
$("bannerReport").addEventListener("click", openModal);
$("reportNav").addEventListener("click", event => {
    event.preventDefault();
    openModal();
});
$("helpReport").addEventListener("click", event => {
    event.preventDefault();
    openModal();
});
$("closeModal").addEventListener("click", closeModal);
$("cancelModal").addEventListener("click", closeModal);

modal.addEventListener("click", event => {
    if (event.target === modal) closeModal();
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeModal();
});

["searchInput", "categoryFilter", "statusFilter"].forEach(id => {
    $(id).addEventListener(id === "searchInput" ? "input" : "change", renderComplaints);
});

$("secretarySearch").addEventListener("input", renderSecretaryDashboard);

list.addEventListener("click", event => {
    const button = event.target.closest("[data-vote]");
    if (!button) return;

    const id = Number(button.dataset.vote);
    const complaint = complaints.find(x => x.id === id);
    if (!complaint) return;

    if (votes[id]) {
        complaint.votes = Math.max(0, complaint.votes - 1);
        delete votes[id];
        showToast("Your support has been removed.");
    } else {
        complaint.votes++;
        votes[id] = true;
        showToast("Thank you for supporting this issue!");
    }

    localStorage.setItem(VOTES_KEY, JSON.stringify(votes));
    saveComplaints();
    renderComplaints();
});

$("secretaryList").addEventListener("change", event => {
    const select = event.target.closest("[data-status]");
    if (!select) return;

    const id = Number(select.dataset.status);
    const complaint = complaints.find(x => x.id === id);
    if (!complaint) return;

    complaint.status = select.value;
    saveComplaints();
    renderComplaints();
    showToast("Complaint status updated to " + complaint.status + ".");
});

form.addEventListener("submit", event => {
    event.preventDefault();

    const data = new FormData(form);
    const title = data.get("title").trim();
    const description = data.get("description").trim();
    const location = data.get("location").trim();

    if (!title || !description || !location || !data.get("category")) {
        showToast("Please complete all required fields.");
        return;
    }

    complaints.unshift({
        id: Date.now(),
        title,
        category: data.get("category"),
        location,
        description,
        reporter: data.get("reporter").trim() || "Anonymous Resident",
        status: "Pending",
        votes: 0,
        created: new Date().toLocaleDateString("en-CA")
    });

    saveComplaints();
    closeModal();

    $("searchInput").value = "";
    $("categoryFilter").value = "All";
    $("statusFilter").value = "All";
    $("secretarySearch").value = "";

    renderComplaints();
    showToast("Your report has been submitted successfully.");
    $("complaints").scrollIntoView({ behavior: "smooth" });
});

/* Sidebar navigation switches the visible workspace. */
const views = ["dashboard", "complaints", "secretaryPanel"];

const viewDetails = {
    dashboard: {
        title: "Community Dashboard",
        subtitle: "Track problems and make your society better."
    },
    complaints: {
        title: "All Complaints",
        subtitle: "Search, filter and support community issues."
    },
    secretaryPanel: {
        title: "Secretary / Committee",
        subtitle: "Review complaints and manage their progress."
    }
};

document.querySelectorAll("[data-view]").forEach(link => {
    link.addEventListener("click", event => {
        event.preventDefault();

        const view = link.dataset.view;

        views.forEach(id => $(id).classList.toggle("hidden", id !== view));

        document.querySelectorAll("[data-view]").forEach(item => {
            item.classList.toggle("active", item === link);
        });

        $("pageTitle").textContent = viewDetails[view].title;
        $("pageBreadcrumb").textContent = viewDetails[view].title;
        $("pageSubtitle").textContent = viewDetails[view].subtitle;

        if (view === "secretaryPanel") renderSecretaryDashboard();

        window.scrollTo({ top: 0, behavior: "smooth" });
    });
});

renderComplaints();
