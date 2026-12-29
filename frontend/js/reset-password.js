document.addEventListener("DOMContentLoaded", () => {
    const forgotForm = document.getElementById("forgot-form");
    const resetForm = document.getElementById("reset-form");
    const alertBox = document.getElementById("alert-box");
    const apiBase = window.DBS_API_URL
        ? window.DBS_API_URL.replace(/\/$/, "")
        : window.location.protocol === "file:" ||
          (["localhost", "127.0.0.1"].includes(window.location.hostname) &&
           window.location.port !== "5000")
            ? "http://localhost:5000/api"
            : `${window.location.origin}/api`;

    const params = new URLSearchParams(window.location.search);
    const token = (params.get("token") || "").trim();

    function showAlert(message, type) {
        alertBox.textContent = message;
        alertBox.className = `alert ${type}`;
    }

    async function sendResetRequest(endpoint, payload) {
        let response;
        try {
            response = await fetch(`${apiBase}/auth/${endpoint}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
        } catch {
            throw new Error("Unable to reach the server. Please make sure the backend is running and try again.");
        }

        let result = {};
        try {
            result = await response.json();
        } catch {
            result = {};
        }

        if (!response.ok) {
            throw new Error(result.message || "Unable to complete your request");
        }
        return result;
    }

    document.querySelectorAll(".toggle-password").forEach((icon) => {
        icon.addEventListener("click", () => {
            const targetId = icon.getAttribute("data-target");
            const input = document.getElementById(targetId);
            if (input.type === "password") {
                input.type = "text";
                icon.classList.replace("fa-eye", "fa-eye-slash");
            } else {
                input.type = "password";
                icon.classList.replace("fa-eye-slash", "fa-eye");
            }
        });
    });

    if (token) {
        forgotForm.classList.remove("active");
        resetForm.classList.add("active");
    }

    forgotForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const email = document.getElementById("forgot-email").value.trim().toLowerCase();
        const submitButton = forgotForm.querySelector('button[type="submit"]');
        submitButton.disabled = true;
        try {
            const result = await sendResetRequest("forgot-password", { email });
            showAlert(result.message || "If an account with that email exists, a reset link has been sent.", "success");
            forgotForm.reset();
        } catch (error) {
            showAlert(error.message || "Unable to send reset link.", "error");
        } finally {
            submitButton.disabled = false;
        }
    });

    resetForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const password = document.getElementById("new-password").value;
        const confirmPassword = document.getElementById("confirm-password").value;

        if (password !== confirmPassword) {
            showAlert("Passwords do not match.", "error");
            return;
        }

        const submitButton = resetForm.querySelector('button[type="submit"]');
        submitButton.disabled = true;
        try {
            const result = await sendResetRequest("reset-password", { token, password });
            showAlert(`${result.message} Redirecting to login...`, "success");
            resetForm.reset();
            setTimeout(() => {
                window.location.href = "login.html";
            }, 1500);
        } catch (error) {
            showAlert(error.message || "Unable to reset password.", "error");
        } finally {
            submitButton.disabled = false;
        }
    });
});
