/* ===================================
   ConnecFriend - Authentication Page Logic
   Login, Persistence (localStorage)
   =================================== */

document.addEventListener('DOMContentLoaded', () => {
    // If already logged in, redirect to home
    if (getCurrentUserId()) {
        window.location.href = 'home.html';
        return;
    }

    // ===== Forgot Password Hint =====
    const forgotPassLink = document.getElementById('forgotPassLink');

    if (forgotPassLink) {
        forgotPassLink.addEventListener('click', (e) => {
            e.preventDefault();
            showLoginError('Demo Hint: Pre-loaded accounts (ahmed_khan, sara_ali, omar_farooq, ayesha_nawaz) use password: pass123');
        });
    }

    // ===== LOGIN FORM ELEMENTS =====
    const loginForm = document.getElementById('loginForm');
    const loginUsernameInput = document.getElementById('loginUsername');
    const loginPasswordInput = document.getElementById('loginPassword');
    const togglePassword = document.getElementById('togglePassword');
    const loginError = document.getElementById('loginError');
    const loginErrorMsg = document.getElementById('loginErrorMsg');
    const loginSuccess = document.getElementById('loginSuccess');
    const loginSuccessMsg = document.getElementById('loginSuccessMsg');
    const loginBtn = document.getElementById('loginBtn');
    const loginSpinner = document.getElementById('loginSpinner');
    const quickLoginBtns = document.getElementById('quickLoginBtns');

    // ===== Toggle Password Visibility =====
    if (togglePassword && loginPasswordInput) {
        togglePassword.addEventListener('click', () => {
            const type = loginPasswordInput.type === 'password' ? 'text' : 'password';
            loginPasswordInput.type = type;
            togglePassword.querySelector('i').className = type === 'password' ? 'bi bi-eye' : 'bi bi-eye-slash';
        });
    }

    // ===== Quick Login Buttons =====
    if (quickLoginBtns) {
        const users = getUsers();
        const quickUsers = users.slice(0, 4);
        quickUsers.forEach(u => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'quick-login-btn';
            btn.innerHTML = `<img src="${u.avatar}" alt="${u.fullName}"> ${u.fullName.split(' ')[0]}`;
            btn.addEventListener('click', () => {
                loginUsernameInput.value = u.username;
                loginPasswordInput.value = u.password;
                loginForm.requestSubmit();
            });
            quickLoginBtns.appendChild(btn);
        });
    }

    // ===== Show / Hide Login Alerts =====
    function showLoginError(msg) {
        loginError.classList.remove('d-none');
        loginSuccess.classList.add('d-none');
        loginErrorMsg.textContent = msg;
    }

    function showLoginSuccess(msg) {
        loginSuccess.classList.remove('d-none');
        loginError.classList.add('d-none');
        loginSuccessMsg.textContent = msg;
    }

    function hideLoginAlerts() {
        loginError.classList.add('d-none');
        loginSuccess.classList.add('d-none');
    }

    // ===== Login Form Submit =====
    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        hideLoginAlerts();

        const username = loginUsernameInput.value.trim();
        const password = loginPasswordInput.value.trim();

        if (!username) {
            loginUsernameInput.classList.add('is-invalid');
            showLoginError('Please enter your username.');
            loginUsernameInput.focus();
            return;
        }
        loginUsernameInput.classList.remove('is-invalid');

        if (!password) {
            loginPasswordInput.classList.add('is-invalid');
            showLoginError('Please enter your password.');
            loginPasswordInput.focus();
            return;
        }
        loginPasswordInput.classList.remove('is-invalid');

        // Show spinner
        loginBtn.querySelector('.btn-text').textContent = 'Signing in...';
        loginSpinner.classList.remove('d-none');
        loginBtn.disabled = true;

        setTimeout(() => {
            const user = getUserByUsername(username);

            if (!user) {
                showLoginError('No account found with username "@' + username + '". You can register in the Register tab.');
                resetLoginBtn();
                return;
            }

            if (user.password !== password) {
                showLoginError('Incorrect password. Please verify your credentials.');
                resetLoginBtn();
                return;
            }

            // Successful login: update status & lastLogin
            user.online = true;
            user.lastLogin = new Date().toISOString();
            updateUser(user);
            setCurrentUserId(user.id);

            showLoginSuccess(`Welcome back, ${user.fullName.split(' ')[0]}! Redirecting...`);

            setTimeout(() => {
                window.location.href = 'home.html';
            }, 700);
        }, 500);
    });

    function resetLoginBtn() {
        loginBtn.querySelector('.btn-text').textContent = 'Sign In';
        loginSpinner.classList.add('d-none');
        loginBtn.disabled = false;
    }

    loginUsernameInput.addEventListener('input', () => loginUsernameInput.classList.remove('is-invalid'));
    loginPasswordInput.addEventListener('input', () => loginPasswordInput.classList.remove('is-invalid'));
});
