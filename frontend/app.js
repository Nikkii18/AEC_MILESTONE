const API_BASE = 'http://localhost:5000/api/v1';
const messageBox = document.getElementById('message-box');
const profileInfo = document.getElementById('profile-info');
const logoutButton = document.getElementById('logout-button');
const loadPlansButton = document.getElementById('load-plans');
const plansList = document.getElementById('plans-list');
const subscribeForm = document.getElementById('subscribe-form');
const subscribeResult = document.getElementById('subscribe-result');
const planSelect = document.getElementById('subscribe-planId');
const loadSubscriptionButton = document.getElementById('load-subscription');
const subscriptionStatus = document.getElementById('subscription-status');
const registerForm = document.getElementById('register-form');
const loginForm = document.getElementById('login-form');

function showMessage(message, type = 'info') {
  messageBox.textContent = message;
  messageBox.style.color = type === 'error' ? '#b91c1c' : '#111827';
}

function getToken() {
  return localStorage.getItem('gymAccessToken');
}

function setToken(token) {
  localStorage.setItem('gymAccessToken', token);
}

function clearToken() {
  localStorage.removeItem('gymAccessToken');
}

function getAuthHeaders() {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function updateProfileDisplay(user) {
  if (!user) {
    profileInfo.innerHTML = 'You are not logged in.';
    logoutButton.classList.add('hidden');
    return;
  }

  profileInfo.innerHTML = `
    <strong>${user.fullName}</strong>
    <div><strong>Email:</strong> ${user.email}</div>
    <div><strong>Role:</strong> ${user.role}</div>
    <div><strong>Status:</strong> ${user.status}</div>
  `;
  logoutButton.classList.remove('hidden');
}

async function apiFetch(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...getAuthHeaders(),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Request failed');
  }
  return data;
}

async function loadProfile() {
  const token = getToken();
  if (!token) {
    updateProfileDisplay(null);
    return;
  }

  try {
    const response = await apiFetch('/auth/me', { method: 'GET' });
    updateProfileDisplay(response.data.user);
    showMessage('Logged in successfully.');
  } catch (error) {
    clearToken();
    updateProfileDisplay(null);
    showMessage(error.message, 'error');
  }
}

async function handleRegister(event) {
  event.preventDefault();
  const payload = {
    firstName: document.getElementById('register-firstName').value.trim(),
    lastName: document.getElementById('register-lastName').value.trim(),
    email: document.getElementById('register-email').value.trim(),
    phone: document.getElementById('register-phone').value.trim(),
    password: document.getElementById('register-password').value,
  };

  try {
    const response = await apiFetch('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    showMessage('Registration successful. Please log in.');
    console.log('Register response:', response);
  } catch (error) {
    showMessage(error.message, 'error');
  }
}

async function handleLogin(event) {
  event.preventDefault();
  const payload = {
    email: document.getElementById('login-email').value.trim(),
    password: document.getElementById('login-password').value,
  };

  try {
    const response = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setToken(response.data.accessToken);
    await loadProfile();
    showMessage('Login successful.');
  } catch (error) {
    showMessage(error.message, 'error');
  }
}

async function loadPlans() {
  try {
    const response = await apiFetch('/memberships/plans', { method: 'GET' });
    const plans = response.data.plans || [];
    if (plans.length === 0) {
      plansList.innerHTML = 'No membership plans found. Ask an admin to create a plan first.';
      planSelect.innerHTML = '<option value="">No plans available</option>';
      return;
    }

    planSelect.innerHTML = '<option value="">Select a plan</option>';
    plansList.innerHTML = plans
      .map(
        (plan) =>
          `<div class="plan-item">
            <strong>${plan.planName}</strong>
            <div><strong>ID:</strong> ${plan._id}</div>
            <div><strong>Duration:</strong> ${plan.duration.value} ${plan.duration.unit}</div>
            <div><strong>Price:</strong> ${plan.price.amount} ${plan.price.currency}</div>
            <div><strong>Description:</strong> ${plan.description || 'No description'}</div>
          </div>`
      )
      .join('');

    plans.forEach((plan) => {
      const option = document.createElement('option');
      option.value = plan._id;
      option.textContent = `${plan.planName} — ${plan.price.amount} ${plan.price.currency}`;
      planSelect.appendChild(option);
    });

    showMessage('Membership plans loaded.');
  } catch (error) {
    showMessage(error.message, 'error');
  }
}

async function handleSubscribe(event) {
  event.preventDefault();
  const planId = document.getElementById('subscribe-planId').value;
  const paymentMethod = document.getElementById('subscribe-paymentMethod').value;

  if (!planId) {
    showMessage('Select a plan before subscribing.', 'error');
    return;
  }

  try {
    const response = await apiFetch('/memberships/subscribe', {
      method: 'POST',
      body: JSON.stringify({ planId, paymentMethod }),
    });
    subscribeResult.innerHTML = `Subscription created: <strong>${response.data.status}</strong> for plan ID ${response.data.planId}`;
    showMessage('Subscription successful.');
  } catch (error) {
    showMessage(error.message, 'error');
  }
}

async function loadSubscription() {
  try {
    const response = await apiFetch('/memberships/subscription', { method: 'GET' });
    if (!response.data || !response.data.subscription) {
      subscriptionStatus.innerHTML = 'No active subscription found.';
      showMessage('No subscription found.');
      return;
    }

    const subscription = response.data.subscription;
    subscriptionStatus.innerHTML = `
      <strong>Status:</strong> ${subscription.status}<br />
      <strong>Plan ID:</strong> ${subscription.planId}<br />
      <strong>Expires:</strong> ${new Date(subscription.expiryDate).toLocaleString()}<br />
      <strong>Payment:</strong> ${subscription.paymentMethod || 'N/A'}
    `;
    showMessage('Subscription details loaded.');
  } catch (error) {
    showMessage(error.message, 'error');
  }
}

function handleLogout() {
  clearToken();
  updateProfileDisplay(null);
  showMessage('Logged out.');
}

registerForm.addEventListener('submit', handleRegister);
loginForm.addEventListener('submit', handleLogin);
loadPlansButton.addEventListener('click', loadPlans);
subscribeForm.addEventListener('submit', handleSubscribe);
loadSubscriptionButton.addEventListener('click', loadSubscription);
logoutButton.addEventListener('click', handleLogout);

loadProfile();
loadPlans();
