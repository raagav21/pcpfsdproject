const API = 'http://localhost:5000/api';

// ─── TOAST POPUP ──────────────────────────────────────────────────
// Shows a popup message at top-right of screen
// type = 'success' (green) or 'error' (red)
function showToast(message, type = 'success') {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove(); // remove any old toast first

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${type === 'success' ? '✅' : '❌'}</span> ${message}`;
  document.body.appendChild(toast);

  // Auto hide after 3 seconds
  setTimeout(() => {
    toast.classList.add('hide');
    setTimeout(() => toast.remove(), 350);
  }, 3000);
}

// ─── AUTH HELPERS ─────────────────────────────────────────────────
function getToken() { return localStorage.getItem('token'); }
function getRole()  { return localStorage.getItem('role'); }

function logout() {
  localStorage.clear();
  showToast('Logged out successfully! See you soon 👋', 'success');
  // Small delay so user sees the toast before redirect
  setTimeout(() => { window.location.href = 'index.html'; }, 1500);
}

// ─── TAB SWITCH ───────────────────────────────────────────────────
function showTab(tab) {
  document.getElementById('loginForm').style.display    = tab === 'login'    ? '' : 'none';
  document.getElementById('registerForm').style.display = tab === 'register' ? '' : 'none';
  document.querySelectorAll('.tab').forEach((t, i) => {
    t.classList.toggle('active', (tab === 'login' && i === 0) || (tab === 'register' && i === 1));
  });
}

// ─── REGISTER ─────────────────────────────────────────────────────
async function register() {
  const username = document.getElementById('regUser').value.trim();
  const password = document.getElementById('regPass').value.trim();
  const role     = document.getElementById('regRole').value;
  const msg      = document.getElementById('regMsg');

  if (!username || !password) {
    showToast('Please fill in all fields', 'error'); return;
  }

  const res  = await fetch(`${API}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password, role })
  });
  const data = await res.json();

  if (res.ok) {
    showToast('Account created! Please login now 🎉', 'success');
    msg.style.color = 'green';
    msg.textContent = 'Registered successfully! Switch to Login tab.';
    showTab('login');
  } else {
    showToast(data.msg || 'Registration failed', 'error');
    msg.style.color = 'red';
    msg.textContent = data.msg;
  }
}

// ─── LOGIN ────────────────────────────────────────────────────────
async function login() {
  const username = document.getElementById('loginUser').value.trim();
  const password = document.getElementById('loginPass').value.trim();
  const msg      = document.getElementById('loginMsg');

  if (!username || !password) {
    showToast('Please enter username and password', 'error'); return;
  }

  const res  = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });
  const data = await res.json();

  if (!res.ok) {
    showToast(data.msg || 'Login failed', 'error');
    msg.style.color = 'red';
    msg.textContent = data.msg;
    return;
  }

  localStorage.setItem('token',    data.token);
  localStorage.setItem('role',     data.role);
  localStorage.setItem('username', data.username);

  // Show success toast then redirect
  showToast(`Welcome back, ${data.username}! 🎉`, 'success');
  setTimeout(() => {
    window.location.href = data.role === 'admin' ? 'admin.html' : 'dashboard.html';
  }, 1200);
}

// ─── CONTRIBUTOR: Submit Article ──────────────────────────────────
async function submitArticle() {
  const title   = document.getElementById('artTitle').value.trim();
  const content = document.getElementById('artContent').value.trim();

  if (!title || !content) {
    showToast('Please fill in both title and content', 'error'); return;
  }

  const res  = await fetch(`${API}/articles`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${getToken()}` },
    body: JSON.stringify({ title, content })
  });
  const data = await res.json();

  if (res.ok) {
    showToast('Article submitted for review! ✅', 'success');
    document.getElementById('artTitle').value   = '';
    document.getElementById('artContent').value = '';
    loadMyArticles();
  } else {
    showToast(data.msg || 'Submission failed', 'error');
  }
}

// ─── CONTRIBUTOR: Load Own Articles ───────────────────────────────
async function loadMyArticles() {
  const res      = await fetch(`${API}/articles/mine`, {
    headers: { 'Authorization': `Bearer ${getToken()}` }
  });
  const articles = await res.json();
  const div      = document.getElementById('myArticles');

  if (!articles.length) {
    div.innerHTML = '<div class="empty">No articles yet. Submit your first one above! 👆</div>';
    return;
  }

  div.innerHTML = articles.map(a => `
    <div class="article-item">
      <div class="article-title">${a.title}
        <span class="badge ${a.status}" style="margin-left:8px">${a.status.toUpperCase()}</span>
      </div>
      <div class="article-content">${a.content.substring(0, 150)}${a.content.length > 150 ? '...' : ''}</div>
      <div style="font-size:12px;color:#aaa">Submitted: ${new Date(a.createdAt).toLocaleDateString()}</div>
    </div>
  `).join('');
}

// ─── ADMIN: Load Pending Articles ─────────────────────────────────
async function loadPendingArticles() {
  const res      = await fetch(`${API}/articles/pending`, {
    headers: { 'Authorization': `Bearer ${getToken()}` }
  });
  const articles = await res.json();
  const div      = document.getElementById('pendingArticles');

  if (!articles.length) {
    div.innerHTML = '<div class="empty">🎉 No pending articles. All caught up!</div>';
    return;
  }

  div.innerHTML = articles.map(a => `
    <div class="article-item" id="article-${a._id}">
      <div class="article-title">${a.title}</div>
      <div class="article-meta">
        ✍️ By <strong>${a.authorName}</strong> &nbsp;|&nbsp;
        📅 ${new Date(a.createdAt).toLocaleDateString()}
      </div>
      <div class="article-content">${a.content}</div>
      <div class="actions">
        <button class="approve-btn" onclick="updateStatus('${a._id}', 'approved')">✅ Approve</button>
        <button class="reject-btn"  onclick="updateStatus('${a._id}', 'rejected')">❌ Reject</button>
      </div>
    </div>
  `).join('');
}

// ─── ADMIN: Approve or Reject ──────────────────────────────────────
async function updateStatus(id, status) {
  const res = await fetch(`${API}/articles/${id}/status`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${getToken()}` },
    body: JSON.stringify({ status })
  });

  if (res.ok) {
    const msg = status === 'approved' ? 'Article approved and published! 🎉' : 'Article rejected.';
    showToast(msg, status === 'approved' ? 'success' : 'error');

    // Smoothly remove the article card
    const el = document.getElementById(`article-${id}`);
    if (el) {
      el.style.transition = 'opacity 0.4s, transform 0.4s';
      el.style.opacity = '0';
      el.style.transform = 'translateX(30px)';
      setTimeout(() => loadPendingArticles(), 400);
    }
  } else {
    showToast('Something went wrong', 'error');
  }
}

// ─── PUBLIC: Load Published Articles ──────────────────────────────
async function loadPublished() {
  const res      = await fetch(`${API}/articles/published`);
  const articles = await res.json();
  const div      = document.getElementById('articles');

  if (!articles.length) {
    div.innerHTML = `
      <div class="empty">
        <div class="empty-icon">📭</div>
        <p>No published articles yet. Check back soon!</p>
      </div>`;
    return;
  }

  div.innerHTML = articles.map((a, i) => `
    <div class="article" style="animation-delay:${i * 0.08}s">
      <h2>${a.title}</h2>
      <div class="meta">
        <span>✍️ ${a.authorName}</span>
        <span>📅 ${new Date(a.createdAt).toLocaleDateString()}</span>
        <span class="approved-badge">✅ Published</span>
      </div>
      <div class="content">${a.content}</div>
    </div>
  `).join('');
}

// ─── PAGE INIT ─────────────────────────────────────────────────────
const page = window.location.pathname;

if (page.includes('dashboard.html')) {
  if (!getToken() || getRole() !== 'contributor') {
    window.location.href = 'index.html';
  }
  document.getElementById('welcomeMsg').textContent = localStorage.getItem('username');
  loadMyArticles();
}

if (page.includes('admin.html')) {
  if (!getToken() || getRole() !== 'admin') {
    window.location.href = 'index.html';
  }
  loadPendingArticles();
}

if (page.includes('published.html')) {
  loadPublished();
}