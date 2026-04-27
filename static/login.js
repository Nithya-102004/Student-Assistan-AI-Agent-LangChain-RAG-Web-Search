(() => {
    // ── DOM refs ──────────────────────────────────────────────────────────────
    const form         = document.getElementById('login-form');
    const usernameEl   = document.getElementById('username');
    const passwordEl   = document.getElementById('password');
    const togglePwBtn  = document.getElementById('toggle-password');
    const keepLoggedIn = document.getElementById('keep-logged-in');
    const signInBtn    = document.getElementById('sign-in-btn');
    const errorBanner  = document.getElementById('error-banner');
    const errorMsg     = document.getElementById('error-msg');
    const forgotLink   = document.getElementById('forgot-link');

    // ── Redirect if already logged in ─────────────────────────────────────────
    const existingToken = localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token');
    if (existingToken) {
        verifyAndRedirect(existingToken);
    }

    // ── Show / Hide password toggle ───────────────────────────────────────────
    togglePwBtn.addEventListener('click', () => {
        const isHidden = passwordEl.type === 'password';
        passwordEl.type = isHidden ? 'text' : 'password';
        togglePwBtn.textContent = isHidden ? 'Hide' : 'Show';
    });

    // ── Clear error on input ──────────────────────────────────────────────────
    usernameEl.addEventListener('input', () => clearFieldError('username-group'));
    passwordEl.addEventListener('input', () => clearFieldError('password-group'));

    // ── Forgot password placeholder ───────────────────────────────────────────
    forgotLink.addEventListener('click', (e) => {
        e.preventDefault();
        showError('Password reset is not available yet. Contact your administrator.');
    });

    // ── Form submit ───────────────────────────────────────────────────────────
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        hideError();

        const username = usernameEl.value.trim();
        const password = passwordEl.value;

        let valid = true;
        if (!username) { setFieldError('username-group', 'Username is required.'); valid = false; }
        if (!password) { setFieldError('password-group', 'Password is required.');  valid = false; }
        if (!valid) return;

        setLoading(true);

        try {
            const res = await fetch('/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    username,
                    password,
                    keep_logged_in: keepLoggedIn.checked
                })
            });

            const data = await res.json();

            if (!res.ok) {
                showError(data.detail || 'Invalid username or password.');
                setLoading(false);
                return;
            }

            // Store token based on "keep me logged in"
            const storage = keepLoggedIn.checked ? localStorage : sessionStorage;
            storage.setItem('auth_token', data.token);
            storage.setItem('auth_user', data.username);

            // Small success flash before redirect
            signInBtn.querySelector('.btn-text').textContent = '✓ Success!';
            signInBtn.classList.remove('loading');
            signInBtn.style.background = 'linear-gradient(135deg, #10b981, #059669)';

            setTimeout(() => {
                window.location.href = '/static/index.html';
            }, 500);

        } catch (err) {
            console.error('Login error:', err);
            showError('Could not connect to the server. Please try again.');
            setLoading(false);
        }
    });

    // ── Helpers ───────────────────────────────────────────────────────────────

    function setLoading(loading) {
        signInBtn.disabled = loading;
        signInBtn.classList.toggle('loading', loading);
    }

    function showError(msg) {
        errorMsg.textContent = msg;
        errorBanner.classList.add('visible');
    }

    function hideError() {
        errorBanner.classList.remove('visible');
    }

    function setFieldError(groupId, msg) {
        const group = document.getElementById(groupId);
        const errorSpan = group.querySelector('.field-error');
        if (errorSpan) errorSpan.textContent = msg;
        group.classList.add('has-error');
    }

    function clearFieldError(groupId) {
        document.getElementById(groupId)?.classList.remove('has-error');
    }

    async function verifyAndRedirect(token) {
        try {
            const res = await fetch('/verify', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                window.location.href = '/static/index.html';
            } else {
                // Token invalid — clear and stay on login
                localStorage.removeItem('auth_token');
                sessionStorage.removeItem('auth_token');
            }
        } catch {
            // Server unreachable — stay on login page
        }
    }
})();
