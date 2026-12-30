'use strict';

const state = {
  accessToken: localStorage.getItem('vehix_accessToken'),
  refreshToken: localStorage.getItem('vehix_refreshToken'),
  user: JSON.parse(localStorage.getItem('vehix_user') || 'null'),
  sessionId: null,
};

const elements = {
  sidebar: document.getElementById('sidebar'),
  menuButton: document.getElementById('menuButton'),
  chatList: document.getElementById('chatList'),
  newChatButton: document.getElementById('newChatButton'),
  deleteChatButton: document.getElementById('deleteChatButton'),
  userButton: document.getElementById('userButton'),
  userName: document.getElementById('userName'),
  userEmail: document.getElementById('userEmail'),
  avatar: document.getElementById('avatar'),
  logoutIcon: document.getElementById('logoutIcon'),
  messages: document.getElementById('messages'),
  welcome: document.getElementById('welcome'),
  quickPrompts: document.getElementById('quickPrompts'),
  chatForm: document.getElementById('chatForm'),
  messageInput: document.getElementById('messageInput'),
  sendButton: document.getElementById('sendButton'),
  authModal: document.getElementById('authModal'),
  closeModal: document.getElementById('closeModal'),
  loginForm: document.getElementById('loginForm'),
  emailInput: document.getElementById('emailInput'),
  passwordInput: document.getElementById('passwordInput'),
  loginButton: document.getElementById('loginButton'),
  loginError: document.getElementById('loginError'),
  toast: document.getElementById('toast'),
};

const authHeaders = () => ({
  'Content-Type': 'application/json',
  Authorization: `Bearer ${state.accessToken}`,
});

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.hidden = false;
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => { elements.toast.hidden = true; }, 3500);
}

function setModal(open) {
  elements.authModal.hidden = !open;
  if (open) window.setTimeout(() => elements.emailInput.focus(), 50);
}

function updateUser() {
  if (state.user) {
    elements.userName.textContent = state.user.name || 'Pengguna VEHIX';
    elements.userEmail.textContent = state.user.email || '';
    elements.avatar.textContent = (state.user.name || 'V').charAt(0).toUpperCase();
    elements.logoutIcon.hidden = false;
  } else {
    elements.userName.textContent = 'Masuk ke VEHIX';
    elements.userEmail.textContent = 'Belum login';
    elements.avatar.textContent = 'V';
    elements.logoutIcon.hidden = true;
  }
}

function clearAuth() {
  state.accessToken = null;
  state.refreshToken = null;
  state.user = null;
  state.sessionId = null;
  localStorage.removeItem('vehix_accessToken');
  localStorage.removeItem('vehix_refreshToken');
  localStorage.removeItem('vehix_user');
  updateUser();
  elements.chatList.innerHTML = '';
  resetMessages();
}

async function apiRequest(url, options = {}) {
  const response = await fetch(url, options);
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.message || 'Permintaan gagal');
  return payload;
}

async function login(email, password) {
  const payload = await apiRequest('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  state.accessToken = payload.data.accessToken;
  state.refreshToken = payload.data.refreshToken;
  state.user = payload.data.user;
  localStorage.setItem('vehix_accessToken', state.accessToken);
  localStorage.setItem('vehix_refreshToken', state.refreshToken);
  localStorage.setItem('vehix_user', JSON.stringify(state.user));
  updateUser();
  setModal(false);
  await loadSessions();
  showToast('Berhasil masuk');
}

async function logout() {
  if (state.refreshToken) {
    try {
      await apiRequest('/api/auth/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: state.refreshToken }),
      });
    } catch (_) {}
  }
  clearAuth();
  showToast('Anda sudah keluar');
}

function resetMessages() {
  elements.messages.innerHTML = '';
  elements.messages.appendChild(elements.welcome);
  elements.welcome.hidden = false;
  elements.deleteChatButton.hidden = true;
  elements.chatList.querySelectorAll('.active').forEach((item) => item.classList.remove('active'));
}

function appendMessage(role, content, listings) {
  elements.welcome.hidden = true;
  const row = document.createElement('div');
  row.className = `message-row ${role === 'assistant' ? 'assistant' : 'user'}`;
  const bubble = document.createElement('div');
  bubble.className = 'message-bubble';
  bubble.textContent = content;

  if (role === 'assistant' && Array.isArray(listings) && listings.length) {
    const grid = document.createElement('div');
    grid.className = 'listing-grid';
    listings.forEach((listing) => {
      const card = document.createElement('div');
      card.className = 'listing-card';
      const title = document.createElement('strong');
      title.textContent = [listing.brand, listing.model, listing.year].filter(Boolean).join(' ');
      const price = document.createElement('span');
      const formattedPrice = listing.price ? `Rp ${Number(listing.price).toLocaleString('id-ID')}` : 'Harga belum tersedia';
      price.textContent = `${formattedPrice}${listing.location ? ` • ${listing.location}` : ''}`;
      card.append(title, price);
      grid.appendChild(card);
    });
    bubble.appendChild(grid);
  }

  row.appendChild(bubble);
  elements.messages.appendChild(row);
  requestAnimationFrame(() => {
    elements.messages.scrollTop = elements.messages.scrollHeight;
  });
  return bubble;
}

function appendTyping() {
  const row = document.createElement('div');
  row.className = 'message-row assistant';
  row.dataset.typing = 'true';
  const bubble = document.createElement('div');
  bubble.className = 'message-bubble';
  bubble.innerHTML = '<span class="typing"><i></i><i></i><i></i></span>';
  row.appendChild(bubble);
  elements.messages.appendChild(row);
  elements.messages.scrollTop = elements.messages.scrollHeight;
}

function removeTyping() {
  elements.messages.querySelector('[data-typing="true"]')?.remove();
}

async function loadSessions() {
  if (!state.accessToken) {
    setModal(true);
    return;
  }
  try {
    const payload = await apiRequest('/api/chatbot/sessions?limit=30', { headers: authHeaders() });
    elements.chatList.innerHTML = '';
    payload.data.forEach((session) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'chat-list-item';
      button.dataset.sessionId = session.id;
      const label = document.createElement('span');
      label.textContent = session.title || 'Percakapan Baru';
      button.appendChild(label);
      button.addEventListener('click', () => openSession(session.id));
      elements.chatList.appendChild(button);
    });
  } catch (error) {
    showToast(error.message);
  }
}

async function createSession() {
  if (!state.accessToken) {
    setModal(true);
    return null;
  }
  const payload = await apiRequest('/api/chatbot/sessions', {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ title: 'Percakapan Baru' }),
  });
  state.sessionId = payload.data.id;
  await loadSessions();
  resetMessages();
  selectSession(payload.data.id);
  elements.sidebar.classList.remove('open');
  return payload.data;
}

async function openSession(sessionId) {
  if (!state.accessToken) {
    setModal(true);
    return;
  }
  try {
    state.sessionId = sessionId;
    selectSession(sessionId);
    elements.messages.innerHTML = '';
    elements.deleteChatButton.hidden = false;

    const payload = await apiRequest(
      `/api/chatbot/sessions/${sessionId}/messages?limit=100`,
      { headers: authHeaders() }
    );

    if (!payload.data.length) {
      elements.messages.appendChild(elements.welcome);
      elements.welcome.hidden = false;
    } else {
      payload.data.forEach((message) => {
        appendMessage(
          message.role,
          message.content,
          message.metadata?.vehiclesFound
        );
      });
    }
  } catch (error) {
    showToast(error.message);
  }
}

function selectSession(sessionId) {
  elements.chatList.querySelectorAll('.chat-list-item').forEach((item) => {
    item.classList.toggle('active', item.dataset.sessionId === sessionId);
  });
  elements.deleteChatButton.hidden = !sessionId;
}

async function sendMessage() {
  const message = elements.messageInput.value.trim();
  if (!message) return;
  if (!state.accessToken) {
    setModal(true);
    return;
  }

  try {
    if (!state.sessionId) await createSession();
    if (!state.sessionId) return;

    appendMessage('user', message);
    elements.messageInput.value = '';
    elements.messageInput.style.height = 'auto';
    elements.sendButton.disabled = true;
    appendTyping();

    const payload = await apiRequest(
      `/api/chatbot/sessions/${state.sessionId}/messages`,
      {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ message }),
      }
    );

    removeTyping();
    const assistant = payload.data.assistantMessage;
    appendMessage(
      'assistant',
      assistant.content,
      assistant.metadata?.vehiclesFound
    );
    await loadSessions();
    selectSession(state.sessionId);
  } catch (error) {
    removeTyping();
    appendMessage('assistant', error.message);
  } finally {
    elements.sendButton.disabled = false;
  }
}

async function deleteCurrentSession() {
  if (!state.sessionId) return;
  if (!window.confirm('Hapus percakapan chatbot ini?')) return;

  try {
    await apiRequest(`/api/chatbot/sessions/${state.sessionId}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    state.sessionId = null;
    await loadSessions();
    resetMessages();
    showToast('Percakapan berhasil dihapus');
  } catch (error) {
    showToast(error.message);
  }
}

elements.loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  elements.loginError.hidden = true;
  elements.loginButton.disabled = true;
  elements.loginButton.textContent = 'Memproses...';
  try {
    await login(elements.emailInput.value.trim(), elements.passwordInput.value);
  } catch (error) {
    elements.loginError.textContent = error.message;
    elements.loginError.hidden = false;
  } finally {
    elements.loginButton.disabled = false;
    elements.loginButton.textContent = 'Masuk';
  }
});

elements.closeModal.addEventListener('click', () => setModal(false));
elements.authModal.addEventListener('click', (event) => {
  if (event.target === elements.authModal) setModal(false);
});
elements.userButton.addEventListener('click', () => {
  if (state.accessToken) logout();
  else setModal(true);
});
elements.newChatButton.addEventListener('click', async () => {
  try {
    await createSession();
  } catch (error) {
    showToast(error.message);
  }
});
elements.deleteChatButton.addEventListener('click', deleteCurrentSession);
elements.menuButton.addEventListener('click', () => elements.sidebar.classList.toggle('open'));
elements.chatForm.addEventListener('submit', (event) => {
  event.preventDefault();
  sendMessage();
});
elements.messageInput.addEventListener('input', () => {
  elements.messageInput.style.height = 'auto';
  elements.messageInput.style.height = `${Math.min(elements.messageInput.scrollHeight, 130)}px`;
});
elements.messageInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    sendMessage();
  }
});
elements.quickPrompts.addEventListener('click', (event) => {
  const button = event.target.closest('[data-prompt]');
  if (!button) return;
  elements.messageInput.value = button.dataset.prompt;
  sendMessage();
});

updateUser();
if (state.accessToken) loadSessions();
else setModal(true);
