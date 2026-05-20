// ============================================================
// EduTrack - App Router & Shared UI Helpers
// ============================================================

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
    // parent
    navItems = [
      { id: 'parent-home', icon: 'fa-home', label: 'Home' },
      { id: 'parent-reports', icon: 'fa-file-alt', label: 'Report Cards' },
      { id: 'parent-attendance', icon: 'fa-calendar-check', label: 'Attendance' },
      { id: 'parent-growth', icon: 'fa-chart-line', label: 'Growth' },
      { id: 'parent-activities', icon: 'fa-running', label: 'Activities' },
      { id: 'parent-syllabus', icon: 'fa-book-open', label: 'Syllabus' },
      { id: 'parent-leaves', icon: 'fa-calendar-times', label: 'Apply Leave' },
      { id: 'parent-announcements', icon: 'fa-bullhorn', label: 'Announcements' },
      { id: 'parent-messages', icon: 'fa-comment-dots', label: 'Messages' },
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
          <img src="${data.meta.schoolLogo || '/static/logo.svg'}" alt="School Logo" style="width:44px;height:44px;border-radius:50%;border:2px solid rgba(255,255,255,0.3);background:#fff;object-fit:contain;flex-shrink:0;"/>
          <div>
            <h1 style="font-size:16px;font-weight:900;color:#fff;margin:0;line-height:1.2">SuperKids</h1>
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
        <div>
          <button class="btn btn-secondary btn-sm" onclick="toggleSidebar()" style="display:none;margin-right:12px" id="menu-toggle">
            <i class="fas fa-bars"></i>
          </button>
          <h2>${pageTitle}</h2>
          ${breadcrumb ? `<div class="breadcrumb">${breadcrumb}</div>` : ''}
        </div>
        <div style="display:flex;align-items:center;gap:10px">
          ${isImp ? `<span class="badge badge-yellow"><i class="fas fa-user-secret mr-1"></i> Impersonating</span>` : ''}
          <div style="display:flex;align-items:center;gap:8px">
            <img src="${data.meta.schoolLogo || '/static/logo.svg'}" alt="Logo" style="width:30px;height:30px;border-radius:50%;border:1px solid #e2e8f0;background:#f8fafc;object-fit:contain;"/>
            <span style="font-size:13px;color:#64748b;font-weight:600">${data.meta.schoolName}</span>
          </div>
          <div style="width:1px;height:20px;background:#e2e8f0"></div>
          <span style="font-size:13px;color:#64748b">${user.name}</span>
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

  // Mobile menu
  if (window.innerWidth <= 768) {
    document.getElementById('menu-toggle').style.display = 'inline-flex';
  }
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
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
      <div class="login-card">
        <div style="text-align:center;margin-bottom:28px">
          <div style="font-size:52px;margin-bottom:10px">🎓</div>
          <img src="/static/logo.svg" alt="SuperKids Preschool Logo" style="width:80px;height:80px;border-radius:50%;border:3px solid #e0e7ff;margin-bottom:10px"/>
          <h1 style="font-size:22px;font-weight:900;color:#1e293b;margin:0">SuperKids Preschool</h1>
          <p style="color:#64748b;font-size:13px;margin:4px 0 0">School Management Portal</p>
        </div>

        <div style="display:flex;gap:6px;background:#f1f5f9;padding:5px;border-radius:12px;margin-bottom:24px">
          <button class="tab-btn active" id="role-admin" onclick="selectRole('admin')"><i class="fas fa-shield-alt"></i> Admin / Teacher</button>
          <button class="tab-btn" id="role-parent" onclick="selectRole('parent')"><i class="fas fa-users"></i> Parent</button>
        </div>

        <div id="login-hint" style="background:#ede9fe;border-radius:10px;padding:12px;margin-bottom:16px;font-size:12px;color:#5b21b6">
          <strong>Demo:</strong> superadmin / admin123 &nbsp;|&nbsp; subadmin1 / teacher123
        </div>

        <div class="form-group">
          <label class="form-label">Username</label>
          <input id="login-user" class="form-control" placeholder="Enter username" type="text" value="superadmin"/>
        </div>
        <div class="form-group">
          <label class="form-label">Password</label>
          <input id="login-pass" class="form-control" placeholder="Enter password" type="password" value="admin123"/>
        </div>
        <div id="login-err" style="color:#ef4444;font-size:13px;margin-bottom:12px;display:none"></div>
        <button class="btn btn-primary" style="width:100%;justify-content:center;padding:13px" onclick="doLogin()">
          <i class="fas fa-sign-in-alt"></i> Sign In
        </button>

        <p style="text-align:center;margin-top:20px;font-size:12px;color:#94a3b8">
          SuperKids Preschool Management System v3.0
        </p>
      </div>
    </div>`;

  document.getElementById('login-pass').addEventListener('keydown', e => { if (e.key === 'Enter') doLogin(); });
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
