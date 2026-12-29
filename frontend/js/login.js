document.addEventListener("DOMContentLoaded", () => {
    const loginTab = document.getElementById("login-tab");
    const signupTab = document.getElementById("signup-tab");
    const loginForm = document.getElementById("login-form");
    const signupForm = document.getElementById("signup-form");
    const alertBox = document.getElementById("alert-box");
    const apiBase = window.DBS_API_URL
        ? window.DBS_API_URL.replace(/\/$/, "")
        : window.location.protocol === "file:" ||
          (["localhost", "127.0.0.1"].includes(window.location.hostname) &&
           window.location.port !== "5000")
            ? "http://localhost:5000/api"
            : `${window.location.origin}/api`;

    async function sendAuthRequest(endpoint, payload) {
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

    // 1. Tab Switching Logic
    loginTab.addEventListener("click", () => {
        loginTab.classList.add("active");
        signupTab.classList.remove("active");
        loginForm.classList.add("active");
        signupForm.classList.remove("active");
        hideAlert();
    });

    signupTab.addEventListener("click", () => {
        signupTab.classList.add("active");
        loginTab.classList.remove("active");
        signupForm.classList.add("active");
        loginForm.classList.remove("active");
        hideAlert();
    });

    // 2. Toggle Password Visibility
    document.querySelectorAll(".toggle-password").forEach(icon => {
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

    // Helper functions for Alerts
    function showAlert(message, type) {
        alertBox.textContent = message;
        alertBox.className = `alert ${type}`;
        if (typeof applyLanguagePreference === "function") applyLanguagePreference();
    }

    function hideAlert() {
        alertBox.className = "alert hidden";
    }

    // 3. Handle Sign Up Submission
    signupForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const name = document.getElementById("signup-name").value.trim();
        const email = document.getElementById("signup-email").value.trim().toLowerCase();
        const phone = document.getElementById("signup-phone").value.trim();
        const password = document.getElementById("signup-password").value;

        const submitButton = signupForm.querySelector('button[type="submit"]');
        submitButton.disabled = true;
        try {
            const result = await sendAuthRequest("register", { name, email, phone, password });
            showAlert(`${result.message}. Switching to login...`, "success");
            signupForm.reset();
            setTimeout(() => loginTab.click(), 1500);
        } catch (error) {
            showAlert(error.message || "Unable to create your account.", "error");
        } finally {
            submitButton.disabled = false;
        }
    });

    // 4. Handle Login Submission
    loginForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const emailOrPhone = document.getElementById("login-email").value.trim().toLowerCase();
        const password = document.getElementById("login-password").value;

        const submitButton = loginForm.querySelector('button[type="submit"]');
        submitButton.disabled = true;
        try {
            const result = await sendAuthRequest("login", { identifier: emailOrPhone, password });
            localStorage.setItem("dbs_auth_token", result.token);
            localStorage.setItem("dbs_current_user", JSON.stringify(result.user));
            showAlert(`Welcome back, ${result.user.name}! Redirecting to store...`, "success");
            setTimeout(() => {
                window.location.href = "index.html";
            }, 1200);
        } catch (error) {
            showAlert(error.message || "Unable to sign in.", "error");
        } finally {
            submitButton.disabled = false;
        }
    });

    if (window.location.hash === "#signup") {
        signupTab.click();
    }
});