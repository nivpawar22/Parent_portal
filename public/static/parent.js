// ════════════════════════════════════════════════════
//  EduTrack  –  Parent Portal (Read-Only)
// ════════════════════════════════════════════════════

const Parent = {
  currentPage: 'dashboard',
  selectedStudentId: null,

  // ── Shell ──────────────────────────────────────────
  render() {
    const session  = AUTH.current();
    const children = DB.getParentStudents(session.id);
    if (children.length) this.selectedStudentId = children[0].id;

    document.getElementById('app').innerHTML = `
      <div class="flex h-screen overflow-hidden">
        <!-- Sidebar -->
        <aside class="sidebar-wrap sidebar-parent w-60 flex flex-col h-screen overflow-y-auto shrink-0 p-4 no-print" id="parent-sidebar">
          <div class="flex items-center gap-3 mb-6 px-2 pt-2">
            <div class="w-9 h-9 bg-white/20 rounded-xl flex items-center justify-center text-white font-black text-sm">ET</div>
            <div>
              <div class="text-white font-black text-sm">EduTrack</div>
              <div class="text-indigo-300 text-xs">Parent Portal</div>
            </div>
          </div>

          <!-- Child switcher -->
          ${children.length > 1 ? `
          <div class="mb-4 px-1">
            <div class="text-indigo-300 text-xs font-600 mb-2 px-1">MY CHILDREN</div>
            <div class="space-y-1" id="child-switcher">
              ${children.map(c => `
                <div class="flex items-center gap-2 p-2 rounded-xl cursor-pointer transition hover:bg-white/10 ${c.id===this.selectedStudentId?'bg-white/20':''}"
                     onclick="Parent.switchChild('${c.id}')">
                  ${avatarHTML(c.name, 28, `av-${c.color||'blue'}`)}
                  <span class="text-white text-sm font-600">${c.name}</span>
                </div>`).join('')}
            </div>
          </div>` : children.length === 1 ? `
          <div class="mb-4 px-1">
            <div class="flex items-center gap-3 p-3 bg-white/10 rounded-xl">
              ${avatarHTML(children[0].name, 36, `av-${children[0].color||'blue'}`)}
              <div><div class="text-white font-700 text-sm">${children[0].name}</div>
              <div class="text-indigo-300 text-xs">${DB.getClasses().find(c=>c.id===children[0].classId)?.name||''}</div></div>
            </div>
          </div>` : ''}

          <nav class="flex-1 space-y-1">
            <div class="nav-link active" id="pnav-dashboard"   onclick="Parent.go('dashboard')">  <i class="fas fa-th-large"></i>    Overview</div>
            <div class="nav-link"        id="pnav-report"      onclick="Parent.go('report')">      <i class="fas fa-file-alt"></i>    Report Card</div>
            <div class="nav-link"        id="pnav-attendance"  onclick="Parent.go('attendance')">  <i class="fas fa-calendar-check"></i> Attendance</div>
            <div class="nav-link"        id="pnav-growth"      onclick="Parent.go('growth')">      <i class="fas fa-chart-line"></i>   Growth</div>
            <div class="nav-link"        id="pnav-activities"  onclick="Parent.go('activities')">  <i class="fas fa-running"></i>      Activities</div>
            <div class="nav-link"        id="pnav-announcements" onclick="Parent.go('announcements')"><i class="fas fa-bullhorn"></i>  Announcements</div>
          </nav>

          <div class="mt-4 border-t border-white/20 pt-4 space-y-1">
            <div class="px-2 py-2 flex items-center gap-3">
              ${avatarHTML(session.name, 32, 'av-pink')}
              <div><div class="text-white text-xs font-700 truncate" style="max-width:110px">${session.name}</div>
              <div class="text-indigo-300 text-xs">Parent</div></div>
            </div>
            <div class="nav-link text-red-300" onclick="APP.logout()"><i class="fas fa-sign-out-alt"></i> Sign Out</div>
          </div>
        </aside>

        <!-- Main -->
        <main class="flex-1 overflow-y-auto bg-slate-50" id="parent-main">
          <div id="parent-content" class="p-6 fade-in"></div>
        </main>
      </div>
      <div id="toast-container"></div>`;

    if (!children.length) {
      document.getElementById('parent-content').innerHTML = `
        <div class="empty-state mt-20">
          <div class="icon">👨‍👩‍👧‍👦</div>
          <h3>No children linked to your account</h3>
          <p>Please contact the school administrator to link your children to this account.</p>
        </div>`;
      return;
    }
    this.go('dashboard');
  },

  switchChild(id) {
    this.selectedStudentId = id;
    // Update switcher highlight
    document.querySelectorAll('#child-switcher > div').forEach(d => {
      d.classList.toggle('bg-white/20', d.getAttribute('onclick')?.includes(id));
    });
    this.go(this.currentPage);
  },

  go(page) {
    this.currentPage = page;
    document.querySelectorAll('.nav-link').forEach(n => n.classList.remove('active'));
    const nav = document.getElementById('pnav-' + page);
    if (nav) nav.classList.add('active');
    const el = document.getElementById('parent-content');
    el.classList.remove('fade-in'); void el.offsetWidth; el.classList.add('fade-in');
    const pages = {
      dashboard:     () => this.renderDashboard(),
      report:        () => this.renderReport(),
      attendance:    () => this.renderAttendance(),
      growth:        () => this.renderGrowth(),
      activities:    () => this.renderActivities(),
      announcements: () => this.renderAnnouncements(),
    };
    if (pages[page]) pages[page]();
  },

  // ── Active child helper ────────────────────────────
  child() { return DB.getStudent(this.selectedStudentId); },

  // ════════════════════════════════════════════════
  //  PARENT DASHBOARD
  // ════════════════════════════════════════════════
  renderDashboard() {
    const session  = AUTH.current();
    const children = DB.getParentStudents(session.id);
    const el       = document.getElementById('parent-content');

    if (!children.length) { el.innerHTML = '<p class="text-slate-400">No children linked.</p>'; return; }

    const anns = DB.getActiveAnnouncements().slice(0, 3);

    let kidsHTML = children.map(st => {
      const cls    = DB.getClasses().find(c => c.id === st.classId);
      const grades = DB.getStudentGrades(st.id);
      const att    = DB.attSummary(DB.getStudentAttendance(st.id));
      const growth = DB.getStudentGrowth(st.id);
      const latest = growth[growth.length - 1];
      const avg    = DB.gradeAvg(grades);
      const letter = DB.scoreToLetter(avg);
      const bySubject = {};
      grades.forEach(g => { if (!bySubject[g.subject]) bySubject[g.subject] = []; bySubject[g.subject].push(g.score); });
      const topSubject = Object.entries(bySubject)
        .map(([s, scores]) => ({ s, avg: Math.round(scores.reduce((a,b)=>a+b,0)/scores.length) }))
        .sort((a,b) => b.avg - a.avg)[0];
      const lowSubject = Object.entries(bySubject)
        .map(([s, scores]) => ({ s, avg: Math.round(scores.reduce((a,b)=>a+b,0)/scores.length) }))
        .sort((a,b) => a.avg - b.avg)[0];

      return `
        <div class="card p-5 mb-5">
          <!-- Child header -->
          <div class="flex items-center gap-4 mb-5 pb-4 border-b border-slate-100">
            ${avatarHTML(st.name, 56, `av-${st.color||'blue'}`)}
            <div class="flex-1">
              <div class="text-xl font-black text-slate-800">${st.name}</div>
              <div class="text-slate-500 text-sm mt-0.5">${cls ? cls.name : '—'} &nbsp;·&nbsp; Roll #${st.rollNo}</div>
              <div class="flex gap-2 mt-2 flex-wrap">
                ${st.gender ? `<span class="badge badge-gray">${st.gender}</span>` : ''}
                ${st.bloodGroup ? `<span class="badge badge-red">${st.bloodGroup}</span>` : ''}
                <span class="badge grade-${letter}">Grade ${letter}</span>
              </div>
            </div>
            <button class="btn btn-outline btn-sm no-print" onclick="Parent.switchChild('${st.id}');Parent.go('report')">
              <i class="fas fa-file-alt mr-1"></i>Full Report
            </button>
          </div>

          <!-- Stats row -->
          <div class="grid-4 mb-5">
            <div class="bg-indigo-50 rounded-xl p-4 text-center">
              <div class="text-2xl font-black text-indigo-700">${avg}%</div>
              <div class="text-xs text-indigo-500 mt-1">Academic Avg</div>
            </div>
            <div class="bg-green-50 rounded-xl p-4 text-center">
              <div class="text-2xl font-black text-green-700">${att.pct}%</div>
              <div class="text-xs text-green-500 mt-1">Attendance</div>
            </div>
            <div class="bg-blue-50 rounded-xl p-4 text-center">
              <div class="text-2xl font-black text-blue-700">${latest ? latest.height + ' cm' : '—'}</div>
              <div class="text-xs text-blue-500 mt-1">Height</div>
            </div>
            <div class="bg-purple-50 rounded-xl p-4 text-center">
              <div class="text-2xl font-black text-purple-700">${latest ? latest.weight + ' kg' : '—'}</div>
              <div class="text-xs text-purple-500 mt-1">Weight</div>
            </div>
          </div>

          <!-- Subject highlights -->
          ${topSubject || lowSubject ? `
          <div class="grid-2 mb-5">
            ${topSubject ? `<div class="flex items-center gap-3 p-3 bg-green-50 rounded-xl">
              <div class="w-9 h-9 bg-green-100 rounded-xl flex items-center justify-center text-green-600 text-lg">⭐</div>
              <div><div class="text-xs text-green-600 font-700">Best Subject</div>
              <div class="font-800 text-slate-800">${topSubject.s}</div>
              <div class="text-green-700 text-sm font-700">${topSubject.avg}%</div></div>
            </div>` : ''}
            ${lowSubject ? `<div class="flex items-center gap-3 p-3 bg-orange-50 rounded-xl">
              <div class="w-9 h-9 bg-orange-100 rounded-xl flex items-center justify-center text-orange-600 text-lg">📚</div>
              <div><div class="text-xs text-orange-600 font-700">Needs Attention</div>
              <div class="font-800 text-slate-800">${lowSubject.s}</div>
              <div class="text-orange-700 text-sm font-700">${lowSubject.avg}%</div></div>
            </div>` : ''}
          </div>` : ''}

          <!-- Attendance bar -->
          <div class="mb-2">
            <div class="flex justify-between text-sm mb-1.5">
              <span class="text-slate-500 font-500">Attendance Rate</span>
              <span class="font-700 ${att.pct>=85?'text-green-600':att.pct>=70?'text-yellow-600':'text-red-600'}">${att.pct}%</span>
            </div>
            <div class="progress-bar">
              <div class="progress-fill" style="width:${att.pct}%;background:${att.pct>=85?'#16a34a':att.pct>=70?'#d97706':'#dc2626'}"></div>
            </div>
            <div class="flex gap-4 mt-2 text-xs text-slate-400">
              <span class="text-green-600">✓ ${att.present} Present</span>
              <span class="text-red-500">✗ ${att.absent} Absent</span>
              <span class="text-yellow-600">⏱ ${att.late} Late</span>
            </div>
          </div>
        </div>`;
    }).join('');

    // Announcements panel
    let annHTML = `
      <div class="card p-5">
        <div class="font-black text-slate-800 mb-4 text-base">📢 School Announcements</div>
        <div class="space-y-3">
          ${anns.map(a => {
            const tColors = { Event:'badge-green', Meeting:'badge-blue', Academic:'badge-purple', Health:'badge-red', General:'badge-gray' };
            return `<div class="p-3 bg-slate-50 rounded-xl">
              <div class="flex items-center gap-2 mb-1">
                <span class="badge ${tColors[a.type]||'badge-gray'} text-xs">${a.type}</span>
                <span class="text-xs text-slate-400">${DB.fmtShort(a.createdAt)}</span>
              </div>
              <div class="font-700 text-slate-800 text-sm">${a.title}</div>
              <div class="text-xs text-slate-500 mt-0.5">${a.body}</div>
            </div>`;
          }).join('')}
          ${!anns.length ? '<p class="text-slate-400 text-sm">No announcements at this time.</p>' : ''}
        </div>
      </div>`;

    el.innerHTML = `
      <div class="section-header">
        <div><div class="section-title">Welcome, ${session.name.split('&')[0].trim()} 👋</div>
        <div class="section-sub">Here's your children's latest progress</div></div>
        <div class="text-sm text-slate-400"><i class="far fa-calendar mr-1"></i>${DB.fmt(DB.today())}</div>
      </div>
      ${kidsHTML}
      ${annHTML}`;

    // Animate progress bars
    setTimeout(() => {
      el.querySelectorAll('.progress-fill').forEach(b => {
        const w = b.style.width; b.style.width = '0';
        setTimeout(() => { b.style.width = w; }, 60);
      });
    }, 60);
  },

  // ════════════════════════════════════════════════
  //  REPORT CARD
  // ════════════════════════════════════════════════
  renderReport() {
    const session  = AUTH.current();
    const children = DB.getParentStudents(session.id);
    const el       = document.getElementById('parent-content');

    const st = this.child();
    if (!st) { el.innerHTML = '<p class="text-slate-400">No student selected.</p>'; return; }

    const cls    = DB.getClasses().find(c => c.id === st.classId);
    const par    = DB.getParents().find(p => p.id === st.parentId);
    const grades = DB.getStudentGrades(st.id);
    const terms  = [...new Set(grades.map(g => g.term))].sort();
    const selTerm = terms[terms.length - 1] || '';

    const subjects = [...new Set(grades.map(g => g.subject))].sort();
    const avg = DB.gradeAvg(grades);

    // Build per-subject per-term grid
    const termGradeMap = {};
    grades.forEach(g => {
      if (!termGradeMap[g.subject]) termGradeMap[g.subject] = {};
      termGradeMap[g.subject][g.term] = g;
    });

    const currentTermGrades = grades.filter(g => g.term === selTerm);
    const currentAvg = DB.gradeAvg(currentTermGrades);

    const subjectRows = subjects.map(sub => {
      const g = (termGradeMap[sub] || {})[selTerm];
      if (!g) return '';
      const letter = DB.scoreToLetter(g.score);
      const barColor = DB.gradeColor(g.score);
      return `<tr>
        <td><span class="font-600 text-slate-800">${sub}</span></td>
        <td><div class="flex items-center gap-3">
          <div class="progress-bar flex-1" style="min-width:80px"><div class="progress-fill" style="width:${g.score}%;background:${barColor}"></div></div>
          <span class="font-800 text-sm" style="color:${barColor}">${g.score}%</span>
        </div></td>
        <td><span class="badge grade-${letter} text-sm">${letter}</span></td>
        <td><span class="text-xs text-slate-500 italic">"${g.comment||'No comment'}"</span></td>
      </tr>`;
    }).join('');

    // Term comparison chart data
    const termAvgs = terms.map(t => ({
      term: t,
      avg: DB.gradeAvg(grades.filter(g => g.term === t))
    }));

    el.innerHTML = `
      <div class="section-header no-print">
        <div>
          <div class="section-title">Report Card</div>
          <div class="section-sub">${st.name} — Academic Performance</div>
        </div>
        <div class="flex gap-2 no-print">
          ${children.length > 1 ? `<select class="form-select" style="width:160px" onchange="Parent.switchChild(this.value);Parent.go('report')">
            ${children.map(c=>`<option value="${c.id}"${c.id===st.id?' selected':''}>${c.name}</option>`).join('')}
          </select>` : ''}
          <button class="btn btn-ghost" onclick="window.print()"><i class="fas fa-print mr-1"></i>Print</button>
        </div>
      </div>

      <!-- Print Header -->
      <div class="card p-6 mb-5">
        <div class="flex items-center gap-5 mb-5">
          ${avatarHTML(st.name, 60, `av-${st.color||'blue'}`)}
          <div class="flex-1">
            <div class="text-2xl font-black text-slate-800">${st.name}</div>
            <div class="text-slate-500 mt-0.5">${cls ? cls.name : '—'} &nbsp;·&nbsp; Roll No: ${st.rollNo}</div>
            <div class="text-slate-400 text-sm mt-0.5">Class Teacher: ${cls ? cls.teacher : '—'}</div>
          </div>
          <div class="text-right">
            <div class="text-5xl font-black text-indigo-600">${currentAvg}%</div>
            <div class="text-2xl font-black text-slate-700">Grade ${DB.scoreToLetter(currentAvg)}</div>
            <div class="text-sm text-slate-400 mt-1">${selTerm || 'Overall'}</div>
            <div class="mt-2 text-sm font-700 ${currentAvg>=90?'text-green-600':currentAvg>=80?'text-blue-600':currentAvg>=70?'text-yellow-600':'text-red-600'}">
              ${currentAvg>=90?'🌟 Outstanding':currentAvg>=80?'👍 Good Job':currentAvg>=70?'📚 Keep Going':'💪 Needs Improvement'}
            </div>
          </div>
        </div>

        <!-- Term selector -->
        ${terms.length > 1 ? `
        <div class="tab-bar mb-5 no-print" id="term-tabs">
          ${terms.map(t => `<button class="tab-btn ${t===selTerm?'active':''}" onclick="Parent.switchReportTerm('${t}')">${t}</button>`).join('')}
        </div>` : ''}

        <!-- Subjects table -->
        <div id="report-subjects">
          ${subjectRows ? `<div class="table-wrap"><table>
            <thead><tr><th>Subject</th><th>Score</th><th>Grade</th><th>Teacher Comment</th></tr></thead>
            <tbody>${subjectRows}</tbody>
          </table></div>` : '<p class="text-slate-400 text-sm py-4">No grades available for this term.</p>'}
        </div>
      </div>

      <!-- Term trend chart -->
      ${termAvgs.length > 1 ? `
      <div class="card p-5 mb-5">
        <h3 class="font-bold text-slate-800 mb-4">Performance Trend Across Terms</h3>
        <div style="height:200px"><canvas id="chart-term-trend"></canvas></div>
      </div>` : ''}

      <!-- Subject radar -->
      ${currentTermGrades.length >= 3 ? `
      <div class="card p-5">
        <h3 class="font-bold text-slate-800 mb-4">Subject Overview – ${selTerm}</h3>
        <div style="height:280px"><canvas id="chart-subject-radar"></canvas></div>
      </div>` : ''}`;

    // Animate progress bars
    setTimeout(() => {
      el.querySelectorAll('.progress-fill').forEach(b => {
        const w = b.style.width; b.style.width = '0';
        setTimeout(() => { b.style.width = w; }, 60);
      });
      // Charts
      if (termAvgs.length > 1) {
        makeLineChart('chart-term-trend',
          termAvgs.map(t => t.term),
          [{ label:'Average Score', data:termAvgs.map(t=>t.avg),
             borderColor:'#6366f1', backgroundColor:'#6366f122', fill:true, tension:.4, pointRadius:5 }]
        );
      }
      if (currentTermGrades.length >= 3) {
        const subMap = {};
        currentTermGrades.forEach(g => { subMap[g.subject] = g.score; });
        const labels = Object.keys(subMap);
        makeRadarChart('chart-subject-radar', labels, labels.map(l => subMap[l]));
      }
    }, 100);

    // Store selected term for switching
    this._selectedTerm = selTerm;
    this._reportTerms  = terms;
  },

  switchReportTerm(term) {
    this._selectedTerm = term;
    const st = this.child();
    if (!st) return;
    const grades  = DB.getStudentGrades(st.id).filter(g => g.term === term);
    const subjects = [...new Set(DB.getStudentGrades(st.id).map(g => g.subject))].sort();
    const avg = DB.gradeAvg(grades);
    const termGradeMap = {};
    DB.getStudentGrades(st.id).forEach(g => {
      if (!termGradeMap[g.subject]) termGradeMap[g.subject] = {};
      termGradeMap[g.subject][g.term] = g;
    });

    // Update tab highlights
    document.querySelectorAll('#term-tabs .tab-btn').forEach(b => {
      b.classList.toggle('active', b.textContent.trim() === term);
    });

    const subjectRows = subjects.map(sub => {
      const g = (termGradeMap[sub] || {})[term];
      if (!g) return '';
      const letter   = DB.scoreToLetter(g.score);
      const barColor = DB.gradeColor(g.score);
      return `<tr>
        <td><span class="font-600 text-slate-800">${sub}</span></td>
        <td><div class="flex items-center gap-3">
          <div class="progress-bar flex-1" style="min-width:80px"><div class="progress-fill" style="width:${g.score}%;background:${barColor}"></div></div>
          <span class="font-800 text-sm" style="color:${barColor}">${g.score}%</span>
        </div></td>
        <td><span class="badge grade-${letter}">${letter}</span></td>
        <td><span class="text-xs text-slate-500 italic">"${g.comment||'No comment'}"</span></td>
      </tr>`;
    }).join('');

    document.getElementById('report-subjects').innerHTML =
      subjectRows ? `<div class="table-wrap"><table>
        <thead><tr><th>Subject</th><th>Score</th><th>Grade</th><th>Teacher Comment</th></tr></thead>
        <tbody>${subjectRows}</tbody>
      </table></div>` : '<p class="text-slate-400 text-sm py-4">No grades available for this term.</p>';

    setTimeout(() => {
      document.querySelectorAll('#report-subjects .progress-fill').forEach(b => {
        const w = b.style.width; b.style.width = '0'; setTimeout(() => { b.style.width = w; }, 60);
      });
      if (grades.length >= 3) {
        const subMap = {};
        grades.forEach(g => { subMap[g.subject] = g.score; });
        const labels = Object.keys(subMap);
        makeRadarChart('chart-subject-radar', labels, labels.map(l => subMap[l]));
      }
    }, 80);
  },

  // ════════════════════════════════════════════════
  //  ATTENDANCE
  // ════════════════════════════════════════════════
  renderAttendance() {
    const session  = AUTH.current();
    const children = DB.getParentStudents(session.id);
    const el       = document.getElementById('parent-content');
    const st       = this.child();
    if (!st) { el.innerHTML = '<p class="text-slate-400">No student selected.</p>'; return; }

    const attRecs = DB.getStudentAttendance(st.id).sort((a,b) => new Date(b.date) - new Date(a.date));
    const att     = DB.attSummary(attRecs);

    const statusColors = { present:'text-green-600', absent:'text-red-500', late:'text-yellow-600', holiday:'text-slate-400' };
    const statusIcons  = { present:'fa-check-circle', absent:'fa-times-circle', late:'fa-clock', holiday:'fa-umbrella-beach' };
    const statusBadge  = { present:'badge-green', absent:'badge-red', late:'badge-yellow', holiday:'badge-gray' };

    el.innerHTML = `
      <div class="section-header no-print">
        <div><div class="section-title">Attendance</div><div class="section-sub">${st.name}</div></div>
        ${children.length > 1 ? `<select class="form-select no-print" style="width:160px" onchange="Parent.switchChild(this.value);Parent.go('attendance')">
          ${children.map(c=>`<option value="${c.id}"${c.id===st.id?' selected':''}>${c.name}</option>`).join('')}
        </select>` : ''}
      </div>

      <!-- Stats -->
      <div class="grid-4 mb-5">
        <div class="stat-card text-center border-l-4 border-green-500">
          <div class="text-3xl font-black text-green-600">${att.present}</div>
          <div class="text-slate-400 text-sm mt-1">Present</div>
        </div>
        <div class="stat-card text-center border-l-4 border-red-400">
          <div class="text-3xl font-black text-red-500">${att.absent}</div>
          <div class="text-slate-400 text-sm mt-1">Absent</div>
        </div>
        <div class="stat-card text-center border-l-4 border-yellow-400">
          <div class="text-3xl font-black text-yellow-600">${att.late}</div>
          <div class="text-slate-400 text-sm mt-1">Late</div>
        </div>
        <div class="stat-card text-center border-l-4 border-indigo-400">
          <div class="text-3xl font-black text-indigo-600">${att.pct}%</div>
          <div class="text-slate-400 text-sm mt-1">Rate</div>
        </div>
      </div>

      <div class="grid" style="grid-template-columns:300px 1fr;gap:20px;margin-bottom:20px">
        <!-- Doughnut -->
        <div class="card p-5 flex flex-col items-center">
          <h3 class="font-bold text-slate-800 mb-3 self-start">Attendance Breakdown</h3>
          <div style="height:180px;width:180px;position:relative">
            <canvas id="chart-att-donut"></canvas>
            <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;flex-direction:column">
              <div class="text-2xl font-black text-slate-800">${att.pct}%</div>
              <div class="text-xs text-slate-400">attendance</div>
            </div>
          </div>
          <div class="mt-4 text-center text-sm font-700 ${att.pct>=85?'text-green-600':att.pct>=70?'text-yellow-600':'text-red-600'}">
            ${att.pct>=85?'🌟 Excellent!':att.pct>=70?'⚠️ Needs Improvement':'❌ Concerning – Contact School'}
          </div>
        </div>
        <!-- Recent records -->
        <div class="card p-5">
          <h3 class="font-bold text-slate-800 mb-4">Recent Attendance (Last 20 Days)</h3>
          <div class="space-y-1.5 max-h-64 overflow-y-auto">
            ${attRecs.slice(0,20).map(r => `
              <div class="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 transition">
                <div class="flex items-center gap-3">
                  <i class="fas ${statusIcons[r.status]||'fa-circle'} ${statusColors[r.status]||'text-slate-400'}"></i>
                  <span class="text-sm text-slate-700">${DB.fmt(r.date)}</span>
                </div>
                <div class="flex items-center gap-2">
                  ${r.note ? `<span class="text-xs text-slate-400 italic">${r.note}</span>` : ''}
                  <span class="badge ${statusBadge[r.status]||'badge-gray'} capitalize">${r.status}</span>
                </div>
              </div>`).join('')}
            ${!attRecs.length ? '<p class="text-slate-400 text-sm text-center py-6">No records yet.</p>' : ''}
          </div>
        </div>
      </div>`;

    setTimeout(() => {
      makeDoughnutChart('chart-att-donut',
        ['Present','Absent','Late'],
        [att.present, att.absent, att.late],
        ['#16a34a','#dc2626','#f59e0b']
      );
    }, 100);
  },

  // ════════════════════════════════════════════════
  //  GROWTH
  // ════════════════════════════════════════════════
  renderGrowth() {
    const session  = AUTH.current();
    const children = DB.getParentStudents(session.id);
    const el       = document.getElementById('parent-content');
    const st       = this.child();
    if (!st) { el.innerHTML = '<p class="text-slate-400">No student selected.</p>'; return; }

    const growth = DB.getStudentGrowth(st.id);
    const latest = growth[growth.length - 1];
    const prev   = growth[growth.length - 2];
    const bmiVal = latest ? DB.bmi(latest.height, latest.weight) : null;
    const bmiInfo= bmiVal ? DB.bmiLabel(bmiVal) : null;
    const hDiff  = (latest && prev) ? (latest.height - prev.height).toFixed(1) : null;
    const wDiff  = (latest && prev) ? (latest.weight - prev.weight).toFixed(1) : null;

    el.innerHTML = `
      <div class="section-header no-print">
        <div><div class="section-title">Growth Tracker</div><div class="section-sub">${st.name}</div></div>
        ${children.length > 1 ? `<select class="form-select no-print" style="width:160px" onchange="Parent.switchChild(this.value);Parent.go('growth')">
          ${children.map(c=>`<option value="${c.id}"${c.id===st.id?' selected':''}>${c.name}</option>`).join('')}
        </select>` : ''}
      </div>

      <div class="grid-4 mb-5">
        <div class="stat-card text-center">
          <div class="text-3xl font-black text-blue-600">${latest ? latest.height+' cm' : '—'}</div>
          <div class="text-slate-400 text-sm mt-1">Height ${hDiff ? `<span class="text-green-500 text-xs">+${hDiff}cm</span>` : ''}</div>
        </div>
        <div class="stat-card text-center">
          <div class="text-3xl font-black text-purple-600">${latest ? latest.weight+' kg' : '—'}</div>
          <div class="text-slate-400 text-sm mt-1">Weight ${wDiff ? `<span class="text-blue-500 text-xs">+${wDiff}kg</span>` : ''}</div>
        </div>
        <div class="stat-card text-center">
          <div class="text-3xl font-black" style="color:${bmiInfo?bmiInfo.color:'#64748b'}">${bmiVal||'—'}</div>
          <div class="text-slate-400 text-sm mt-1">BMI${bmiInfo?' · '+bmiInfo.label:''}</div>
        </div>
        <div class="stat-card text-center">
          <div class="text-3xl font-black text-slate-800">${growth.length}</div>
          <div class="text-slate-400 text-sm mt-1">Records</div>
        </div>
      </div>

      <!-- Charts -->
      <div class="grid" style="grid-template-columns:1fr 1fr;gap:20px;margin-bottom:20px">
        <div class="card p-5"><h3 class="font-bold text-slate-800 mb-3">Height Over Time</h3>
          <div style="height:200px"><canvas id="chart-growth-height"></canvas></div></div>
        <div class="card p-5"><h3 class="font-bold text-slate-800 mb-3">Weight Over Time</h3>
          <div style="height:200px"><canvas id="chart-growth-weight"></canvas></div></div>
      </div>

      <!-- Table -->
      <div class="card p-5">
        <h3 class="font-bold text-slate-800 mb-4">Growth History</h3>
        <div class="table-wrap">
          <table><thead><tr><th>Date</th><th>Height</th><th>Weight</th><th>BMI</th><th>Status</th><th>Note</th></tr></thead>
          <tbody>
            ${growth.slice().reverse().map(g => {
              const b  = DB.bmi(g.height, g.weight);
              const bi = b ? DB.bmiLabel(b) : null;
              return `<tr>
                <td>${DB.fmt(g.date)}</td>
                <td><span class="font-700 text-blue-700">${g.height} cm</span></td>
                <td><span class="font-700 text-purple-700">${g.weight} kg</span></td>
                <td><span class="font-700">${b||'—'}</span></td>
                <td>${bi ? `<span class="font-600 text-sm" style="color:${bi.color}">${bi.label}</span>` : '—'}</td>
                <td><span class="text-slate-500 text-sm">${g.note||'—'}</span></td>
              </tr>`;
            }).join('')}
            ${!growth.length ? '<tr><td colspan="6" class="text-center text-slate-400 py-8">No growth records available.</td></tr>' : ''}
          </tbody></table>
        </div>
      </div>`;

    if (growth.length) {
      setTimeout(() => {
        const labels = growth.map(g => DB.fmtShort(g.date));
        makeLineChart('chart-growth-height', labels,
          [{ label:'Height (cm)', data:growth.map(g=>g.height), borderColor:'#6366f1', backgroundColor:'#6366f122', fill:true, tension:.4, pointRadius:4 }]);
        makeLineChart('chart-growth-weight', labels,
          [{ label:'Weight (kg)', data:growth.map(g=>g.weight), borderColor:'#10b981', backgroundColor:'#10b98122', fill:true, tension:.4, pointRadius:4 }]);
      }, 100);
    }
  },

  // ════════════════════════════════════════════════
  //  ACTIVITIES
  // ════════════════════════════════════════════════
  renderActivities() {
    const session  = AUTH.current();
    const children = DB.getParentStudents(session.id);
    const el       = document.getElementById('parent-content');
    const st       = this.child();
    if (!st) { el.innerHTML = '<p class="text-slate-400">No student selected.</p>'; return; }

    const acts = DB.getStudentActivities(st.id);
    const icons = { Sports:'⚽', Academic:'📚', Arts:'🎨', Music:'🎵', Other:'🎯' };
    const typeColors = { Sports:'badge-green', Academic:'badge-blue', Arts:'badge-purple', Music:'badge-yellow', Other:'badge-gray' };

    el.innerHTML = `
      <div class="section-header no-print">
        <div><div class="section-title">Activities &amp; Clubs</div><div class="section-sub">${st.name}</div></div>
        ${children.length > 1 ? `<select class="form-select no-print" style="width:160px" onchange="Parent.switchChild(this.value);Parent.go('activities')">
          ${children.map(c=>`<option value="${c.id}"${c.id===st.id?' selected':''}>${c.name}</option>`).join('')}
        </select>` : ''}
      </div>

      ${acts.length ? `
      <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:16px">
        ${acts.map(a => `
          <div class="card p-5 hover:shadow-md transition">
            <div class="flex items-center gap-3 mb-3">
              <div class="w-12 h-12 bg-indigo-50 rounded-xl flex items-center justify-center text-2xl">${icons[a.type]||'🎯'}</div>
              <div>
                <div class="font-black text-slate-800">${a.name}</div>
                <span class="badge ${typeColors[a.type]||'badge-gray'} mt-0.5">${a.type}</span>
              </div>
            </div>
            <div class="space-y-2 text-sm text-slate-600">
              ${a.schedule ? `<div class="flex items-center gap-2"><i class="fas fa-clock text-slate-400 w-4"></i>${a.schedule}</div>` : ''}
              ${a.coach ? `<div class="flex items-center gap-2"><i class="fas fa-user-tie text-slate-400 w-4"></i>${a.coach}</div>` : ''}
              <div class="flex items-center gap-2"><i class="fas fa-calendar-alt text-slate-400 w-4"></i>Since ${DB.fmt(a.joinDate)}</div>
            </div>
          </div>`).join('')}
      </div>` :
      `<div class="empty-state"><div class="icon">🏃</div><h3>No activities enrolled</h3>
       <p>Contact the school to enroll your child in extracurricular activities.</p></div>`}`;
  },

  // ════════════════════════════════════════════════
  //  ANNOUNCEMENTS
  // ════════════════════════════════════════════════
  renderAnnouncements() {
    const el   = document.getElementById('parent-content');
    const anns = DB.getActiveAnnouncements();
    const typeColors = { Event:'badge-green', Meeting:'badge-blue', Academic:'badge-purple', Health:'badge-red', General:'badge-gray' };
    const typeIcons  = { Event:'fa-calendar-star', Meeting:'fa-handshake', Academic:'fa-graduation-cap', Health:'fa-heartbeat', General:'fa-info-circle' };

    el.innerHTML = `
      <div class="section-header">
        <div><div class="section-title">Announcements</div><div class="section-sub">Latest from the school</div></div>
      </div>
      <div class="space-y-4">
        ${anns.map(a => `
          <div class="card p-5">
            <div class="flex items-start gap-4">
              <div class="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600 shrink-0 mt-0.5">
                <i class="fas ${typeIcons[a.type]||'fa-bell'}"></i>
              </div>
              <div class="flex-1">
                <div class="flex items-center gap-2 mb-1.5 flex-wrap">
                  <span class="badge ${typeColors[a.type]||'badge-gray'}">${a.type}</span>
                  <span class="text-slate-400 text-xs">${DB.fmt(a.createdAt)}</span>
                </div>
                <div class="font-black text-slate-800 text-base mb-1">${a.title}</div>
                <div class="text-slate-600 text-sm leading-relaxed">${a.body}</div>
              </div>
            </div>
          </div>`).join('')}
        ${!anns.length ? `<div class="empty-state"><div class="icon">📢</div>
          <h3>No announcements right now</h3><p>Check back later for updates from the school.</p></div>` : ''}
      </div>`;
  },
};
