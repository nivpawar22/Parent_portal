// ════════════════════════════════════════════════════
//  EduTrack  –  Main App Router & Login Page
// ════════════════════════════════════════════════════

const APP = {

  // ── Bootstrap ─────────────────────────────────────
  init() {
    DB.seed();
    const session = AUTH.current();
    if (session) {
      this.route(session.role);
    } else {
      this.renderLogin();
    }
  },

  // ── Route ──────────────────────────────────────────
  route(role) {
    if (role === 'admin')  { Admin.render();  return; }
    if (role === 'parent') { Parent.render(); return; }
    this.renderLogin();
  },

  // ── Logout ─────────────────────────────────────────
  logout() {
    AUTH.logout();
    Object.values(CHARTS).forEach(c => { try { c.destroy(); } catch(e){} });
    this.renderLogin();
  },

  // ════════════════════════════════════════════════
  //  LOGIN PAGE
  // ════════════════════════════════════════════════
  renderLogin() {
    document.getElementById('app').innerHTML = `
      <div class="min-h-screen flex items-center justify-center p-4" style="background:linear-gradient(135deg,#1e293b 0%,#312e81 50%,#1e293b 100%)">

        <!-- Background decoration -->
        <div style="position:fixed;inset:0;overflow:hidden;pointer-events:none">
          <div style="position:absolute;top:-100px;right:-100px;width:500px;height:500px;border-radius:50%;background:rgba(99,102,241,.12)"></div>
          <div style="position:absolute;bottom:-150px;left:-100px;width:600px;height:600px;border-radius:50%;background:rgba(99,102,241,.08)"></div>
          <div style="position:absolute;top:40%;left:10%;width:200px;height:200px;border-radius:50%;background:rgba(255,255,255,.03)"></div>
        </div>

        <div style="width:100%;max-width:420px;position:relative;z-index:1">

          <!-- Logo -->
          <div class="text-center mb-8 fade-in">
            <div style="width:72px;height:72px;background:linear-gradient(135deg,#6366f1,#8b5cf6);border-radius:20px;display:inline-flex;align-items:center;justify-content:center;font-size:32px;margin-bottom:16px;box-shadow:0 8px 32px rgba(99,102,241,.4)">🎓</div>
            <div style="font-size:28px;font-weight:900;color:#fff;letter-spacing:-.5px">EduTrack</div>
            <div style="color:rgba(255,255,255,.5);font-size:14px;margin-top:4px">School Management &amp; Parent Portal</div>
          </div>

          <!-- Card -->
          <div class="login-card fade-in" style="animation-delay:.1s">

            <!-- Role selector -->
            <div style="margin-bottom:24px">
              <div style="font-size:13px;font-weight:700;color:#64748b;margin-bottom:10px;text-transform:uppercase;letter-spacing:.05em">Sign in as</div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
                <div class="role-btn selected" id="role-admin" onclick="APP.selectRole('admin')">
                  <div style="font-size:28px;margin-bottom:6px">🏫</div>
                  <div style="font-weight:800;color:#0f172a;font-size:14px">Admin</div>
                  <div style="font-size:11px;color:#94a3b8;margin-top:2px">School Staff</div>
                </div>
                <div class="role-btn" id="role-parent" onclick="APP.selectRole('parent')">
                  <div style="font-size:28px;margin-bottom:6px">👨‍👩‍👧</div>
                  <div style="font-weight:800;color:#0f172a;font-size:14px">Parent</div>
                  <div style="font-size:11px;color:#94a3b8;margin-top:2px">Guardian</div>
                </div>
              </div>
            </div>

            <!-- Form -->
            <form onsubmit="APP.doLogin(event)" id="login-form">
              <div class="form-group">
                <label class="form-label">Username</label>
                <div style="position:relative">
                  <i class="fas fa-user" style="position:absolute;left:13px;top:50%;transform:translateY(-50%);color:#94a3b8;font-size:13px"></i>
                  <input id="login-username" class="form-input" style="padding-left:36px" placeholder="Enter username" autocomplete="username" required/>
                </div>
              </div>
              <div class="form-group">
                <label class="form-label">Password</label>
                <div style="position:relative">
                  <i class="fas fa-lock" style="position:absolute;left:13px;top:50%;transform:translateY(-50%);color:#94a3b8;font-size:13px"></i>
                  <input id="login-password" type="password" class="form-input" style="padding-left:36px;padding-right:40px" placeholder="Enter password" autocomplete="current-password" required/>
                  <button type="button" onclick="APP.togglePwd()" style="position:absolute;right:11px;top:50%;transform:translateY(-50%);background:none;border:none;cursor:pointer;color:#94a3b8;padding:4px" id="pwd-toggle">
                    <i class="fas fa-eye" id="pwd-eye"></i>
                  </button>
                </div>
              </div>
              <div id="login-error" style="display:none;background:#fee2e2;color:#991b1b;padding:10px 14px;border-radius:10px;font-size:13px;font-weight:600;margin-bottom:14px">
                <i class="fas fa-exclamation-circle mr-1"></i><span id="login-error-msg"></span>
              </div>
              <button type="submit" class="btn btn-primary" style="width:100%;justify-content:center;padding:12px;font-size:15px;font-weight:800" id="login-btn">
                <i class="fas fa-sign-in-alt mr-2"></i>Sign In
              </button>
            </form>

            <!-- Demo credentials -->
            <div style="margin-top:20px;padding:14px;background:#f8fafc;border-radius:12px;border:1px solid #e2e8f0">
              <div style="font-size:11px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:.05em;margin-bottom:8px">Demo Credentials</div>
              <div id="demo-admin" style="display:block">
                <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px">
                  <span style="color:#64748b"><i class="fas fa-user-shield mr-1 text-indigo-400"></i>Admin</span>
                  <span style="font-family:monospace;color:#4f46e5;font-weight:700;cursor:pointer" onclick="APP.fillDemo('admin','admin123')">admin / admin123</span>
                </div>
              </div>
              <div id="demo-parent" style="display:none">
                <div style="font-size:12px;color:#64748b;margin-bottom:6px"><i class="fas fa-users mr-1 text-purple-400"></i>Parent accounts (click to fill):</div>
                ${[['parent1','parent123','Johnson Family'],['parent2','parent123','Williams Family'],['parent3','parent123','Brown Family'],['parent4','parent123','Davis Family']].map(([u,p,n])=>
                  `<div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:3px">
                    <span style="color:#64748b">${n}</span>
                    <span style="font-family:monospace;color:#7c3aed;font-weight:700;cursor:pointer" onclick="APP.fillDemo('${u}','${p}')">${u} / ${p}</span>
                  </div>`).join('')}
              </div>
            </div>
          </div>

          <div class="text-center mt-4" style="color:rgba(255,255,255,.3);font-size:12px">
            EduTrack v2.0 &nbsp;·&nbsp; School Management System
          </div>
        </div>
      </div>
      <div id="toast-container"></div>`;

    this._selectedRole = 'admin';
  },

  _selectedRole: 'admin',

  selectRole(role) {
    this._selectedRole = role;
    document.getElementById('role-admin').classList.toggle('selected', role === 'admin');
    document.getElementById('role-parent').classList.toggle('selected', role === 'parent');
    document.getElementById('demo-admin').style.display  = role === 'admin'  ? 'block' : 'none';
    document.getElementById('demo-parent').style.display = role === 'parent' ? 'block' : 'none';
    document.getElementById('login-username').value = '';
    document.getElementById('login-password').value = '';
    document.getElementById('login-error').style.display = 'none';
  },

  fillDemo(u, p) {
    document.getElementById('login-username').value = u;
    document.getElementById('login-password').value = p;
  },

  togglePwd() {
    const inp = document.getElementById('login-password');
    const eye = document.getElementById('pwd-eye');
    if (inp.type === 'password') { inp.type = 'text'; eye.className = 'fas fa-eye-slash'; }
    else { inp.type = 'password'; eye.className = 'fas fa-eye'; }
  },

  doLogin(e) {
    e.preventDefault();
    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value;
    const btn      = document.getElementById('login-btn');
    const errBox   = document.getElementById('login-error');
    const errMsg   = document.getElementById('login-error-msg');

    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Signing in…';
    errBox.style.display = 'none';

    setTimeout(() => {
      const result = AUTH.login(username, password);
      if (result.ok) {
        // Role mismatch check
        if (this._selectedRole === 'admin' && result.role !== 'admin') {
          AUTH.logout();
          errMsg.textContent = 'This account is not an admin account.';
          errBox.style.display = 'block';
          btn.disabled = false;
          btn.innerHTML = '<i class="fas fa-sign-in-alt mr-2"></i>Sign In';
          return;
        }
        if (this._selectedRole === 'parent' && result.role !== 'parent') {
          AUTH.logout();
          errMsg.textContent = 'Please use admin login for administrator accounts.';
          errBox.style.display = 'block';
          btn.disabled = false;
          btn.innerHTML = '<i class="fas fa-sign-in-alt mr-2"></i>Sign In';
          return;
        }
        this.route(result.role);
      } else {
        errMsg.textContent = result.error || 'Login failed.';
        errBox.style.display = 'block';
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-sign-in-alt mr-2"></i>Sign In';
      }
    }, 400);
  },
};

// ── Boot ──────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => APP.init());
