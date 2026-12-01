const teamList = document.getElementById("teamList");
const totalCount = document.getElementById("totalCount");
const availableCount = document.getElementById("availableCount");
const busyCount = document.getElementById("busyCount");
const message = document.getElementById("message");

document.getElementById("today").textContent =
    new Date().toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });

async function loadUsers() {
    try {
        const response = await fetch("/api/users");
        if (!response.ok) throw new Error("Could not load team members");
        const users = await response.json();
        renderUsers(users);
    } catch (error) {
        teamList.innerHTML =
            '<tr><td colspan="4" class="empty">Unable to load team members. Please refresh.</td></tr>';
    }
}

function renderUsers(users) {
    totalCount.textContent = users.length;
    availableCount.textContent = users.filter(user => user.available).length;
    busyCount.textContent = users.filter(user => !user.available).length;

    if (users.length === 0) {
        teamList.innerHTML =
            '<tr><td colspan="4" class="empty">No team members found.</td></tr>';
        return;
    }

    teamList.innerHTML = users.map(user => `
        <tr>
            <td class="member-name">${escapeHTML(user.name)}</td>
            <td class="role">${escapeHTML(user.role)}</td>
            <td>
                <span class="status ${user.available ? "available" : "busy"}">
                    ${user.available ? "AVAILABLE" : "BUSY"}
                </span>
            </td>
            <td>
                <button
                    class="toggle ${user.available ? "active" : ""}"
                    data-id="${user.id}"
                    data-available="${user.available}"
                    aria-label="Change availability for ${escapeHTML(user.name)}"
                    aria-pressed="${user.available}">
                </button>
            </td>
        </tr>
    `).join("");
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

teamList.addEventListener("click", async event => {
    const button = event.target.closest(".toggle");
    if (!button) return;

    const userId = button.dataset.id;
    const currentValue = button.dataset.available === "true";
    const newValue = !currentValue;

    button.disabled = true;
    message.textContent = "";

    try {
        const response = await fetch(`/api/users/${userId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ available: newValue })
        });

        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Update failed");

        message.textContent = "Availability updated successfully.";
        await loadUsers();
    } catch (error) {
        message.textContent = error.message;
        button.disabled = false;
    }
});

loadUsers();
