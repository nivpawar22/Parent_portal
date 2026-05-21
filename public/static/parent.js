// ============================================================
// EduTrack - Parent Portal
// ============================================================

let parentSelectedChild = null;

function getParentChildren() {
  const user = Session.current();
  return DB.getStudentsByParent(user.id);
}

function getSelectedChild() {
  const children = getParentChildren();
  if (!children.length) return null;
  if (parentSelectedChild) {
    const found = children.find(c => c.id === parentSelectedChild);
    if (found) return found;
  }
  parentSelectedChild = children[0].id;
  return children[0];
}

function renderChildSelector(selected) {
  const children = getParentChildren();
  if (children.length <= 1) return '';
  return `
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:20px">
      ${children.map(c => {
        const cls = DB.getClass(c.classId);
        return `
        <div class="student-card ${selected && selected.id === c.id ? 'border-indigo-500' : ''}"
             style="display:flex;align-items:center;gap:10px;padding:12px 16px;border:2px solid ${selected && selected.id === c.id ? '#6366f1' : '#e2e8f0'};cursor:pointer;min-width:180px"
             onclick="parentSelectedChild='${c.id}';navigate(currentParentTab)">
          ${avatarHtml(c.name, '#6366f1')}
          <div>
            <div style="font-weight:600">${c.name}</div>
            <div class="text-muted">${cls ? cls.name : ''}</div>
          </div>
        </div>`;
      }).join('')}
    </div>`;
}

let currentParentTab = 'parent-home';

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning';
  if (h < 17) return 'Good Afternoon';
  return 'Good Evening';
}

// ---- Home ----
function renderParentHome() {
  currentParentTab = 'parent-home';
  const user = Session.current();
  const children = getParentChildren();

  if (!children.length) {
    renderLayout('parent-home', `
      <div class="empty-state" style="padding:80px">
        <i class="fas fa-child" style="font-size:64px"></i>
        <h3>No Children Linked</h3>
        <p>Your account has no children linked. Please contact the school administrator.</p>
      </div>`, 'Parent Portal', user.name);
    return;
  }

  const child = getSelectedChild();
  const cls = DB.getClass(child.classId);
  const teacher = cls ? DB.getClassTeacher(child.classId) : null;
  const att = DB.getAttendanceSummary(child.id);
  const grades = DB.getGrades(child.id, 'Term 1', '2024');
  const avgScore = grades.length ? Math.round(grades.reduce((s, g) => s + (g.score / g.maxScore * 100), 0) / grades.length) : null;
  const growth = DB.getGrowth(child.id);
  const lastGrowth = growth[growth.length - 1];
  const leaves = DB.getLeaves(child.id);
  const pendingLeaves = leaves.filter(l => l.status === 'pending').length;
  const anns = DB.getAnnouncements(child.classId, 'parent');

  const content = `
    ${renderChildSelector(child)}

    <!-- Child header -->
    <div class="card" style="background:linear-gradient(135deg,#312e81,#4f46e5);color:#fff;margin-bottom:20px">
      <div style="font-size:13px;color:#a5b4fc;margin-bottom:12px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px">
        <span><i class="fas fa-sun" style="margin-right:6px"></i>${getGreeting()}, ${user.name.split(' ')[0]}!</span>
        <span>${new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</span>
      </div>
      <div style="display:flex;align-items:center;gap:20px;flex-wrap:wrap">
        <div class="avatar avatar-xl" style="background:rgba(255,255,255,0.2);font-size:32px">${initials(child.name)}</div>
        <div style="flex:1">
          <div style="font-size:24px;font-weight:900">${child.name}</div>
          <div style="color:#c7d2fe;font-size:15px">${cls ? cls.name : ''} · Roll: ${child.rollNo}</div>
          <div style="color:#a5b4fc;font-size:13px">DOB: ${formatDate(child.dob)} · ${child.gender} · ${child.bloodGroup}</div>
        </div>
        ${teacher ? `
        <div style="text-align:right">
          <div style="font-size:13px;color:#a5b4fc">Class Teacher</div>
          <div style="font-weight:700">${teacher.name}</div>
          <button class="btn btn-whatsapp btn-sm" style="margin-top:8px" onclick="wa('${teacher.phone}','Hello ${teacher.name}, I am ${user.name}, parent of ${child.name}. I would like to discuss my child\\'s progress.')">
            <i class="fab fa-whatsapp"></i> WhatsApp Teacher
          </button>
        </div>` : ''}
      </div>
    </div>

    <!-- Quick actions -->
    <div class="quick-actions">
      <div class="quick-btn" onclick="navigate('parent-leaves')">
        <i class="fas fa-calendar-plus" style="color:#f59e0b"></i>
        <span>Apply Leave</span>
      </div>
      <div class="quick-btn" onclick="navigate('parent-messages')">
        <i class="fas fa-comment-dots" style="color:#6366f1"></i>
        <span>Message Teacher</span>
      </div>
      <div class="quick-btn" onclick="navigate('parent-reports')">
        <i class="fas fa-file-alt" style="color:#10b981"></i>
        <span>View Reports</span>
      </div>
      <div class="quick-btn" onclick="navigate('parent-attendance')">
        <i class="fas fa-calendar-check" style="color:#06b6d4"></i>
        <span>Attendance</span>
      </div>
    </div>

    <!-- Stats -->
    <div class="grid-4" style="margin-bottom:20px">
      <div class="stat-card" onclick="navigate('parent-attendance')" style="cursor:pointer">
        <div style="display:flex;align-items:center;gap:14px">
          ${progressRingHtml(att.pct, '#10b981', 60)}
          <div>
            <div style="font-size:14px;font-weight:700;color:#1e293b">Attendance</div>
            <div style="font-size:12px;color:#94a3b8;margin-top:3px">${att.present}P · ${att.absent}A · ${att.late}L</div>
            <div style="margin-top:6px;font-size:11px;font-weight:600;color:${att.pct >= 90 ? '#10b981' : att.pct >= 75 ? '#f59e0b' : '#ef4444'}">
              <i class="fas fa-${att.pct >= 90 ? 'check-circle' : att.pct >= 75 ? 'exclamation-circle' : 'times-circle'}"></i>
              ${att.pct >= 90 ? 'Excellent' : att.pct >= 75 ? 'Average' : 'Needs attention'}
            </div>
          </div>
        </div>
      </div>
      <div class="stat-card" onclick="navigate('parent-reports')" style="cursor:pointer">
        <div style="display:flex;align-items:center;gap:14px">
          ${progressRingHtml(avgScore !== null ? avgScore : 0, '#6366f1', 60)}
          <div>
            <div style="font-size:14px;font-weight:700;color:#1e293b">Avg. Grade</div>
            <div style="font-size:12px;color:#94a3b8;margin-top:3px">${grades.length} subject${grades.length !== 1 ? 's' : ''}</div>
            <div style="margin-top:6px;font-size:11px;font-weight:600;color:${avgScore !== null && avgScore >= 80 ? '#10b981' : avgScore !== null && avgScore >= 60 ? '#f59e0b' : '#ef4444'}">
              <i class="fas fa-star"></i>
              ${avgScore !== null ? (avgScore >= 80 ? 'Performing well' : avgScore >= 60 ? 'Average' : 'Needs improvement') : 'No data yet'}
            </div>
          </div>
        </div>
      </div>
      <div class="stat-card" onclick="navigate('parent-growth')" style="cursor:pointer">
        <div class="stat-icon" style="background:#d1fae5"><i class="fas fa-chart-line" style="color:#10b981"></i></div>
        <div style="font-size:28px;font-weight:900;color:#10b981">${lastGrowth ? lastGrowth.height + 'cm' : 'N/A'}</div>
        <div class="text-muted">Height</div>
        <div style="font-size:12px;color:#94a3b8">${lastGrowth ? lastGrowth.weight + 'kg · BMI ' + lastGrowth.bmi : 'No data'}</div>
      </div>
      <div class="stat-card" onclick="navigate('parent-leaves')" style="cursor:pointer">
        <div class="stat-icon" style="background:${pendingLeaves ? '#fef3c7' : '#f0fdf4'}"><i class="fas fa-calendar-times" style="color:${pendingLeaves ? '#f59e0b' : '#10b981'}"></i></div>
        <div style="font-size:28px;font-weight:900;color:${pendingLeaves ? '#f59e0b' : '#10b981'}">${pendingLeaves}</div>
        <div class="text-muted">Pending Leaves</div>
        <div style="font-size:12px;color:#94a3b8">${leaves.length} total applied</div>
      </div>
    </div>

    <div class="grid-2">
      <!-- Recent Grades -->
      <div class="card">
        <div class="card-header">
          <div class="card-title"><i class="fas fa-star" style="color:#6366f1"></i> Recent Grades</div>
          <button class="btn btn-sm btn-secondary" onclick="navigate('parent-reports')">View All</button>
        </div>
        ${grades.slice(0, 5).map(g => `
          <div class="flex-between" style="padding:8px 0;border-bottom:1px solid #f1f5f9">
            <div style="font-size:13px;font-weight:600">${g.subject}</div>
            <div style="display:flex;align-items:center;gap:10px">
              <span style="font-size:13px;color:#64748b">${g.score}/${g.maxScore}</span>
              <span class="grade-badge ${gradeColor(g.grade)}">${g.grade}</span>
            </div>
          </div>`).join('')}
        ${!grades.length ? '<p class="text-muted">No grades recorded yet</p>' : ''}
      </div>

      <!-- Announcements -->
      <div class="card">
        <div class="card-header">
          <div class="card-title"><i class="fas fa-bullhorn" style="color:#f59e0b"></i> Announcements</div>
          <button class="btn btn-sm btn-secondary" onclick="navigate('parent-announcements')">View All</button>
        </div>
        ${anns.slice(0, 3).map(a => `
          <div style="padding:10px 0;border-bottom:1px solid #f1f5f9">
            <div style="font-size:13px;font-weight:600">${a.title}</div>
            <div class="text-muted" style="font-size:12px">${a.body.slice(0, 70)}...</div>
            <div style="font-size:11px;color:#94a3b8;margin-top:4px">${formatDate(a.date)}</div>
          </div>`).join('')}
        ${!anns.length ? '<p class="text-muted">No announcements</p>' : ''}
      </div>
    </div>`;

  renderLayout('parent-home', content, 'Parent Dashboard', user.name);
}

// ---- Reports ----
function renderParentReports() {
  currentParentTab = 'parent-reports';
  const child = getSelectedChild();
  if (!child) { renderParentHome(); return; }

  const terms = ['Term 1', 'Term 2', 'Term 3'];
  const [termFilter, setTermFilter] = [window._parentTermFilter || 'Term 1', (v) => { window._parentTermFilter = v; }];
  const grades = DB.getGrades(child.id, termFilter, '2024');
  const cls = DB.getClass(child.classId);

  // Calculate average
  const avg = grades.length ? Math.round(grades.reduce((s, g) => s + (g.score / g.maxScore * 100), 0) / grades.length) : 0;

  const content = `
    ${renderChildSelector(child)}
    <div class="card">
      <div class="card-header">
        <div class="card-title"><i class="fas fa-file-alt" style="color:#6366f1"></i> Report Card – ${child.name}</div>
        <div style="display:flex;gap:8px">
          ${terms.map(t => `<button class="btn btn-sm ${termFilter===t?'btn-primary':'btn-secondary'}" onclick="window._parentTermFilter='${t}';renderParentReports()">${t}</button>`).join('')}
        </div>
      </div>

      <!-- Summary -->
      <div class="grid-3" style="margin-bottom:24px">
        <div class="stat-card">
          <div class="stat-icon" style="background:#ede9fe"><i class="fas fa-percentage" style="color:#6366f1"></i></div>
          <div style="font-size:28px;font-weight:900;color:#6366f1">${avg}%</div>
          <div class="text-muted">Overall Average</div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" style="background:#d1fae5"><i class="fas fa-book" style="color:#10b981"></i></div>
          <div style="font-size:28px;font-weight:900;color:#10b981">${grades.length}</div>
          <div class="text-muted">Subjects Graded</div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" style="background:#fef3c7"><i class="fas fa-school" style="color:#f59e0b"></i></div>
          <div style="font-size:24px;font-weight:900;color:#f59e0b">${cls ? cls.name : '-'}</div>
          <div class="text-muted">Class</div>
        </div>
      </div>

      <!-- Grades table -->
      ${grades.length ? `
      <div class="table-wrap" style="margin-bottom:24px">
        <table>
          <thead><tr><th>Subject</th><th>Score</th><th>Grade</th><th>Teacher Comment</th></tr></thead>
          <tbody>
            ${grades.map(g => `<tr>
              <td><strong>${g.subject}</strong></td>
              <td style="width:200px">${scoreBarHtml(g.score, g.maxScore)}</td>
              <td><span class="grade-badge ${gradeColor(g.grade)}">${g.grade}</span></td>
              <td style="color:#64748b;font-size:13px">${g.teacherComment || '-'}</td>
            </tr>`).join('')}
          </tbody>
        </table>
      </div>

      <!-- Radar Chart -->
      <div style="max-width:400px;margin:0 auto">
        <canvas id="report-radar" height="300"></canvas>
      </div>` : `<div class="empty-state"><i class="fas fa-star"></i><h3>No grades for ${termFilter}</h3></div>`}
    </div>`;

  renderLayout('parent-reports', content, 'Report Cards', child.name);

  if (grades.length) {
    setTimeout(() => {
      const ctx = document.getElementById('report-radar');
      if (!ctx) return;
      new Chart(ctx, {
        type: 'radar',
        data: {
          labels: grades.map(g => g.subject),
          datasets: [{ label: 'Score %', data: grades.map(g => Math.round(g.score/g.maxScore*100)), backgroundColor: 'rgba(99,102,241,0.2)', borderColor: '#6366f1', pointBackgroundColor: '#6366f1' }]
        },
        options: { responsive: true, scales: { r: { min: 0, max: 100 } } }
      });
    }, 100);
  }
}

// ---- Attendance ----
function renderParentAttendance() {
  currentParentTab = 'parent-attendance';
  const child = getSelectedChild();
  if (!child) { renderParentHome(); return; }

  const att = DB.getAttendanceSummary(child.id);
  const records = DB.getAttendance(child.id).sort((a, b) => b.date.localeCompare(a.date));

  const content = `
    ${renderChildSelector(child)}
    <div class="grid-4" style="margin-bottom:20px">
      <div class="stat-card">
        <div class="stat-icon" style="background:#d1fae5"><i class="fas fa-check-circle" style="color:#10b981"></i></div>
        <div style="font-size:28px;font-weight:900;color:#10b981">${att.present}</div>
        <div class="text-muted">Days Present</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:#fee2e2"><i class="fas fa-times-circle" style="color:#ef4444"></i></div>
        <div style="font-size:28px;font-weight:900;color:#ef4444">${att.absent}</div>
        <div class="text-muted">Days Absent</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:#fef3c7"><i class="fas fa-clock" style="color:#f59e0b"></i></div>
        <div style="font-size:28px;font-weight:900;color:#f59e0b">${att.late}</div>
        <div class="text-muted">Days Late</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:#ede9fe"><i class="fas fa-percentage" style="color:#6366f1"></i></div>
        <div style="font-size:28px;font-weight:900;color:#6366f1">${att.pct}%</div>
        <div class="text-muted">Attendance Rate</div>
      </div>
    </div>

    <div class="card">
      <div class="card-title" style="margin-bottom:16px"><i class="fas fa-calendar" style="color:#6366f1"></i> Attendance Records</div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Date</th><th>Status</th><th>Day</th></tr></thead>
          <tbody>
            ${records.map(r => {
              const d = new Date(r.date);
              const dayName = d.toLocaleDateString('en-US', {weekday: 'long'});
              const statusColors = { present: 'badge-green', absent: 'badge-red', late: 'badge-yellow' };
              return `<tr>
                <td>${formatDate(r.date)}</td>
                <td><span class="badge ${statusColors[r.status]}">${r.status.toUpperCase()}</span></td>
                <td>${dayName}</td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>`;

  renderLayout('parent-attendance', content, 'Attendance', child.name);
}

// ---- Growth ----
function renderParentGrowth() {
  currentParentTab = 'parent-growth';
  const child = getSelectedChild();
  if (!child) { renderParentHome(); return; }

  const records = DB.getGrowth(child.id);
  const last = records[records.length - 1];

  const content = `
    ${renderChildSelector(child)}
    ${last ? `
    <div class="grid-3" style="margin-bottom:20px">
      <div class="stat-card">
        <div class="stat-icon" style="background:#d1fae5"><i class="fas fa-ruler-vertical" style="color:#10b981"></i></div>
        <div style="font-size:28px;font-weight:900;color:#10b981">${last.height} cm</div>
        <div class="text-muted">Current Height</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:#ede9fe"><i class="fas fa-weight" style="color:#6366f1"></i></div>
        <div style="font-size:28px;font-weight:900;color:#6366f1">${last.weight} kg</div>
        <div class="text-muted">Current Weight</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:#fef3c7"><i class="fas fa-heartbeat" style="color:#f59e0b"></i></div>
        <div style="font-size:28px;font-weight:900;color:${last.bmi < 18.5 ? '#f59e0b' : last.bmi < 25 ? '#10b981' : '#ef4444'}">${last.bmi}</div>
        <div class="text-muted">BMI – ${last.bmi < 18.5 ? 'Underweight' : last.bmi < 25 ? 'Normal' : 'Overweight'}</div>
      </div>
    </div>` : ''}

    <div class="card">
      <div class="card-title" style="margin-bottom:20px"><i class="fas fa-chart-line" style="color:#10b981"></i> Growth Chart</div>
      ${records.length >= 2 ? `<div style="height:250px;margin-bottom:20px"><canvas id="growth-chart-p"></canvas></div>` : ''}
      <div class="table-wrap">
        <table>
          <thead><tr><th>Date</th><th>Height</th><th>Weight</th><th>BMI</th><th>Status</th></tr></thead>
          <tbody>
            ${records.length ? records.map(r => {
              const bmiStatus = r.bmi < 18.5 ? 'Underweight' : r.bmi < 25 ? 'Normal' : 'Overweight';
              const bmiColor = r.bmi < 18.5 ? '#f59e0b' : r.bmi < 25 ? '#10b981' : '#ef4444';
              return `<tr>
                <td>${formatDate(r.date)}</td>
                <td><strong>${r.height} cm</strong></td>
                <td><strong>${r.weight} kg</strong></td>
                <td style="color:${bmiColor};font-weight:700">${r.bmi}</td>
                <td><span class="badge" style="background:${bmiColor}20;color:${bmiColor}">${bmiStatus}</span></td>
              </tr>`;
            }).join('') : `<tr><td colspan="5"><div class="empty-state"><i class="fas fa-chart-line"></i><h3>No growth records</h3></div></td></tr>`}
          </tbody>
        </table>
      </div>
    </div>`;

  renderLayout('parent-growth', content, 'Growth Tracker', child.name);

  if (records.length >= 2) {
    setTimeout(() => {
      const ctx = document.getElementById('growth-chart-p');
      if (!ctx) return;
      new Chart(ctx, {
        type: 'line',
        data: {
          labels: records.map(r => formatDate(r.date)),
          datasets: [
            { label: 'Height (cm)', data: records.map(r => r.height), borderColor: '#6366f1', tension: 0.4, fill: false },
            { label: 'Weight (kg)', data: records.map(r => r.weight), borderColor: '#10b981', tension: 0.4, fill: false }
          ]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }
      });
    }, 100);
  }
}

// ---- Activities ----
function renderParentActivities() {
  currentParentTab = 'parent-activities';
  const child = getSelectedChild();
  if (!child) { renderParentHome(); return; }
  const data = DB.get();
  const childActivities = data.activities.filter(a => a.studentIds.includes(child.id));
  const allActivities = data.activities.filter(a => !a.classId || a.classId === child.classId);

  const content = `
    ${renderChildSelector(child)}
    <div class="card">
      <div class="card-title" style="margin-bottom:16px"><i class="fas fa-running" style="color:#8b5cf6"></i> ${child.name}'s Activities</div>
      ${childActivities.length ? `
        <div class="grid-2">
          ${childActivities.map(a => `
            <div style="padding:16px;border:2px solid #ede9fe;border-radius:14px">
              <div style="font-size:16px;font-weight:700;color:#6366f1;margin-bottom:6px">${a.name}</div>
              <div class="text-muted"><i class="fas fa-calendar-day"></i> ${a.day}</div>
              <div class="text-muted"><i class="fas fa-clock"></i> ${a.time}</div>
              <div class="text-muted"><i class="fas fa-user"></i> ${a.instructor}</div>
            </div>`).join('')}
        </div>` : `<div class="empty-state"><i class="fas fa-running"></i><h3>Not enrolled in any activities</h3></div>`}
    </div>

    <div class="card">
      <div class="card-title" style="margin-bottom:16px">All Available Activities</div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Activity</th><th>Day</th><th>Time</th><th>Instructor</th><th>Enrolled</th></tr></thead>
          <tbody>
            ${allActivities.map(a => `<tr>
              <td><strong>${a.name}</strong></td>
              <td>${a.day}</td>
              <td>${a.time}</td>
              <td>${a.instructor}</td>
              <td>${a.studentIds.includes(child.id) ? '<span class="badge badge-green">Yes</span>' : '<span class="badge badge-gray">No</span>'}</td>
            </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>`;

  renderLayout('parent-activities', content, 'Activities', child.name);
}

// ---- Syllabus ----
function renderParentSyllabus() {
  currentParentTab = 'parent-syllabus';
  const child = getSelectedChild();
  if (!child) { renderParentHome(); return; }

  const [termFilter, setTermFilter] = [window._parentSylTerm || 'Term 1', (v) => { window._parentSylTerm = v; }];
  const syllabi = DB.getSyllabus(child.classId, termFilter);
  const cls = DB.getClass(child.classId);

  const content = `
    ${renderChildSelector(child)}
    <div class="card">
      <div class="card-header">
        <div class="card-title"><i class="fas fa-book-open" style="color:#8b5cf6"></i> Syllabus – ${cls ? cls.name : ''}</div>
        <div style="display:flex;gap:6px">
          ${['Term 1','Term 2','Term 3'].map(t => `<button class="btn btn-sm ${termFilter===t?'btn-primary':'btn-secondary'}" onclick="window._parentSylTerm='${t}';renderParentSyllabus()">${t}</button>`).join('')}
        </div>
      </div>

      ${syllabi.length ? syllabi.map(syl => {
        const done = syl.topics.filter(t => t.status === 'completed').length;
        const total = syl.topics.length;
        return `
        <div style="margin-bottom:24px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
            <div style="font-size:18px;font-weight:800">${syl.subject}</div>
            <span class="badge badge-blue">${done}/${total} topics done</span>
          </div>
          <div class="progress-bar" style="margin-bottom:14px">
            <div class="progress-fill" style="width:${total?Math.round(done/total*100):0}%"></div>
          </div>
          ${syl.topics.map(t => {
            const statusColors = { completed: '#10b981', in_progress: '#f59e0b', pending: '#94a3b8' };
            const statusLabels = { completed: 'Completed', in_progress: 'In Progress', pending: 'Upcoming' };
            return `
            <div style="display:flex;align-items:center;gap:12px;padding:12px;border-radius:10px;border:1px solid #e2e8f0;margin-bottom:8px">
              <div style="width:32px;height:32px;border-radius:50%;background:${statusColors[t.status]}20;display:flex;align-items:center;justify-content:center;flex-shrink:0">
                <i class="fas ${t.status==='completed'?'fa-check':t.status==='in_progress'?'fa-spinner':'fa-clock'}" style="color:${statusColors[t.status]}"></i>
              </div>
              <div style="flex:1">
                <div style="font-weight:600">${t.title}</div>
                <div class="text-muted">${t.description} · Weeks ${t.weeks}</div>
              </div>
              <span style="font-size:12px;font-weight:600;color:${statusColors[t.status]}">${statusLabels[t.status]}</span>
            </div>`;
          }).join('')}
          <hr class="divider"/>
        </div>`;
      }).join('') : `<div class="empty-state"><i class="fas fa-book-open"></i><h3>No syllabus for ${termFilter}</h3></div>`}
    </div>`;

  renderLayout('parent-syllabus', content, 'Syllabus', child.name);
}

// ---- Leave Application ----
function renderParentLeaves() {
  currentParentTab = 'parent-leaves';
  const user = Session.current();
  const child = getSelectedChild();
  if (!child) { renderParentHome(); return; }

  const leaves = DB.getLeaves(child.id, user.id);

  const content = `
    ${renderChildSelector(child)}
    <div class="grid-2">
      <!-- Apply Leave Form -->
      <div class="card">
        <div class="card-title" style="margin-bottom:16px"><i class="fas fa-plus-circle" style="color:#6366f1"></i> Apply for Leave</div>
        <div class="form-group">
          <label class="form-label">Student</label>
          <div style="display:flex;align-items:center;gap:10px;padding:10px;background:#f8fafc;border-radius:10px">
            ${avatarHtml(child.name, '#6366f1')}
            <strong>${child.name}</strong>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">From Date *</label>
            <input class="form-control" id="leave-from" type="date" min="${new Date().toISOString().split('T')[0]}"/>
          </div>
          <div class="form-group">
            <label class="form-label">To Date *</label>
            <input class="form-control" id="leave-to" type="date" min="${new Date().toISOString().split('T')[0]}"/>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Reason *</label>
          <textarea class="form-control" id="leave-reason" rows="4" placeholder="Please describe the reason for leave (medical, family event, etc.)..."></textarea>
        </div>
        <button class="btn btn-primary" style="width:100%;justify-content:center" onclick="applyLeave('${child.id}')">
          <i class="fas fa-paper-plane"></i> Submit Leave Application
        </button>
      </div>

      <!-- Leave History -->
      <div class="card">
        <div class="card-title" style="margin-bottom:16px"><i class="fas fa-history" style="color:#64748b"></i> Leave History</div>
        ${leaves.length ? leaves.map(l => {
          const colors = { pending: 'yellow', approved: 'green', rejected: 'red' };
          const icons = { pending: 'fa-clock', approved: 'fa-check-circle', rejected: 'fa-times-circle' };
          return `
          <div class="leave-card ${l.status}" style="margin-bottom:12px">
            <div style="display:flex;justify-content:space-between;align-items:flex-start">
              <div>
                <div style="font-weight:700;margin-bottom:4px">
                  <i class="fas ${icons[l.status]}" style="color:${l.status==='approved'?'#10b981':l.status==='pending'?'#f59e0b':'#ef4444'}"></i>
                  ${formatDate(l.fromDate)} – ${formatDate(l.toDate)}
                </div>
                <div style="font-size:13px;color:#374151">${l.reason}</div>
                ${l.reviewNote ? `<div style="font-size:12px;color:#64748b;margin-top:4px;padding:8px;background:#f8fafc;border-radius:6px">💬 ${l.reviewNote}</div>` : ''}
                <div style="font-size:11px;color:#94a3b8;margin-top:4px">Applied: ${formatDate(l.appliedOn)}</div>
              </div>
              <span class="badge badge-${colors[l.status]}">${l.status.toUpperCase()}</span>
            </div>
          </div>`;
        }).join('') : '<div class="empty-state" style="padding:30px"><i class="fas fa-calendar-times"></i><h3>No leaves applied</h3></div>'}
      </div>
    </div>`;

  renderLayout('parent-leaves', content, 'Apply Leave', child.name);
}

function applyLeave(childId) {
  const user = Session.current();
  const fromDate = document.getElementById('leave-from').value;
  const toDate = document.getElementById('leave-to').value;
  const reason = document.getElementById('leave-reason').value.trim();

  if (!fromDate || !toDate || !reason) { showToast('Please fill all required fields', 'error'); return; }
  if (fromDate > toDate) { showToast('From date cannot be after to date', 'error'); return; }

  const data = DB.get();
  data.leaves.push({
    id: DB.genId('l'), studentId: childId, parentId: user.id,
    fromDate, toDate, reason, status: 'pending',
    appliedOn: new Date().toISOString().split('T')[0],
    reviewedBy: null, reviewNote: ''
  });
  DB.commit();
  showToast('Leave application submitted!', 'success');
  renderParentLeaves();
}

// ---- Announcements ----
function renderParentAnnouncements() {
  currentParentTab = 'parent-announcements';
  const child = getSelectedChild();
  const anns = DB.getAnnouncements(child ? child.classId : null, 'parent');

  const content = `
    ${child ? renderChildSelector(child) : ''}
    <div class="card">
      <div class="card-title" style="margin-bottom:16px"><i class="fas fa-bullhorn" style="color:#f59e0b"></i> School Announcements</div>
      ${anns.map(a => {
        const poster = DB.getUser(a.postedBy);
        const cls = a.classId ? DB.getClass(a.classId) : null;
        return `
        <div style="padding:16px;border:1px solid #e2e8f0;border-radius:12px;margin-bottom:12px">
          <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:8px">
            <div style="font-size:16px;font-weight:700">${a.title}</div>
            ${cls ? `<span class="badge badge-blue">${cls.name}</span>` : '<span class="badge badge-purple">All School</span>'}
          </div>
          <p style="color:#374151;font-size:14px;margin:0 0 10px;line-height:1.6">${a.body}</p>
          <div style="font-size:12px;color:#94a3b8">
            <i class="fas fa-user"></i> ${poster ? poster.name : 'School'}
            &nbsp;·&nbsp; <i class="fas fa-calendar"></i> ${formatDate(a.date)}
          </div>
        </div>`;
      }).join('')}
      ${!anns.length ? '<div class="empty-state"><i class="fas fa-bullhorn"></i><h3>No announcements</h3></div>' : ''}
    </div>`;

  renderLayout('parent-announcements', content, 'Announcements');
}

// ---- Messages (Parent → Teacher) ----
let parentMsgTeacherId = null;

function renderParentMessages() {
  currentParentTab = 'parent-messages';
  const user = Session.current();
  const children = getParentChildren();
  const data = DB.get();

  // Get all teachers of my children's classes
  const teachers = [];
  children.forEach(child => {
    const teacher = child.classId ? DB.getClassTeacher(child.classId) : null;
    if (teacher && !teachers.find(t => t.id === teacher.id)) teachers.push(teacher);
  });

  const myMsgs = data.messages.filter(m => m.from === user.id || m.to === user.id);

  const content = `
    <div class="grid-2" style="height:600px">
      <!-- Teacher list -->
      <div class="card" style="padding:0;overflow:hidden">
        <div style="padding:16px;border-bottom:1px solid #e2e8f0;font-weight:700">Your Teachers</div>
        <div style="overflow-y:auto;height:calc(100% - 56px)">
          ${teachers.map(t => {
            const tMsgs = myMsgs.filter(m => m.from === t.id || m.to === t.id);
            const lastMsg = tMsgs[tMsgs.length - 1];
            const tClass = t.assignedClass ? DB.getClass(t.assignedClass) : null;
            return `
            <div class="flex gap-3" style="padding:14px 16px;cursor:pointer;border-bottom:1px solid #f1f5f9;align-items:center;${parentMsgTeacherId===t.id?'background:#ede9fe':''}" onclick="parentMsgTeacherId='${t.id}';renderParentMessages()">
              ${avatarHtml(t.name, t.avatar)}
              <div style="flex:1;overflow:hidden">
                <div style="font-weight:600;font-size:14px">${t.name}</div>
                <div class="text-muted" style="font-size:12px">${tClass ? tClass.name : 'Teacher'}</div>
                <div class="text-muted" style="font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
                  ${lastMsg ? lastMsg.text.slice(0,40)+'...' : 'Start a conversation'}
                </div>
              </div>
              <button class="btn btn-whatsapp btn-xs" onclick="event.stopPropagation();wa('${t.phone}','Hello ${t.name}, I am ${user.name}, parent of my child. I wanted to discuss their progress.')">
                <i class="fab fa-whatsapp"></i>
              </button>
            </div>`;
          }).join('')}
          ${!teachers.length ? '<div class="empty-state" style="padding:30px"><i class="fas fa-chalkboard-teacher"></i><h3>No teachers found</h3><p>Your children\'s class teachers will appear here</p></div>' : ''}
        </div>
      </div>

      <!-- Chat window -->
      <div class="card" style="padding:0;overflow:hidden;display:flex;flex-direction:column" id="parent-chat-window">
        ${parentMsgTeacherId ? renderParentChatWindow(parentMsgTeacherId) : `
        <div class="flex-center" style="height:100%;flex-direction:column;color:#94a3b8">
          <i class="fas fa-comment-dots" style="font-size:48px;margin-bottom:16px;opacity:0.4"></i>
          <p>Select a teacher to start chatting</p>
        </div>`}
      </div>
    </div>`;

  renderLayout('parent-messages', content, 'Messages', 'Chat with Teachers');
}

function renderParentChatWindow(teacherId) {
  const user = Session.current();
  const data = DB.get();
  const teacher = DB.getUser(teacherId);
  const msgs = data.messages.filter(m =>
    (m.from === user.id && m.to === teacherId) ||
    (m.from === teacherId && m.to === user.id)
  ).sort((a, b) => a.time.localeCompare(b.time));

  return `
    <div style="padding:16px;border-bottom:1px solid #e2e8f0;display:flex;justify-content:space-between;align-items:center">
      <div style="display:flex;align-items:center;gap:10px">
        ${teacher ? avatarHtml(teacher.name, teacher.avatar) : ''}
        <div>
          <div style="font-weight:700">${teacher ? teacher.name : ''}</div>
          <div class="text-muted" style="font-size:12px">Class Teacher</div>
        </div>
      </div>
      ${teacher ? `<button class="btn btn-whatsapp btn-sm" onclick="wa('${teacher.phone}','Hello ${teacher.name}, I am ${user.name}. I wanted to reach out regarding my child.')">
        <i class="fab fa-whatsapp"></i> WhatsApp
      </button>` : ''}
    </div>
    <div id="parent-chat-messages" style="flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column">
      ${msgs.map(m => `
        <div class="msg-bubble ${m.from === user.id ? 'msg-sent' : 'msg-recv'}">
          ${m.text}
          <div style="font-size:10px;opacity:0.7;margin-top:4px;text-align:right">${formatDateTime(m.time)}</div>
        </div>`).join('')}
      ${!msgs.length ? '<div class="text-muted" style="text-align:center;margin:auto">Start the conversation with ${teacher ? teacher.name : "the teacher"}</div>' : ''}
    </div>
    <div style="padding:14px;border-top:1px solid #e2e8f0;display:flex;gap:10px">
      <input class="form-control" id="parent-msg-input" placeholder="Type a message..." onkeydown="if(event.key==='Enter')parentSendMessage('${teacherId}')"/>
      <button class="btn btn-primary" onclick="parentSendMessage('${teacherId}')"><i class="fas fa-paper-plane"></i></button>
    </div>`;
}

function parentSendMessage(toId) {
  const input = document.getElementById('parent-msg-input');
  const text = input ? input.value.trim() : '';
  if (!text) return;
  const data = DB.get();
  const child = getSelectedChild();
  data.messages.push({
    id: DB.genId('m'), from: Session.current().id, to: toId,
    studentId: child ? child.id : null,
    text, time: new Date().toISOString().replace('T', ' ').slice(0, 16),
    read: false, type: 'inapp'
  });
  DB.commit();
  input.value = '';
  const chatWin = document.getElementById('parent-chat-window');
  if (chatWin) chatWin.innerHTML = renderParentChatWindow(toId);
  const msgArea = document.getElementById('parent-chat-messages');
  if (msgArea) msgArea.scrollTop = msgArea.scrollHeight;
}

// ---- Gallery ----
function renderParentGallery() {
  currentParentTab = 'parent-gallery';
  const child = getSelectedChild();
  if (!child) {
    renderLayout('parent-gallery', '<div class="empty-state" style="padding:80px"><i class="fas fa-images" style="font-size:64px;color:#c7d2fe"></i><h3>No Children Linked</h3></div>', 'Gallery');
    return;
  }

  const data = DB.get();
  const allPhotos = data.gallery || [];
  const photos = allPhotos.filter(p =>
    (p.studentIds || []).includes(child.id) || p.classId === child.classId
  ).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const content = `
    ${renderChildSelector(child)}

    <div style="margin-bottom:20px">
      <h3 style="font-size:16px;font-weight:700;color:#1e293b;margin:0 0 4px">Activity Gallery</h3>
      <p style="color:#64748b;font-size:13px;margin:0">${photos.length} photo${photos.length!==1?'s':''} featuring ${child.name}</p>
    </div>

    ${photos.length === 0 ? `
      <div class="empty-state" style="padding:80px">
        <i class="fas fa-images" style="font-size:64px;color:#c7d2fe"></i>
        <h3 style="margin:16px 0 8px">No Photos Yet</h3>
        <p>Activity photos of ${child.name} will appear here when uploaded by the school</p>
      </div>
    ` : `
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:16px">
        ${photos.map(p => renderParentGalleryCard(p, child)).join('')}
      </div>
    `}

    <div class="modal-overlay" id="parent-gallery-lightbox" style="display:none" onclick="if(event.target===this)closeParentGalleryLightbox()">
      <div id="parent-gallery-lightbox-content" style="background:#fff;border-radius:16px;max-width:720px;width:95%;overflow:hidden"></div>
    </div>
  `;

  renderLayout('parent-gallery', content, 'Gallery', child.name);
}

function renderParentGalleryCard(p, child) {
  const cls = p.classId ? DB.getClass(p.classId) : null;
  const isTagged = (p.studentIds || []).includes(child.id);
  const bgColors = ['#667eea','#764ba2','#10b981','#f59e0b','#ef4444','#6366f1'];
  const bg = bgColors[Math.abs((p.id.charCodeAt(3) || 0)) % bgColors.length];

  return `
    <div class="card" style="padding:0;overflow:hidden;border-radius:14px;cursor:pointer;transition:box-shadow 0.2s"
         onclick="openParentGalleryLightbox('${p.id}')"
         onmouseenter="this.style.boxShadow='0 8px 30px rgba(99,102,241,0.18)'"
         onmouseleave="this.style.boxShadow=''">
      <div style="position:relative;height:175px;overflow:hidden;background:#f1f5f9">
        ${p.imageData ?
          `<img src="${p.imageData}" style="width:100%;height:100%;object-fit:cover" alt="${p.title}">` :
          `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,${bg},${bg}cc)">
            <i class="fas fa-image" style="font-size:40px;color:rgba(255,255,255,0.5)"></i>
          </div>`
        }
        <div style="position:absolute;inset:0;background:linear-gradient(to bottom,transparent 55%,rgba(0,0,0,0.35));pointer-events:none"></div>
        ${isTagged ? `<span style="position:absolute;top:10px;left:10px;background:#6366f1;color:#fff;font-size:10px;font-weight:700;padding:3px 8px;border-radius:10px"><i class="fas fa-star"></i> Featured</span>` : ''}
        ${p.imageData ? `
          <a href="${p.imageData}" download="${p.title.replace(/[^a-z0-9]/gi,'_')}.jpg"
             onclick="event.stopPropagation()"
             title="Download"
             style="position:absolute;top:8px;right:8px;width:28px;height:28px;border-radius:50%;background:rgba(0,0,0,0.5);color:#fff;display:flex;align-items:center;justify-content:center;font-size:12px;text-decoration:none">
            <i class="fas fa-download"></i>
          </a>` : ''}
      </div>
      <div style="padding:12px">
        <div style="font-weight:700;font-size:13px;color:#1e293b;margin-bottom:4px">${p.title}</div>
        <div style="font-size:12px;color:#64748b"><i class="fas fa-calendar-alt" style="margin-right:4px"></i>${formatDate(p.date)}</div>
        ${cls ? `<div style="font-size:11px;color:#94a3b8;margin-top:4px">${cls.name}</div>` : ''}
      </div>
    </div>
  `;
}

function openParentGalleryLightbox(photoId) {
  const data = DB.get();
  const p = (data.gallery || []).find(g => g.id === photoId);
  if (!p) return;
  const child = getSelectedChild();
  const cls = p.classId ? DB.getClass(p.classId) : null;
  const taggedStudents = (p.studentIds || []).map(sid => DB.getStudent(sid)).filter(Boolean);
  const uploader = DB.getUser(p.uploadedBy);

  document.getElementById('parent-gallery-lightbox-content').innerHTML = `
    <div style="position:relative">
      ${p.imageData ?
        `<img src="${p.imageData}" style="width:100%;max-height:420px;object-fit:cover;display:block" alt="${p.title}">` :
        `<div style="height:260px;background:linear-gradient(135deg,#667eea,#764ba2);display:flex;align-items:center;justify-content:center">
          <i class="fas fa-image" style="font-size:64px;color:rgba(255,255,255,0.4)"></i>
        </div>`
      }
      <button onclick="closeParentGalleryLightbox()" style="position:absolute;top:12px;right:12px;width:36px;height:36px;border-radius:50%;background:rgba(0,0,0,0.5);border:none;color:#fff;cursor:pointer;font-size:18px;line-height:36px;text-align:center">×</button>
      ${p.imageData ? `
        <a href="${p.imageData}" download="${p.title.replace(/[^a-z0-9]/gi,'_')}.jpg"
           style="position:absolute;top:12px;left:12px;display:flex;align-items:center;gap:6px;padding:6px 14px;background:rgba(0,0,0,0.5);color:#fff;border-radius:20px;font-size:12px;font-weight:600;text-decoration:none;backdrop-filter:blur(4px)"
           onclick="event.stopPropagation()">
          <i class="fas fa-download"></i> Download
        </a>` : ''}
    </div>
    <div style="padding:20px">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">
        <h3 style="margin:0;font-size:17px;font-weight:800;color:#1e293b;flex:1">${p.title}</h3>
        ${cls ? `<span class="badge badge-indigo">${cls.name}</span>` : ''}
      </div>
      ${p.description ? `<p style="color:#64748b;margin:0 0 12px;font-size:14px">${p.description}</p>` : ''}
      <div style="display:flex;gap:16px;flex-wrap:wrap;font-size:13px;color:#64748b;margin-bottom:${taggedStudents.length?'14px':'0'}">
        <span><i class="fas fa-calendar-alt"></i> ${formatDate(p.date)}</span>
        ${uploader ? `<span><i class="fas fa-chalkboard-teacher"></i> ${uploader.name}</span>` : ''}
      </div>
      ${taggedStudents.length ? `
        <div style="background:#f8faff;border-radius:10px;padding:14px">
          <div style="font-size:12px;font-weight:600;color:#94a3b8;margin-bottom:10px;text-transform:uppercase;letter-spacing:0.05em">Students in this photo</div>
          <div style="display:flex;flex-wrap:wrap;gap:8px">
            ${taggedStudents.map(s => {
              const isThisChild = s.id === (child||{}).id;
              return '<div style="display:flex;align-items:center;gap:6px;padding:6px 12px;background:' + (isThisChild?'#ede9fe':'#fff') + ';border:1px solid ' + (isThisChild?'#6366f1':'#e2e8f0') + ';border-radius:20px;font-size:13px">'
                + avatarHtml(s.name,'#6366f1','avatar-xs')
                + '<span style="font-weight:600;color:' + (isThisChild?'#4f46e5':'#1e293b') + '">' + s.name + '</span>'
                + (isThisChild ? '<i class="fas fa-star" style="font-size:10px;color:#6366f1"></i>' : '')
                + '</div>';
            }).join('')}
          </div>
        </div>
      ` : ''}
    </div>
  `;
  document.getElementById('parent-gallery-lightbox').style.display = 'flex';
}

function closeParentGalleryLightbox() {
  const lb = document.getElementById('parent-gallery-lightbox');
  if (lb) lb.style.display = 'none';
}

// ---- Register parent routes ----
registerRoute('parent-home', renderParentHome);
registerRoute('parent-reports', renderParentReports);
registerRoute('parent-attendance', renderParentAttendance);
registerRoute('parent-growth', renderParentGrowth);
registerRoute('parent-activities', renderParentActivities);
registerRoute('parent-syllabus', renderParentSyllabus);
registerRoute('parent-leaves', renderParentLeaves);
registerRoute('parent-announcements', renderParentAnnouncements);
registerRoute('parent-messages', renderParentMessages);
registerRoute('parent-gallery', renderParentGallery);
