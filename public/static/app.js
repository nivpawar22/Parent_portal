// ============================================================
// EduTrack - App Router & Shared UI Helpers
// ============================================================

// ---- PWA Install prompt ----
let _pwaPrompt = null;

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  _pwaPrompt = e;
  const btn = document.getElementById('pwa-install-btn');
  if (btn) btn.style.display = 'inline-flex';
});

window.addEventListener('appinstalled', () => {
  _pwaPrompt = null;
  const btn = document.getElementById('pwa-install-btn');
  if (btn) btn.style.display = 'none';
  showToast('App installed! Find it on your home screen.', 'success', 5000);
});

function installPWA() {
  if (!_pwaPrompt) return;
  _pwaPrompt.prompt();
  _pwaPrompt.userChoice.then((result) => {
    if (result.outcome === 'accepted') showToast('Installing...', 'success');
    _pwaPrompt = null;
    const btn = document.getElementById('pwa-install-btn');
    if (btn) btn.style.display = 'none';
  });
}

// ---- Toast ----
function showToast(msg, type = 'default', duration = 3500) {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();
  const icons = { success: 'fa-check-circle', error: 'fa-times-circle', warning: 'fa-exclamation-triangle', default: 'fa-info-circle' };
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `<i class="fas ${icons[type] || icons.default}"></i><span>${msg}</span>`;
  document.body.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity 0.3s'; setTimeout(() => el.remove(), 300); }, duration);
}

// ---- Confirm dialog ----
function confirmDialog(msg, onConfirm, confirmText = 'Delete', dangerMode = true) {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal" style="max-width:400px">
      <div class="modal-body" style="text-align:center;padding:32px">
        <div style="font-size:48px;margin-bottom:16px">${dangerMode ? '⚠️' : '❓'}</div>
        <h3 style="font-size:18px;font-weight:800;margin:0 0 12px">${dangerMode ? 'Confirm Delete' : 'Confirm Action'}</h3>
        <p style="color:#64748b;margin:0 0 24px">${msg}</p>
        <div style="display:flex;gap:12px;justify-content:center">
          <button class="btn btn-secondary cancel-btn">Cancel</button>
          <button class="btn ${dangerMode ? 'btn-danger' : 'btn-primary'} confirm-btn">${confirmText}</button>
        </div>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  overlay.querySelector('.cancel-btn').onclick = () => overlay.remove();
  overlay.querySelector('.confirm-btn').onclick = () => { overlay.remove(); onConfirm(); };
  overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };
}

// ---- Helpers ----
function initials(name) {
  return (name || '?').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
}

function avatarHtml(name, color, size = '') {
  return `<div class="avatar ${size}" style="background:${color || '#6366f1'}">${initials(name)}</div>`;
}

function formatDate(d) {
  if (!d) return '-';
  const dt = new Date(d);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatDateTime(d) {
  if (!d) return '-';
  const dt = new Date(d);
  return dt.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

function gradeColor(g) {
  if (!g) return 'grade-F';
  if (g.startsWith('A')) return 'grade-A';
  if (g.startsWith('B')) return 'grade-B';
  if (g.startsWith('C')) return 'grade-C';
  if (g.startsWith('D')) return 'grade-D';
  return 'grade-F';
}

function scoreBarHtml(score, max) {
  const pct = Math.min(100, Math.round((score / max) * 100));
  const color = pct >= 90 ? '#10b981' : pct >= 75 ? '#6366f1' : pct >= 60 ? '#f59e0b' : '#ef4444';
  return `<div style="display:flex;align-items:center;gap:10px">
    <div class="progress-bar" style="flex:1"><div class="progress-fill" style="width:${pct}%;background:${color}"></div></div>
    <span style="font-size:12px;font-weight:700;color:${color};width:36px;text-align:right">${score}/${max}</span>
  </div>`;
}

function progressRingHtml(pct, color, size = 60) {
  const safePct = Math.min(Math.max(0, pct), 100);
  const fontSize = Math.floor(size / 5.5);
  return `<div style="position:relative;width:${size}px;height:${size}px;flex-shrink:0">
    <svg viewBox="0 0 36 36" style="width:${size}px;height:${size}px;transform:rotate(-90deg)">
      <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
        fill="none" stroke="#e2e8f0" stroke-width="3"/>
      <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
        fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round"
        stroke-dasharray="${safePct}, 100"/>
    </svg>
    <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:${fontSize}px;font-weight:900;color:${color}">${pct}%</div>
  </div>`;
}

function whatsappLink(phone, msg = '') {
  const clean = phone ? phone.replace(/\D/g, '') : '';
  if (!clean) return null;
  const encoded = encodeURIComponent(msg);
  return `https://wa.me/${clean}?text=${encoded}`;
}

function wa(phone, msg) {
  const link = whatsappLink(phone, msg);
  if (link) window.open(link, '_blank');
  else showToast('No phone number available', 'error');
}

// ---- Render shared sidebar + layout ----
function renderLayout(activeTab, contentHtml, pageTitle = '', breadcrumb = '') {
  const user = Session.current();
  if (!user) { renderLogin(); return; }

  const isImp = Session.isImpersonating();
  const origUser = Session.originalUser();
  const data = DB.get();

  // Build nav items based on role
  let navItems = [];

  if (user.role === 'superadmin' || user.role === 'subadmin') {
    navItems = [
      { id: 'dashboard', icon: 'fa-tachometer-alt', label: 'Dashboard' },
      { id: 'students', icon: 'fa-user-graduate', label: 'Students' },
      { id: 'classes', icon: 'fa-school', label: 'Classes' },
      { id: 'attendance', icon: 'fa-calendar-check', label: 'Attendance' },
      { id: 'grades', icon: 'fa-star', label: 'Grades' },
      { id: 'growth', icon: 'fa-chart-line', label: 'Growth' },
      { id: 'activities', icon: 'fa-running', label: 'Activities' },
      { id: 'syllabus', icon: 'fa-book-open', label: 'Syllabus' },
      { id: 'leaves', icon: 'fa-calendar-times', label: 'Leaves', badge: data.leaves.filter(l => l.status === 'pending').length || 0 },
      { id: 'announcements', icon: 'fa-bullhorn', label: 'Announcements' },
      { id: 'events', icon: 'fa-calendar-alt', label: 'Events' },
      { id: 'messages', icon: 'fa-comment-dots', label: 'Messages' },
      { id: 'gallery', icon: 'fa-images', label: 'Gallery' },
    ];

    // Management tab only for superadmin (not impersonated)
    if (user.role === 'superadmin' && !isImp) {
      navItems.push({ id: 'management', icon: 'fa-cogs', label: 'Management', divider: true });
      navItems.push({ id: 'my-profile', icon: 'fa-user-circle', label: 'My Profile' });
    }

    // Filter based on subadmin permissions
    if (user.role === 'subadmin') {
      const perms = user.permissions || {};
      navItems = navItems.filter(n => {
        const permMap = { students: 'students', attendance: 'attendance', grades: 'grades', growth: 'growth', activities: 'activities', syllabus: 'syllabus', announcements: 'announcements', leaves: 'leaves' };
        if (permMap[n.id] !== undefined) return perms[permMap[n.id]];
        return true; // dashboard, classes, messages always allowed
      });
    }
  } else {
    // parent — compute notification badges
    const pChildren = DB.getStudentsByParent(user.id);
    const pPendingLeaves = pChildren.reduce((sum, c) => sum + DB.getLeaves(c.id).filter(l => l.status === 'pending').length, 0);
    const annCutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const seenAnns = new Set();
    pChildren.forEach(c => DB.getAnnouncements(c.classId, 'parent').forEach(a => { if (a.date >= annCutoff) seenAnns.add(a.id); }));
    const pUnreadMsgs = (data.messages || []).filter(m => m.to === user.id && !m.read).length;

    navItems = [
      { id: 'parent-home', icon: 'fa-home', label: 'Home' },
      { id: 'parent-reports', icon: 'fa-file-alt', label: 'Report Cards' },
      { id: 'parent-attendance', icon: 'fa-calendar-check', label: 'Attendance' },
      { id: 'parent-growth', icon: 'fa-chart-line', label: 'Growth' },
      { id: 'parent-activities', icon: 'fa-running', label: 'Activities' },
      { id: 'parent-syllabus', icon: 'fa-book-open', label: 'Syllabus' },
      { id: 'parent-leaves', icon: 'fa-calendar-times', label: 'Apply Leave', badge: pPendingLeaves },
      { id: 'parent-announcements', icon: 'fa-bullhorn', label: 'Announcements', badge: seenAnns.size },
      { id: 'parent-events', icon: 'fa-calendar-alt', label: 'Events' },
      { id: 'parent-messages', icon: 'fa-comment-dots', label: 'Messages', badge: pUnreadMsgs },
      { id: 'parent-gallery', icon: 'fa-images', label: 'Gallery' },
    ];
  }

  const navHtml = navItems.map(n => `
    ${n.divider ? '<div class="nav-section-title" style="margin-top:8px">Admin</div>' : ''}
    <div class="nav-item ${activeTab === n.id ? 'active' : ''}" onclick="navigate('${n.id}')">
      <span class="icon"><i class="fas ${n.icon}"></i></span>
      ${n.label}
      ${n.badge ? `<span class="badge">${n.badge}</span>` : ''}
    </div>`).join('');

  const roleLabel = isImp ? `Viewing as Sub Admin` : user.role === 'superadmin' ? 'Super Admin' : user.role === 'subadmin' ? 'Class Teacher' : 'Parent';
  const roleColor = user.role === 'superadmin' ? '#6366f1' : user.role === 'subadmin' ? '#10b981' : '#f59e0b';

  document.getElementById('app').innerHTML = `
    <!-- Sidebar -->
    <nav class="sidebar" id="sidebar">
      <div class="sidebar-logo">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px">
          <img src="${data.meta.schoolLogo || '/static/school-logo.png'}" alt="School Logo" style="width:44px;height:44px;border-radius:50%;border:2px solid rgba(255,255,255,0.3);background:#fff;object-fit:cover;flex-shrink:0;"/>
          <div>
            <h1 style="font-size:16px;font-weight:900;color:#fff;margin:0;line-height:1.2">SuperKids India</h1>
            <p style="margin:0;font-size:10px;color:#a5b4fc">Preschool</p>
          </div>
        </div>
        <p style="font-size:10px;color:#c7d2fe;margin:0;padding-top:4px;border-top:1px solid rgba(255,255,255,0.1)">${data.meta.schoolName}</p>
      </div>

      ${isImp ? `
      <div class="impersonate-bar">
        <i class="fas fa-eye"></i>
        Viewing: ${user.name}
        <button class="btn btn-xs" style="background:#fff;color:#92400e;margin-left:auto" onclick="exitImpersonate()">
          <i class="fas fa-sign-out-alt"></i> Exit
        </button>
      </div>` : ''}

      <div class="sidebar-user" ${user.role === 'superadmin' && !isImp ? 'onclick="navigate(\'my-profile\')" style="cursor:pointer" title="Edit Profile"' : ''}>
        ${avatarHtml(user.name, user.avatar)}
        <div class="info">
          <div class="name">${user.name}</div>
          <div class="role" style="color:${roleColor}">${roleLabel}</div>
        </div>
        ${user.role === 'superadmin' && !isImp ? '<i class="fas fa-edit" style="margin-left:auto;font-size:11px;color:#a5b4fc"></i>' : ''}
      </div>

      <div style="flex:1">
        <div class="nav-section-title">Navigation</div>
        ${navHtml}
      </div>

      <div class="sidebar-footer">
        <button class="btn btn-secondary" style="width:100%;justify-content:center" onclick="handleLogout()">
          <i class="fas fa-sign-out-alt"></i>
          ${isImp ? 'Exit View' : 'Logout'}
        </button>
      </div>
    </nav>

    <!-- Main -->
    <div class="main-wrapper">
      <div class="topbar">
        <div class="topbar-left">
          <button class="btn btn-secondary btn-sm" onclick="toggleSidebar()" style="margin-right:12px" id="menu-toggle">
            <i class="fas fa-bars"></i>
          </button>
          <div>
            <h2 style="margin:0">${pageTitle}</h2>
            ${breadcrumb ? `<div class="breadcrumb">${breadcrumb}</div>` : ''}
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:10px">
          ${isImp ? `<span class="badge badge-yellow"><i class="fas fa-user-secret mr-1"></i> Impersonating</span>` : ''}
          <button id="pwa-install-btn" onclick="installPWA()" class="btn btn-primary btn-sm" style="display:none;gap:6px" title="Install app on your device">
            <i class="fas fa-download"></i><span class="topbar-username">Install App</span>
          </button>
          <div class="topbar-school-info" style="display:flex;align-items:center;gap:8px">
            <img src="${data.meta.schoolLogo || '/static/school-logo.png'}" alt="Logo" style="width:30px;height:30px;border-radius:50%;border:1px solid #e2e8f0;background:#f8fafc;object-fit:cover;"/>
            <span style="font-size:13px;color:#64748b;font-weight:600">${data.meta.schoolName}</span>
          </div>
          <div class="topbar-divider" style="width:1px;height:20px;background:#e2e8f0"></div>
          <span class="topbar-username" style="font-size:13px;color:#64748b">${user.name}</span>
          ${avatarHtml(user.name, user.avatar)}
        </div>
      </div>

      ${isImp ? `
      <div class="imp-banner">
        <span><i class="fas fa-user-secret"></i> You are viewing ${user.name}'s account (${user.assignedClass ? (DB.getClass(user.assignedClass) || {}).name : 'No class'})</span>
        <button class="btn btn-xs" style="background:rgba(0,0,0,0.15);color:#1e1b4b" onclick="exitImpersonate()">
          <i class="fas fa-sign-out-alt"></i> Return to Super Admin
        </button>
      </div>` : ''}

      <div class="page-content">
        ${contentHtml}
      </div>
    </div>`;

}

function toggleSidebar() {
  const sidebar = document.getElementById('sidebar');
  const isOpen = sidebar.classList.toggle('open');
  let overlay = document.getElementById('sidebar-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'sidebar-overlay';
    overlay.className = 'sidebar-overlay';
    overlay.onclick = () => { sidebar.classList.remove('open'); overlay.classList.remove('active'); };
    document.body.appendChild(overlay);
  }
  overlay.classList.toggle('active', isOpen);
}

function exitImpersonate() {
  Session.logout(); // Returns to superadmin (returns false)
  navigate('dashboard');
}

function handleLogout() {
  const fullyOut = Session.logout();
  if (fullyOut) renderLogin();
  else navigate('dashboard');
}

// ---- Router ----
const ROUTES = {};

function registerRoute(id, fn) { ROUTES[id] = fn; }

function navigate(tab) {
  const user = Session.current();
  if (!user) { renderLogin(); return; }
  const fn = ROUTES[tab];
  if (fn) fn();
  else { showToast(`Page not found: ${tab}`, 'warning'); }
}

// ---- Login Screen ----
function renderLogin() {
  document.getElementById('app').innerHTML = `
    <div class="login-bg">
      <!-- Floating orbs for depth -->
      <div class="login-orb" style="width:320px;height:320px;background:radial-gradient(circle,rgba(139,92,246,0.25) 0%,transparent 70%);top:10%;right:10%;animation-delay:-3s"></div>
      <div class="login-orb" style="width:200px;height:200px;background:radial-gradient(circle,rgba(59,130,246,0.2) 0%,transparent 70%);bottom:20%;left:15%;animation-delay:-6s"></div>
      <div class="login-orb" style="width:150px;height:150px;background:radial-gradient(circle,rgba(236,72,153,0.2) 0%,transparent 70%);top:50%;left:5%;animation-delay:-1s"></div>

      <div class="login-card">
        <!-- Logo & Branding -->
        <div style="text-align:center;margin-bottom:32px">
          <div style="position:relative;display:inline-block;margin-bottom:16px">
            <img src="/static/school-logo.png" alt="SuperKids India Preschool Logo"
              style="width:100px;height:100px;border-radius:50%;object-fit:cover;border:3px solid rgba(255,255,255,0.25);box-shadow:0 8px 32px rgba(0,0,0,0.4);display:block;margin:0 auto;background:#fff"/>
            <div style="position:absolute;bottom:2px;right:2px;width:22px;height:22px;background:#10b981;border-radius:50%;border:2px solid rgba(255,255,255,0.2);display:flex;align-items:center;justify-content:center">
              <i class="fas fa-check" style="font-size:8px;color:#fff"></i>
            </div>
          </div>
          <h1 style="font-size:24px;font-weight:900;color:#fff;margin:0 0 6px;letter-spacing:-0.5px">SuperKids India Preschool</h1>
          <p style="color:rgba(255,255,255,0.5);font-size:13px;margin:0">School Management Portal</p>
        </div>

        <!-- Role Selector -->
        <div style="display:flex;gap:6px;background:rgba(255,255,255,0.08);padding:5px;border-radius:14px;margin-bottom:24px;border:1px solid rgba(255,255,255,0.1)">
          <button class="tab-btn active" id="role-admin" onclick="selectRole('admin')"
            style="flex:1;justify-content:center;color:rgba(255,255,255,0.6);border-radius:10px">
            <i class="fas fa-shield-alt"></i> Admin / Teacher
          </button>
          <button class="tab-btn" id="role-parent" onclick="selectRole('parent')"
            style="flex:1;justify-content:center;color:rgba(255,255,255,0.6);border-radius:10px">
            <i class="fas fa-users"></i> Parent
          </button>
        </div>

        <!-- Demo Hint -->
        <div id="login-hint" style="background:rgba(139,92,246,0.2);border:1px solid rgba(139,92,246,0.3);border-radius:10px;padding:10px 14px;margin-bottom:20px;font-size:12px;color:rgba(255,255,255,0.75)">
          <i class="fas fa-info-circle" style="color:#a78bfa;margin-right:6px"></i>
          <strong style="color:#c4b5fd">Demo:</strong> superadmin / admin123 &nbsp;|&nbsp; subadmin1 / teacher123
        </div>

        <!-- Username -->
        <div class="form-group" style="margin-bottom:16px">
          <label style="font-size:13px;font-weight:600;color:rgba(255,255,255,0.7);display:block;margin-bottom:8px">
            <i class="fas fa-user" style="margin-right:6px;color:#a78bfa"></i>Username
          </label>
          <input id="login-user" placeholder="Enter your username" type="text" value="superadmin"
            style="padding-left:16px"/>
        </div>

        <!-- Password -->
        <div class="form-group" style="margin-bottom:8px;position:relative">
          <label style="font-size:13px;font-weight:600;color:rgba(255,255,255,0.7);display:block;margin-bottom:8px">
            <i class="fas fa-lock" style="margin-right:6px;color:#a78bfa"></i>Password
          </label>
          <div style="position:relative">
            <input id="login-pass" placeholder="Enter your password" type="password" value="admin123"
              style="padding-right:44px"/>
            <button onclick="toggleLoginPassword()" id="toggle-pass-btn"
              style="position:absolute;right:14px;top:50%;transform:translateY(-50%);background:none;border:none;color:rgba(255,255,255,0.4);cursor:pointer;font-size:14px;padding:0">
              <i class="fas fa-eye" id="pass-eye-icon"></i>
            </button>
          </div>
        </div>

        <!-- Error -->
        <div id="login-err" style="color:#f87171;font-size:13px;margin-bottom:12px;display:none;padding:10px 14px;background:rgba(239,68,68,0.15);border-radius:8px;border:1px solid rgba(239,68,68,0.3)">
          <i class="fas fa-exclamation-circle" style="margin-right:6px"></i><span id="login-err-text"></span>
        </div>

        <!-- Sign In Button -->
        <button onclick="doLogin()" id="login-btn"
          style="width:100%;padding:14px;border-radius:12px;border:none;background:linear-gradient(135deg,#6366f1,#8b5cf6);color:#fff;font-size:15px;font-weight:700;cursor:pointer;margin-top:8px;display:flex;align-items:center;justify-content:center;gap:10px;box-shadow:0 8px 24px rgba(99,102,241,0.4);transition:all 0.2s;letter-spacing:0.3px"
          onmouseenter="this.style.transform='translateY(-1px)';this.style.boxShadow='0 12px 32px rgba(99,102,241,0.5)'"
          onmouseleave="this.style.transform='';this.style.boxShadow='0 8px 24px rgba(99,102,241,0.4)'">
          <i class="fas fa-sign-in-alt"></i> Sign In
        </button>

        <p style="text-align:center;margin-top:24px;font-size:11px;color:rgba(255,255,255,0.25)">
          SuperKids India Preschool Management System v3.0
        </p>
      </div>
    </div>`;

  document.getElementById('login-pass').addEventListener('keydown', e => { if (e.key === 'Enter') doLogin(); });
}

function toggleLoginPassword() {
  const input = document.getElementById('login-pass');
  const icon  = document.getElementById('pass-eye-icon');
  if (input.type === 'password') {
    input.type = 'text';
    icon.className = 'fas fa-eye-slash';
  } else {
    input.type = 'password';
    icon.className = 'fas fa-eye';
  }
}

function selectRole(role) {
  document.getElementById('role-admin').classList.toggle('active', role === 'admin');
  document.getElementById('role-parent').classList.toggle('active', role === 'parent');
  if (role === 'admin') {
    document.getElementById('login-hint').innerHTML = '<strong>Demo:</strong> superadmin / admin123 &nbsp;|&nbsp; subadmin1 / teacher123';
    document.getElementById('login-user').value = 'superadmin';
    document.getElementById('login-pass').value = 'admin123';
  } else {
    document.getElementById('login-hint').innerHTML = '<strong>Demo:</strong> parent1 / parent123 &nbsp;|&nbsp; parent2 / parent123';
    document.getElementById('login-user').value = 'parent1';
    document.getElementById('login-pass').value = 'parent123';
  }
}

function doLogin() {
  const u = document.getElementById('login-user').value.trim();
  const p = document.getElementById('login-pass').value.trim();
  const err = document.getElementById('login-err');
  if (!u || !p) { err.style.display = 'block'; err.textContent = 'Please enter username and password.'; return; }
  const user = Session.login(u, p);
  if (!user) { err.style.display = 'block'; err.textContent = 'Invalid username or password.'; return; }
  err.style.display = 'none';

  if (user.role === 'parent') navigate('parent-home');
  else navigate('dashboard');
}

// ---- Init ----
window.addEventListener('DOMContentLoaded', () => {
  renderLogin();
});
