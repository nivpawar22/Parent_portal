// ════════════════════════════════════════════════════
//  EduTrack  –  Admin Panel
// ════════════════════════════════════════════════════

const Admin = {
  currentPage: 'dashboard',
  selectedStudentId: null,

  // ── Shell ──────────────────────────────────────────
  render() {
    const session = AUTH.current();
    document.getElementById('app').innerHTML = `
      <div class="flex h-screen overflow-hidden">
        <!-- Sidebar -->
        <aside class="sidebar-wrap sidebar-admin w-60 flex flex-col h-screen overflow-y-auto shrink-0 p-4 no-print" id="admin-sidebar">
          <div class="flex items-center gap-3 mb-8 px-2 pt-2">
            <div class="w-9 h-9 bg-indigo-500 rounded-xl flex items-center justify-center text-white font-black text-sm">ET</div>
            <div>
              <div class="text-white font-black text-sm">EduTrack</div>
              <div class="text-slate-400 text-xs">Admin Panel</div>
            </div>
          </div>
          <nav class="flex-1 space-y-1">
            <div class="nav-link active" id="nav-dashboard"   onclick="Admin.go('dashboard')">  <i class="fas fa-th-large"></i>   Dashboard</div>
            <div class="nav-link"        id="nav-students"    onclick="Admin.go('students')">    <i class="fas fa-user-graduate"></i> Students</div>
            <div class="nav-link"        id="nav-parents"     onclick="Admin.go('parents')">     <i class="fas fa-users"></i>       Parents</div>
            <div class="nav-link"        id="nav-classes"     onclick="Admin.go('classes')">     <i class="fas fa-chalkboard-teacher"></i> Classes</div>
            <div class="nav-link"        id="nav-grades"      onclick="Admin.go('grades')">      <i class="fas fa-star"></i>        Grades</div>
            <div class="nav-link"        id="nav-attendance"  onclick="Admin.go('attendance')">  <i class="fas fa-calendar-check"></i> Attendance</div>
            <div class="nav-link"        id="nav-growth"      onclick="Admin.go('growth')">      <i class="fas fa-chart-line"></i>  Growth</div>
            <div class="nav-link"        id="nav-activities"  onclick="Admin.go('activities')">  <i class="fas fa-running"></i>     Activities</div>
            <div class="nav-link"        id="nav-announcements" onclick="Admin.go('announcements')"><i class="fas fa-bullhorn"></i> Announcements</div>
          </nav>
          <div class="mt-4 border-t border-slate-700 pt-4 space-y-1">
            <div class="px-2 py-2 flex items-center gap-3">
              <div class="avatar av-indigo" style="width:32px;height:32px;font-size:12px">${initials(session.name)}</div>
              <div><div class="text-white text-xs font-700">${session.name}</div><div class="text-slate-400 text-xs">Administrator</div></div>
            </div>
            <div class="nav-link text-red-400" onclick="APP.logout()"><i class="fas fa-sign-out-alt"></i> Sign Out</div>
          </div>
        </aside>
        <!-- Main -->
        <main class="flex-1 overflow-y-auto bg-slate-50" id="admin-main">
          <div id="admin-content" class="p-6 fade-in"></div>
        </main>
      </div>
      <div id="toast-container"></div>`;
    this.go('dashboard');
  },

  go(page) {
    this.currentPage = page;
    document.querySelectorAll('.nav-link').forEach(n => n.classList.remove('active'));
    const nav = document.getElementById('nav-' + page);
    if (nav) nav.classList.add('active');
    const el = document.getElementById('admin-content');
    el.classList.remove('fade-in'); void el.offsetWidth; el.classList.add('fade-in');
    const pages = {
      dashboard: () => this.renderDashboard(),
      students:  () => this.renderStudents(),
      parents:   () => this.renderParents(),
      classes:   () => this.renderClasses(),
      grades:    () => this.renderGrades(),
      attendance:() => this.renderAttendance(),
      growth:    () => this.renderGrowth(),
      activities:() => this.renderActivities(),
      announcements:() => this.renderAnnouncements(),
    };
    if (pages[page]) pages[page](); else el.innerHTML = '<p class="text-gray-400">Coming soon.</p>';
  },

  // ════════════════════════════════════════════════
  //  DASHBOARD
  // ════════════════════════════════════════════════
  renderDashboard() {
    const students      = DB.getStudents();
    const parents       = DB.getParents();
    const classes       = DB.getClasses();
    const grades        = DB.getGrades();
    const attendance    = DB.getAttendance();
    const announcements = DB.getActiveAnnouncements();

    const totalStudents = students.length;
    const avgScore      = DB.gradeAvg(grades);
    const todayAtt      = attendance.filter(a => a.date === DB.today());
    const presentToday  = todayAtt.filter(a => a.status === 'present').length;
    const attPct        = totalStudents > 0 ? Math.round(presentToday / totalStudents * 100) : 0;

    // Per-class summary
    const classSummaries = classes.map(cls => {
      const sts = DB.getStudentsByClass(cls.id);
      const gds = grades.filter(g => sts.some(s => s.id === g.studentId));
      return { ...cls, count: sts.length, avg: DB.gradeAvg(gds) };
    });

    // Recent students
    const recent = students.slice(-5).reverse();

    const el = document.getElementById('admin-content');
    el.innerHTML = `
      <div class="section-header">
        <div><div class="section-title">Dashboard</div><div class="section-sub">Overview of school performance</div></div>
        <div class="text-sm text-slate-400"><i class="far fa-calendar mr-1"></i>${DB.fmt(DB.today())}</div>
      </div>

      <!-- Stats -->
      <div class="grid-4 mb-6">
        ${this._statCard('fa-user-graduate','Total Students', totalStudents, 'bg-blue-50','text-blue-600')}
        ${this._statCard('fa-users','Parents Registered', parents.length, 'bg-purple-50','text-purple-600')}
        ${this._statCard('fa-star','Avg Score', avgScore+'%', 'bg-green-50','text-green-600')}
        ${this._statCard('fa-calendar-check','Today Attendance', attPct+'%', 'bg-orange-50','text-orange-600')}
      </div>

      <!-- Class Summary & Attendance -->
      <div class="grid" style="grid-template-columns:1fr 1fr;gap:20px;margin-bottom:20px">
        <div class="card p-5">
          <h3 class="font-bold text-slate-800 mb-4">Class Performance</h3>
          <div style="height:200px"><canvas id="chart-class-perf"></canvas></div>
        </div>
        <div class="card p-5">
          <h3 class="font-bold text-slate-800 mb-4">Today's Attendance</h3>
          <div class="flex items-center gap-6">
            <div style="height:160px;width:160px;flex-shrink:0"><canvas id="chart-att-today"></canvas></div>
            <div class="space-y-3 flex-1">
              ${[['Present','#16a34a',presentToday],['Absent','#dc2626',todayAtt.filter(a=>a.status==='absent').length],['Late','#d97706',todayAtt.filter(a=>a.status==='late').length],['No Record','#94a3b8',totalStudents-todayAtt.length]]
                .map(([l,c,v])=>`<div class="flex items-center justify-between"><div class="flex items-center gap-2"><span class="att-dot" style="background:${c}"></span><span class="text-sm text-slate-600">${l}</span></div><span class="font-bold text-slate-800">${v}</span></div>`).join('')}
            </div>
          </div>
        </div>
      </div>

      <!-- Recent students + Announcements -->
      <div class="grid" style="grid-template-columns:2fr 1fr;gap:20px">
        <div class="card p-5">
          <div class="flex items-center justify-between mb-4">
            <h3 class="font-bold text-slate-800">Recent Students</h3>
            <button class="btn btn-sm btn-outline" onclick="Admin.go('students')">View All</button>
          </div>
          <div class="table-wrap">
            <table><thead><tr><th>Student</th><th>Class</th><th>Avg Score</th><th>Attendance</th></tr></thead>
            <tbody>${recent.map(st => {
              const cls = classes.find(c=>c.id===st.classId);
              const sgr = DB.getStudentGrades(st.id);
              const sa  = DB.attSummary(DB.getStudentAttendance(st.id));
              const avg = DB.gradeAvg(sgr);
              return `<tr>
                <td><div class="flex items-center gap-3">${avatarHTML(st.name,32,`av-${st.color||'blue'}`)}<div><div class="font-600 text-slate-800 text-sm">${st.name}</div><div class="text-slate-400 text-xs">#${st.rollNo}</div></div></div></td>
                <td><span class="text-sm">${cls?cls.name:'—'}</span></td>
                <td><span class="badge grade-${DB.scoreToLetter(avg)}">${avg}%</span></td>
                <td><span class="badge ${sa.pct>=85?'badge-green':sa.pct>=70?'badge-yellow':'badge-red'}">${sa.pct}%</span></td>
              </tr>`;
            }).join('')}</tbody></table>
          </div>
        </div>
        <div class="card p-5">
          <div class="flex items-center justify-between mb-4">
            <h3 class="font-bold text-slate-800">Announcements</h3>
            <button class="btn btn-sm btn-outline" onclick="Admin.go('announcements')">Manage</button>
          </div>
          <div class="space-y-3">
            ${announcements.slice(0,4).map(a => `
              <div class="p-3 rounded-xl bg-slate-50">
                <div class="flex items-center gap-2 mb-1">
                  <span class="badge badge-blue text-xs">${a.type}</span>
                  <span class="text-xs text-slate-400">${DB.fmtShort(a.createdAt)}</span>
                </div>
                <div class="font-700 text-slate-800 text-sm">${a.title}</div>
                <div class="text-xs text-slate-500 mt-1 line-clamp-2">${a.body}</div>
              </div>`).join('')}
            ${!announcements.length ? '<p class="text-slate-400 text-sm">No announcements.</p>' : ''}
          </div>
        </div>
      </div>`;

    // Charts
    setTimeout(() => {
      makeBarChart('chart-class-perf',
        classSummaries.map(c=>c.name.split('–')[0].trim()),
        classSummaries.map(c=>c.avg));
      const abs = todayAtt.filter(a=>a.status==='absent').length;
      const lat = todayAtt.filter(a=>a.status==='late').length;
      const nor = totalStudents - todayAtt.length;
      makeDoughnutChart('chart-att-today',
        ['Present','Absent','Late','No Record'],
        [presentToday, abs, lat, nor],
        ['#16a34a','#dc2626','#f59e0b','#cbd5e1']);
    }, 80);
  },

  _statCard(icon, label, value, bg, textColor) {
    return `<div class="stat-card">
      <div class="flex items-center justify-between mb-3">
        <div class="text-sm font-600 text-slate-500">${label}</div>
        <div class="${bg} ${textColor} w-9 h-9 rounded-xl flex items-center justify-center"><i class="fas ${icon} text-sm"></i></div>
      </div>
      <div class="text-3xl font-black text-slate-800">${value}</div>
    </div>`;
  },

  // ════════════════════════════════════════════════
  //  STUDENTS
  // ════════════════════════════════════════════════
  renderStudents() {
    const students = DB.getStudents();
    const classes  = DB.getClasses();
    const el = document.getElementById('admin-content');
    el.innerHTML = `
      <div class="section-header">
        <div><div class="section-title">Students</div><div class="section-sub">${students.length} students enrolled</div></div>
        <button class="btn btn-primary" onclick="Admin.openAddStudentModal()"><i class="fas fa-plus"></i> Add Student</button>
      </div>
      <!-- Filter -->
      <div class="card p-4 mb-5 flex flex-wrap gap-3 items-center no-print">
        <input id="stu-search" type="text" class="form-input" style="width:220px" placeholder="Search student..." oninput="Admin.filterStudents()"/>
        <select id="stu-class-filter" class="form-select" style="width:180px" onchange="Admin.filterStudents()">
          <option value="">All Classes</option>
          ${classes.map(c=>`<option value="${c.id}">${c.name}</option>`).join('')}
        </select>
        <select id="stu-gender-filter" class="form-select" style="width:140px" onchange="Admin.filterStudents()">
          <option value="">All Genders</option><option>Male</option><option>Female</option>
        </select>
      </div>
      <div class="card">
        <div class="table-wrap">
          <table id="students-table">
            <thead><tr><th>Student</th><th>Roll No</th><th>Class</th><th>Gender</th><th>DOB</th><th>Parent</th><th>Avg Grade</th><th>Actions</th></tr></thead>
            <tbody id="students-tbody"></tbody>
          </table>
        </div>
      </div>`;
    this._renderStudentRows(students, classes);
  },

  _renderStudentRows(students, classes) {
    const parents = DB.getParents();
    const grades  = DB.getGrades();
    const tbody = document.getElementById('students-tbody');
    if (!tbody) return;
    if (!students.length) { tbody.innerHTML = `<tr><td colspan="8" class="text-center text-slate-400 py-12">No students found.</td></tr>`; return; }
    tbody.innerHTML = students.map(st => {
      const cls    = classes.find(c=>c.id===st.classId);
      const par    = parents.find(p=>p.id===st.parentId);
      const sgr    = grades.filter(g=>g.studentId===st.id);
      const avg    = DB.gradeAvg(sgr);
      const letter = DB.scoreToLetter(avg);
      return `<tr>
        <td><div class="flex items-center gap-3">${avatarHTML(st.name,34,`av-${st.color||'blue'}`)}<div><div class="font-600 text-slate-800 text-sm">${st.name}</div><div class="text-slate-400 text-xs">${st.gender||''}</div></div></div></td>
        <td><span class="font-mono text-slate-600">#${st.rollNo}</span></td>
        <td>${cls?`<span class="badge badge-blue">${cls.name}</span>`:'—'}</td>
        <td>${st.gender||'—'}</td>
        <td>${DB.fmt(st.dob)}</td>
        <td>${par?`<span class="text-sm text-slate-600">${par.name}</span>`:'<span class="text-slate-400 text-sm">Not assigned</span>'}</td>
        <td>${sgr.length?`<span class="badge grade-${letter}">${letter} (${avg}%)</span>`:'<span class="text-slate-400">—</span>'}</td>
        <td>
          <div class="flex gap-2">
            <button class="btn btn-ghost btn-sm btn-icon" title="View" onclick="Admin.viewStudent('${st.id}')"><i class="fas fa-eye text-slate-500"></i></button>
            <button class="btn btn-ghost btn-sm btn-icon" title="Edit" onclick="Admin.openEditStudentModal('${st.id}')"><i class="fas fa-edit text-blue-500"></i></button>
            <button class="btn btn-ghost btn-sm btn-icon" title="Delete" onclick="Admin.deleteStudent('${st.id}')"><i class="fas fa-trash text-red-400"></i></button>
          </div>
        </td>
      </tr>`;
    }).join('');
  },

  filterStudents() {
    const q   = (document.getElementById('stu-search')?.value||'').toLowerCase();
    const cls = document.getElementById('stu-class-filter')?.value||'';
    const gen = document.getElementById('stu-gender-filter')?.value||'';
    let students = DB.getStudents();
    if (q)   students = students.filter(s => s.name.toLowerCase().includes(q) || s.rollNo.includes(q));
    if (cls) students = students.filter(s => s.classId === cls);
    if (gen) students = students.filter(s => s.gender === gen);
    this._renderStudentRows(students, DB.getClasses());
  },

  openAddStudentModal() {
    const classes = DB.getClasses();
    const parents = DB.getParents();
    const colors  = ['purple','pink','blue','green','orange','red','teal','indigo'];
    buildModal('modal-add-student','Add New Student', `
      <div class="grid-2">
        <div class="form-group"><label class="form-label">Full Name *</label><input id="as-name" class="form-input" placeholder="e.g. Emma Johnson"/></div>
        <div class="form-group"><label class="form-label">Roll Number *</label><input id="as-roll" class="form-input" placeholder="e.g. 007"/></div>
      </div>
      <div class="grid-2">
        <div class="form-group"><label class="form-label">Class *</label>
          <select id="as-class" class="form-select"><option value="">Select Class</option>${classes.map(c=>`<option value="${c.id}">${c.name}</option>`).join('')}</select></div>
        <div class="form-group"><label class="form-label">Assign Parent</label>
          <select id="as-parent" class="form-select"><option value="">None</option>${parents.map(p=>`<option value="${p.id}">${p.name}</option>`).join('')}</select></div>
      </div>
      <div class="grid-3">
        <div class="form-group"><label class="form-label">Date of Birth</label><input id="as-dob" type="date" class="form-input"/></div>
        <div class="form-group"><label class="form-label">Gender</label>
          <select id="as-gender" class="form-select"><option value="">Select</option><option>Male</option><option>Female</option></select></div>
        <div class="form-group"><label class="form-label">Blood Group</label>
          <select id="as-blood" class="form-select"><option value="">Select</option>${['A+','A-','B+','B-','O+','O-','AB+','AB-'].map(b=>`<option>${b}</option>`).join('')}</select></div>
      </div>
      <div class="form-group"><label class="form-label">Address</label><input id="as-address" class="form-input" placeholder="Home address"/></div>
      <div class="form-group"><label class="form-label">Emergency Contact</label><input id="as-emergency" class="form-input" placeholder="Phone number"/></div>
      <div class="form-group"><label class="form-label">Join Date</label><input id="as-join" type="date" class="form-input" value="${DB.today()}"/></div>
      <div class="form-group"><label class="form-label">Avatar Color</label>
        <div class="flex gap-2 flex-wrap" id="as-color-picker">
          ${colors.map(c=>`<div class="avatar av-${c} cursor-pointer ring-offset-2" style="width:30px;height:30px;font-size:11px" data-color="${c}" onclick="Admin.pickColor('${c}')" title="${c}"></div>`).join('')}
        </div>
        <input type="hidden" id="as-color" value="blue"/>
      </div>`,
      `<button class="btn btn-ghost" onclick="closeModal('modal-add-student')">Cancel</button>
       <button class="btn btn-primary" onclick="Admin.saveNewStudent()"><i class="fas fa-save mr-1"></i>Save Student</button>`,
      'max-w-2xl');
    openModal('modal-add-student');
    Admin.pickColor('blue');
  },

  pickColor(color) {
    document.querySelectorAll('#as-color-picker .avatar').forEach(d => {
      d.style.outline='none'; d.style.boxShadow='none';
    });
    const el = document.querySelector(`#as-color-picker [data-color="${color}"]`);
    if (el) el.style.boxShadow = '0 0 0 3px #fff, 0 0 0 5px #6366f1';
    const inp = document.getElementById('as-color');
    if (inp) inp.value = color;
  },

  saveNewStudent() {
    const name = document.getElementById('as-name')?.value.trim();
    const roll = document.getElementById('as-roll')?.value.trim();
    const cls  = document.getElementById('as-class')?.value;
    if (!name || !roll || !cls) { showToast('Name, Roll No and Class are required.','error'); return; }
    const st = {
      id: DB.uid(), name, rollNo: roll, classId: cls,
      parentId:  document.getElementById('as-parent')?.value||'',
      dob:       document.getElementById('as-dob')?.value||'',
      gender:    document.getElementById('as-gender')?.value||'',
      bloodGroup:document.getElementById('as-blood')?.value||'',
      address:   document.getElementById('as-address')?.value.trim()||'',
      emergencyContact:document.getElementById('as-emergency')?.value.trim()||'',
      joinDate:  document.getElementById('as-join')?.value||DB.today(),
      color:     document.getElementById('as-color')?.value||'blue',
      photo:'',
    };
    const students = DB.getStudents();
    students.push(st);
    DB.saveStudents(students);
    closeModal('modal-add-student');
    showToast('Student added successfully!');
    this.renderStudents();
  },

  openEditStudentModal(id) {
    const st = DB.getStudent(id);
    if (!st) return;
    const classes = DB.getClasses();
    const parents = DB.getParents();
    const colors  = ['purple','pink','blue','green','orange','red','teal','indigo'];
    buildModal('modal-edit-student',`Edit Student – ${st.name}`, `
      <div class="grid-2">
        <div class="form-group"><label class="form-label">Full Name *</label><input id="es-name" class="form-input" value="${st.name}"/></div>
        <div class="form-group"><label class="form-label">Roll Number *</label><input id="es-roll" class="form-input" value="${st.rollNo}"/></div>
      </div>
      <div class="grid-2">
        <div class="form-group"><label class="form-label">Class *</label>
          <select id="es-class" class="form-select">${classes.map(c=>`<option value="${c.id}"${c.id===st.classId?' selected':''}>${c.name}</option>`).join('')}</select></div>
        <div class="form-group"><label class="form-label">Assign Parent</label>
          <select id="es-parent" class="form-select"><option value="">None</option>${parents.map(p=>`<option value="${p.id}"${p.id===st.parentId?' selected':''}>${p.name}</option>`).join('')}</select></div>
      </div>
      <div class="grid-3">
        <div class="form-group"><label class="form-label">Date of Birth</label><input id="es-dob" type="date" class="form-input" value="${st.dob||''}"/></div>
        <div class="form-group"><label class="form-label">Gender</label>
          <select id="es-gender" class="form-select">${['','Male','Female'].map(g=>`<option${g===st.gender?' selected':''}>${g}</option>`).join('')}</select></div>
        <div class="form-group"><label class="form-label">Blood Group</label>
          <select id="es-blood" class="form-select"><option value="">Select</option>${['A+','A-','B+','B-','O+','O-','AB+','AB-'].map(b=>`<option${b===st.bloodGroup?' selected':''}>${b}</option>`).join('')}</select></div>
      </div>
      <div class="form-group"><label class="form-label">Address</label><input id="es-address" class="form-input" value="${st.address||''}"/></div>
      <div class="form-group"><label class="form-label">Emergency Contact</label><input id="es-emergency" class="form-input" value="${st.emergencyContact||''}"/></div>
      <div class="form-group"><label class="form-label">Avatar Color</label>
        <div class="flex gap-2 flex-wrap" id="es-color-picker">
          ${colors.map(c=>`<div class="avatar av-${c} cursor-pointer" style="width:30px;height:30px;font-size:11px" data-color="${c}" onclick="Admin.pickEditColor('${c}')" title="${c}"></div>`).join('')}
        </div>
        <input type="hidden" id="es-color" value="${st.color||'blue'}"/>
      </div>`,
      `<button class="btn btn-ghost" onclick="closeModal('modal-edit-student')">Cancel</button>
       <button class="btn btn-primary" onclick="Admin.saveEditStudent('${id}')"><i class="fas fa-save mr-1"></i>Update</button>`,
      'max-w-2xl');
    openModal('modal-edit-student');
    setTimeout(()=>Admin.pickEditColor(st.color||'blue'),50);
  },

  pickEditColor(color) {
    document.querySelectorAll('#es-color-picker .avatar').forEach(d=>d.style.boxShadow='none');
    const el = document.querySelector(`#es-color-picker [data-color="${color}"]`);
    if (el) el.style.boxShadow='0 0 0 3px #fff, 0 0 0 5px #6366f1';
    const inp=document.getElementById('es-color'); if(inp) inp.value=color;
  },

  saveEditStudent(id) {
    const name=document.getElementById('es-name')?.value.trim();
    const roll=document.getElementById('es-roll')?.value.trim();
    const cls =document.getElementById('es-class')?.value;
    if (!name||!roll||!cls){showToast('Name, Roll No and Class are required.','error');return;}
    const students=DB.getStudents();
    const idx=students.findIndex(s=>s.id===id);
    if(idx<0)return;
    students[idx]={
      ...students[idx], name, rollNo:roll, classId:cls,
      parentId:document.getElementById('es-parent')?.value||'',
      dob:document.getElementById('es-dob')?.value||'',
      gender:document.getElementById('es-gender')?.value||'',
      bloodGroup:document.getElementById('es-blood')?.value||'',
      address:document.getElementById('es-address')?.value.trim()||'',
      emergencyContact:document.getElementById('es-emergency')?.value.trim()||'',
      color:document.getElementById('es-color')?.value||'blue',
    };
    DB.saveStudents(students);
    closeModal('modal-edit-student');
    showToast('Student updated!');
    this.renderStudents();
  },

  deleteStudent(id) {
    const st=DB.getStudent(id);
    if(!st||!confirm(`Delete ${st.name}? This will remove all their data.`))return;
    DB.saveStudents(DB.getStudents().filter(s=>s.id!==id));
    DB.saveGrades(DB.getGrades().filter(g=>g.studentId!==id));
    DB.saveAttendance(DB.getAttendance().filter(a=>a.studentId!==id));
    DB.saveGrowth(DB.getGrowth().filter(g=>g.studentId!==id));
    DB.saveActivities(DB.getActivities().filter(a=>a.studentId!==id));
    showToast('Student deleted.','info');
    this.renderStudents();
  },

  viewStudent(id) {
    this.selectedStudentId = id;
    const st       = DB.getStudent(id);
    const cls      = DB.getClasses().find(c=>c.id===st.classId);
    const par      = DB.getParents().find(p=>p.id===st.parentId);
    const grades   = DB.getStudentGrades(id);
    const attRecs  = DB.getStudentAttendance(id);
    const att      = DB.attSummary(attRecs);
    const growth   = DB.getStudentGrowth(id);
    const latest   = growth[growth.length-1];
    const bmi      = latest ? DB.bmi(latest.height, latest.weight) : null;
    const bmiInfo  = bmi ? DB.bmiLabel(bmi) : null;
    const acts     = DB.getStudentActivities(id);
    const avg      = DB.gradeAvg(grades);
    const bySubject= {};
    grades.forEach(g => {
      if(!bySubject[g.subject]) bySubject[g.subject]=[];
      bySubject[g.subject].push(g.score);
    });
    const subAvgs  = Object.entries(bySubject).map(([sub,scores])=>({ sub, avg:Math.round(scores.reduce((a,b)=>a+b,0)/scores.length) }));

    buildModal('modal-view-student', `Student Profile – ${st.name}`, `
      <!-- Header -->
      <div class="flex items-center gap-5 p-4 bg-slate-50 rounded-xl mb-5">
        ${avatarHTML(st.name, 64, `av-${st.color||'blue'}`)}
        <div class="flex-1">
          <div class="text-xl font-black text-slate-800">${st.name}</div>
          <div class="text-slate-500 text-sm mt-0.5">${cls?cls.name:'—'} · Roll #${st.rollNo}</div>
          <div class="flex gap-3 mt-2 flex-wrap">
            ${st.gender?`<span class="badge badge-gray">${st.gender}</span>`:''}
            ${st.bloodGroup?`<span class="badge badge-red">${st.bloodGroup}</span>`:''}
            <span class="badge ${avg>=85?'badge-green':avg>=70?'badge-blue':'badge-yellow'}">Avg ${avg}%</span>
          </div>
        </div>
        <div class="text-right text-sm text-slate-400">
          ${par?`<div class="font-600 text-slate-700">${par.name}</div><div>${par.phone||''}</div>`:'<div>No parent linked</div>'}
        </div>
      </div>
      <!-- Info grid -->
      <div class="grid-3 mb-5 text-center">
        <div class="bg-blue-50 rounded-xl p-4"><div class="text-2xl font-black text-blue-700">${att.pct}%</div><div class="text-xs text-blue-500 mt-1">Attendance</div></div>
        <div class="bg-green-50 rounded-xl p-4"><div class="text-2xl font-black text-green-700">${avg}%</div><div class="text-xs text-green-500 mt-1">Avg Grade</div></div>
        <div class="bg-purple-50 rounded-xl p-4"><div class="text-2xl font-black text-purple-700">${acts.length}</div><div class="text-xs text-purple-500 mt-1">Activities</div></div>
      </div>
      <!-- Tabs -->
      <div class="tab-bar mb-4">
        <button class="tab-btn active" onclick="Admin.switchViewTab(this,'sv-grades')">Grades</button>
        <button class="tab-btn" onclick="Admin.switchViewTab(this,'sv-attendance')">Attendance</button>
        <button class="tab-btn" onclick="Admin.switchViewTab(this,'sv-growth')">Growth</button>
        <button class="tab-btn" onclick="Admin.switchViewTab(this,'sv-info')">Info</button>
      </div>
      <!-- Grades tab -->
      <div id="sv-grades">
        ${subAvgs.length?`<div class="space-y-2">
          ${subAvgs.map(({sub,avg})=>`<div class="flex items-center gap-3"><div class="text-sm font-600 text-slate-700 w-32 shrink-0">${sub}</div><div class="flex-1 progress-bar"><div class="progress-fill" style="width:${avg}%;background:${DB.gradeColor(avg)}"></div></div><span class="text-sm font-700 ml-2" style="color:${DB.gradeColor(avg)}">${avg}%</span></div>`).join('')}
        </div>`:'<p class="text-slate-400 text-sm">No grades recorded.</p>'}
      </div>
      <!-- Attendance tab -->
      <div id="sv-attendance" class="hidden">
        <div class="flex gap-4 mb-4">
          ${[['Present','badge-green',att.present],['Absent','badge-red',att.absent],['Late','badge-yellow',att.late]].map(([l,b,v])=>`<div class="flex-1 bg-slate-50 rounded-xl p-4 text-center"><div class="text-2xl font-black text-slate-800">${v}</div><span class="badge ${b} mt-1">${l}</span></div>`).join('')}
        </div>
        <div class="progress-bar mb-1"><div class="progress-fill bg-green-500" style="width:${att.pct}%"></div></div>
        <div class="text-xs text-slate-400">${att.pct}% attendance rate · ${att.total} days recorded</div>
      </div>
      <!-- Growth tab -->
      <div id="sv-growth" class="hidden">
        ${latest?`<div class="grid-3 mb-4">
          <div class="bg-slate-50 rounded-xl p-4 text-center"><div class="text-xl font-black text-slate-800">${latest.height} cm</div><div class="text-xs text-slate-400">Height</div></div>
          <div class="bg-slate-50 rounded-xl p-4 text-center"><div class="text-xl font-black text-slate-800">${latest.weight} kg</div><div class="text-xs text-slate-400">Weight</div></div>
          <div class="bg-slate-50 rounded-xl p-4 text-center"><div class="text-xl font-black" style="color:${bmiInfo?bmiInfo.color:'#64748b'}">${bmi||'N/A'}</div><div class="text-xs text-slate-400">BMI${bmiInfo?' · '+bmiInfo.label:''}</div></div>
        </div>
        <div style="height:160px"><canvas id="sv-growth-chart"></canvas></div>`
        :'<p class="text-slate-400 text-sm">No growth records.</p>'}
      </div>
      <!-- Info tab -->
      <div id="sv-info" class="hidden">
        <div class="grid-2 gap-3 text-sm">
          ${[['DOB',DB.fmt(st.dob)],['Blood Group',st.bloodGroup||'—'],['Join Date',DB.fmt(st.joinDate)],['Address',st.address||'—'],['Emergency',st.emergencyContact||'—'],['Parent',par?par.name:'Not assigned']].map(([k,v])=>`<div class="bg-slate-50 rounded-xl p-3"><div class="text-slate-400 text-xs mb-1">${k}</div><div class="font-600 text-slate-800">${v}</div></div>`).join('')}
        </div>
        ${acts.length?`<div class="mt-4"><div class="text-sm font-700 text-slate-700 mb-2">Activities</div><div class="flex flex-wrap gap-2">${acts.map(a=>`<span class="badge badge-purple">${a.name}</span>`).join('')}</div></div>`:''}
      </div>`,
      `<button class="btn btn-ghost" onclick="closeModal('modal-view-student')">Close</button>
       <button class="btn btn-outline" onclick="closeModal('modal-view-student');Admin.openEditStudentModal('${id}')"><i class="fas fa-edit mr-1"></i>Edit</button>`,
      'max-w-2xl');
    openModal('modal-view-student');
    // Growth chart after render
    if (growth.length) {
      setTimeout(()=>{
        makeLineChart('sv-growth-chart',
          growth.map(g=>DB.fmtShort(g.date)),
          [
            { label:'Height (cm)', data:growth.map(g=>g.height), borderColor:'#6366f1', backgroundColor:'#6366f122', fill:true, tension:.4, pointRadius:4 },
            { label:'Weight (kg)', data:growth.map(g=>g.weight), borderColor:'#10b981', backgroundColor:'#10b98122', fill:true, tension:.4, pointRadius:4 },
          ]
        );
      },120);
    }
  },

  switchViewTab(btn, tabId) {
    btn.closest('.tab-bar').querySelectorAll('.tab-btn').forEach(b=>b.classList.remove('active'));
    btn.classList.add('active');
    ['sv-grades','sv-attendance','sv-growth','sv-info'].forEach(id=>{
      const el=document.getElementById(id);
      if(el) el.classList.toggle('hidden', id!==tabId);
    });
    if(tabId==='sv-growth'){
      const id=this.selectedStudentId;
      const growth=DB.getStudentGrowth(id);
      if(growth.length){
        setTimeout(()=>{
          makeLineChart('sv-growth-chart',
            growth.map(g=>DB.fmtShort(g.date)),
            [
              {label:'Height (cm)',data:growth.map(g=>g.height),borderColor:'#6366f1',backgroundColor:'#6366f122',fill:true,tension:.4,pointRadius:4},
              {label:'Weight (kg)',data:growth.map(g=>g.weight),borderColor:'#10b981',backgroundColor:'#10b98122',fill:true,tension:.4,pointRadius:4},
            ]
          );
        },60);
      }
    }
  },

  // ════════════════════════════════════════════════
  //  PARENTS
  // ════════════════════════════════════════════════
  renderParents() {
    const parents  = DB.getParents();
    const students = DB.getStudents();
    const el = document.getElementById('admin-content');
    el.innerHTML = `
      <div class="section-header">
        <div><div class="section-title">Parents / Guardians</div><div class="section-sub">${parents.length} registered</div></div>
        <button class="btn btn-primary" onclick="Admin.openAddParentModal()"><i class="fas fa-plus"></i> Add Parent</button>
      </div>
      <div class="card"><div class="table-wrap"><table>
        <thead><tr><th>Parent</th><th>Username</th><th>Email</th><th>Phone</th><th>Children</th><th>Actions</th></tr></thead>
        <tbody>${parents.map(p=>{
          const kids=students.filter(s=>s.parentId===p.id);
          return `<tr>
            <td><div class="flex items-center gap-3">${avatarHTML(p.name,34,'av-purple')}<div class="font-600 text-slate-800 text-sm">${p.name}</div></div></td>
            <td><code class="bg-slate-100 px-2 py-0.5 rounded text-xs">${p.username}</code></td>
            <td><span class="text-sm text-slate-600">${p.email||'—'}</span></td>
            <td><span class="text-sm text-slate-600">${p.phone||'—'}</span></td>
            <td><div class="flex flex-wrap gap-1">${kids.map(k=>`<span class="badge badge-blue">${k.name}</span>`).join('')||'<span class="text-slate-400 text-xs">None</span>'}</div></td>
            <td><div class="flex gap-2">
              <button class="btn btn-ghost btn-sm btn-icon" onclick="Admin.openEditParentModal('${p.id}')"><i class="fas fa-edit text-blue-500"></i></button>
              <button class="btn btn-ghost btn-sm btn-icon" onclick="Admin.deleteParent('${p.id}')"><i class="fas fa-trash text-red-400"></i></button>
            </div></td>
          </tr>`;
        }).join('')}</tbody>
      </table></div></div>`;
  },

  openAddParentModal() {
    buildModal('modal-add-parent','Add Parent Account', `
      <div class="grid-2">
        <div class="form-group"><label class="form-label">Full Name *</label><input id="ap-name" class="form-input" placeholder="e.g. Robert & Mary Johnson"/></div>
        <div class="form-group"><label class="form-label">Username *</label><input id="ap-user" class="form-input" placeholder="e.g. parent5"/></div>
      </div>
      <div class="grid-2">
        <div class="form-group"><label class="form-label">Password *</label><input id="ap-pass" type="password" class="form-input" placeholder="Min 6 chars"/></div>
        <div class="form-group"><label class="form-label">Email</label><input id="ap-email" type="email" class="form-input" placeholder="email@example.com"/></div>
      </div>
      <div class="form-group"><label class="form-label">Phone</label><input id="ap-phone" class="form-input" placeholder="555-0000"/></div>
      <div class="p-3 bg-blue-50 rounded-xl text-xs text-blue-700"><i class="fas fa-info-circle mr-1"></i>Share the username &amp; password with the parent to log in via the Parent Portal.</div>`,
      `<button class="btn btn-ghost" onclick="closeModal('modal-add-parent')">Cancel</button>
       <button class="btn btn-primary" onclick="Admin.saveNewParent()">Save Parent</button>`);
    openModal('modal-add-parent');
  },

  saveNewParent() {
    const name=document.getElementById('ap-name')?.value.trim();
    const user=document.getElementById('ap-user')?.value.trim();
    const pass=document.getElementById('ap-pass')?.value.trim();
    if(!name||!user||!pass){showToast('Name, username and password are required.','error');return;}
    if(pass.length<6){showToast('Password must be at least 6 characters.','error');return;}
    const parents=DB.getParents();
    if(parents.some(p=>p.username===user)){showToast('Username already taken.','error');return;}
    parents.push({ id:DB.uid(), name, username:user, password:pass,
      email:document.getElementById('ap-email')?.value.trim()||'',
      phone:document.getElementById('ap-phone')?.value.trim()||'', role:'parent' });
    DB.saveParents(parents);
    closeModal('modal-add-parent');
    showToast('Parent account created!');
    this.renderParents();
  },

  openEditParentModal(id) {
    const p=DB.getParents().find(x=>x.id===id);
    if(!p)return;
    buildModal('modal-edit-parent',`Edit Parent – ${p.name}`, `
      <div class="grid-2">
        <div class="form-group"><label class="form-label">Full Name *</label><input id="ep-name" class="form-input" value="${p.name}"/></div>
        <div class="form-group"><label class="form-label">Username *</label><input id="ep-user" class="form-input" value="${p.username}"/></div>
      </div>
      <div class="grid-2">
        <div class="form-group"><label class="form-label">New Password</label><input id="ep-pass" type="password" class="form-input" placeholder="Leave blank to keep current"/></div>
        <div class="form-group"><label class="form-label">Email</label><input id="ep-email" type="email" class="form-input" value="${p.email||''}"/></div>
      </div>
      <div class="form-group"><label class="form-label">Phone</label><input id="ep-phone" class="form-input" value="${p.phone||''}"/></div>`,
      `<button class="btn btn-ghost" onclick="closeModal('modal-edit-parent')">Cancel</button>
       <button class="btn btn-primary" onclick="Admin.saveEditParent('${id}')">Update</button>`);
    openModal('modal-edit-parent');
  },

  saveEditParent(id) {
    const name=document.getElementById('ep-name')?.value.trim();
    const user=document.getElementById('ep-user')?.value.trim();
    const pass=document.getElementById('ep-pass')?.value.trim();
    if(!name||!user){showToast('Name and username required.','error');return;}
    const parents=DB.getParents();
    const idx=parents.findIndex(p=>p.id===id);
    if(idx<0)return;
    parents[idx]={...parents[idx],name,username:user,
      email:document.getElementById('ep-email')?.value.trim()||'',
      phone:document.getElementById('ep-phone')?.value.trim()||'',
      ...(pass.length>=6?{password:pass}:{}),
    };
    DB.saveParents(parents);
    closeModal('modal-edit-parent');
    showToast('Parent updated!');
    this.renderParents();
  },

  deleteParent(id) {
    const p=DB.getParents().find(x=>x.id===id);
    if(!p||!confirm(`Delete parent account "${p.name}"?`))return;
    DB.saveParents(DB.getParents().filter(x=>x.id!==id));
    // Unlink students
    const students=DB.getStudents().map(s=>s.parentId===id?{...s,parentId:''}:s);
    DB.saveStudents(students);
    showToast('Parent deleted.','info');
    this.renderParents();
  },

  // ════════════════════════════════════════════════
  //  CLASSES
  // ════════════════════════════════════════════════
  renderClasses() {
    const classes  = DB.getClasses();
    const students = DB.getStudents();
    const el = document.getElementById('admin-content');
    el.innerHTML = `
      <div class="section-header">
        <div><div class="section-title">Classes</div><div class="section-sub">${classes.length} classes</div></div>
        <button class="btn btn-primary" onclick="Admin.openAddClassModal()"><i class="fas fa-plus"></i> Add Class</button>
      </div>
      <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:16px">
        ${classes.map(cls=>{
          const sts=students.filter(s=>s.classId===cls.id);
          const grades=DB.getGrades().filter(g=>sts.some(s=>s.id===g.studentId));
          const avg=DB.gradeAvg(grades);
          return `<div class="card p-5">
            <div class="flex items-start justify-between mb-3">
              <div><div class="font-black text-slate-800">${cls.name}</div><div class="text-slate-400 text-sm mt-0.5">Section ${cls.section||'—'}</div></div>
              <div class="flex gap-2">
                <button class="btn btn-ghost btn-sm btn-icon" onclick="Admin.openEditClassModal('${cls.id}')"><i class="fas fa-edit text-blue-500"></i></button>
                <button class="btn btn-ghost btn-sm btn-icon" onclick="Admin.deleteClass('${cls.id}')"><i class="fas fa-trash text-red-400"></i></button>
              </div>
            </div>
            <div class="text-sm text-slate-500 mb-4"><i class="fas fa-chalkboard-teacher mr-1 text-slate-400"></i>${cls.teacher||'—'}</div>
            <div class="flex gap-4 text-center">
              <div class="flex-1 bg-slate-50 rounded-xl p-3"><div class="text-xl font-black text-slate-800">${sts.length}</div><div class="text-xs text-slate-400">Students</div></div>
              <div class="flex-1 bg-slate-50 rounded-xl p-3"><div class="text-xl font-black text-slate-800">${avg||0}%</div><div class="text-xs text-slate-400">Avg Score</div></div>
            </div>
          </div>`;
        }).join('')}
      </div>`;
  },

  openAddClassModal() {
    buildModal('modal-add-class','Add Class', `
      <div class="form-group"><label class="form-label">Class Name *</label><input id="ac-name" class="form-input" placeholder="e.g. Grade 4 – Oak"/></div>
      <div class="grid-2">
        <div class="form-group"><label class="form-label">Section</label><input id="ac-section" class="form-input" placeholder="A"/></div>
        <div class="form-group"><label class="form-label">Class Teacher</label><input id="ac-teacher" class="form-input" placeholder="Ms. Wilson"/></div>
      </div>`,
      `<button class="btn btn-ghost" onclick="closeModal('modal-add-class')">Cancel</button>
       <button class="btn btn-primary" onclick="Admin.saveNewClass()">Add Class</button>`);
    openModal('modal-add-class');
  },

  saveNewClass() {
    const name=document.getElementById('ac-name')?.value.trim();
    if(!name){showToast('Class name required.','error');return;}
    const classes=DB.getClasses();
    classes.push({id:DB.uid(),name,section:document.getElementById('ac-section')?.value.trim()||'',teacher:document.getElementById('ac-teacher')?.value.trim()||''});
    DB.saveClasses(classes);
    closeModal('modal-add-class');
    showToast('Class added!');
    this.renderClasses();
  },

  openEditClassModal(id) {
    const cls=DB.getClasses().find(c=>c.id===id);
    if(!cls)return;
    buildModal('modal-edit-class','Edit Class', `
      <div class="form-group"><label class="form-label">Class Name *</label><input id="ec-name" class="form-input" value="${cls.name}"/></div>
      <div class="grid-2">
        <div class="form-group"><label class="form-label">Section</label><input id="ec-section" class="form-input" value="${cls.section||''}"/></div>
        <div class="form-group"><label class="form-label">Class Teacher</label><input id="ec-teacher" class="form-input" value="${cls.teacher||''}"/></div>
      </div>`,
      `<button class="btn btn-ghost" onclick="closeModal('modal-edit-class')">Cancel</button>
       <button class="btn btn-primary" onclick="Admin.saveEditClass('${id}')">Update</button>`);
    openModal('modal-edit-class');
  },

  saveEditClass(id) {
    const name=document.getElementById('ec-name')?.value.trim();
    if(!name){showToast('Class name required.','error');return;}
    const classes=DB.getClasses();
    const idx=classes.findIndex(c=>c.id===id);
    if(idx<0)return;
    classes[idx]={...classes[idx],name,section:document.getElementById('ec-section')?.value.trim()||'',teacher:document.getElementById('ec-teacher')?.value.trim()||''};
    DB.saveClasses(classes);
    closeModal('modal-edit-class');
    showToast('Class updated!');
    this.renderClasses();
  },

  deleteClass(id) {
    const cls=DB.getClasses().find(c=>c.id===id);
    if(!cls||!confirm(`Delete class "${cls.name}"?`))return;
    DB.saveClasses(DB.getClasses().filter(c=>c.id!==id));
    showToast('Class deleted.','info');
    this.renderClasses();
  },

  // ════════════════════════════════════════════════
  //  GRADES
  // ════════════════════════════════════════════════
  renderGrades() {
    const students = DB.getStudents();
    const classes  = DB.getClasses();
    const grades   = DB.getGrades();
    const terms    = [...new Set(grades.map(g=>g.term))].sort();
    const subjects = [...new Set(grades.map(g=>g.subject))].sort();
    const el = document.getElementById('admin-content');
    el.innerHTML = `
      <div class="section-header">
        <div><div class="section-title">Grades & Report Cards</div><div class="section-sub">${grades.length} grade entries</div></div>
        <button class="btn btn-primary" onclick="Admin.openAddGradeModal()"><i class="fas fa-plus"></i> Add Grade</button>
      </div>
      <!-- Filters -->
      <div class="card p-4 mb-5 flex flex-wrap gap-3 items-center no-print">
        <select id="gr-student" class="form-select" style="width:200px" onchange="Admin.filterGrades()">
          <option value="">All Students</option>
          ${students.map(s=>`<option value="${s.id}">${s.name}</option>`).join('')}
        </select>
        <select id="gr-class" class="form-select" style="width:180px" onchange="Admin.filterGrades()">
          <option value="">All Classes</option>${classes.map(c=>`<option value="${c.id}">${c.name}</option>`).join('')}
        </select>
        <select id="gr-term" class="form-select" style="width:140px" onchange="Admin.filterGrades()">
          <option value="">All Terms</option>${terms.map(t=>`<option>${t}</option>`).join('')}
        </select>
        <select id="gr-subject" class="form-select" style="width:160px" onchange="Admin.filterGrades()">
          <option value="">All Subjects</option>${subjects.map(s=>`<option>${s}</option>`).join('')}
        </select>
      </div>
      <div class="card"><div class="table-wrap">
        <table><thead><tr><th>Student</th><th>Class</th><th>Subject</th><th>Term</th><th>Score</th><th>Grade</th><th>Comment</th><th>Actions</th></tr></thead>
        <tbody id="grades-tbody"></tbody></table>
      </div></div>`;
    this._renderGradeRows(grades);
  },

  _renderGradeRows(grades) {
    const students=DB.getStudents();
    const classes=DB.getClasses();
    const tbody=document.getElementById('grades-tbody');
    if(!tbody)return;
    if(!grades.length){tbody.innerHTML=`<tr><td colspan="8" class="text-center text-slate-400 py-10">No grades found.</td></tr>`;return;}
    tbody.innerHTML=grades.slice(0,100).map(g=>{
      const st=students.find(s=>s.id===g.studentId);
      const cls=st?classes.find(c=>c.id===st.classId):null;
      const letter=DB.scoreToLetter(g.score);
      return `<tr>
        <td><div class="flex items-center gap-2">${st?avatarHTML(st.name,28,`av-${st.color||'blue'}`):''}
          <span class="text-sm font-600 text-slate-800">${st?st.name:'Unknown'}</span></div></td>
        <td>${cls?`<span class="badge badge-blue">${cls.name}</span>`:'—'}</td>
        <td><span class="font-500 text-slate-700">${g.subject}</span></td>
        <td><span class="badge badge-gray">${g.term}</span></td>
        <td><div class="flex items-center gap-2"><div class="progress-bar flex-1" style="min-width:60px"><div class="progress-fill" style="width:${g.score}%;background:${DB.gradeColor(g.score)}"></div></div><span class="font-700 text-sm">${g.score}%</span></div></td>
        <td><span class="badge grade-${letter}">${letter}</span></td>
        <td><span class="text-xs text-slate-500 italic">${g.comment||'—'}</span></td>
        <td><div class="flex gap-2">
          <button class="btn btn-ghost btn-sm btn-icon" onclick="Admin.openEditGradeModal('${g.id}')"><i class="fas fa-edit text-blue-500"></i></button>
          <button class="btn btn-ghost btn-sm btn-icon" onclick="Admin.deleteGrade('${g.id}')"><i class="fas fa-trash text-red-400"></i></button>
        </div></td>
      </tr>`;
    }).join('');
  },

  filterGrades() {
    const sid=document.getElementById('gr-student')?.value||'';
    const cid=document.getElementById('gr-class')?.value||'';
    const term=document.getElementById('gr-term')?.value||'';
    const subj=document.getElementById('gr-subject')?.value||'';
    let grades=DB.getGrades();
    const students=DB.getStudents();
    if(sid) grades=grades.filter(g=>g.studentId===sid);
    if(cid) { const sids=students.filter(s=>s.classId===cid).map(s=>s.id); grades=grades.filter(g=>sids.includes(g.studentId)); }
    if(term) grades=grades.filter(g=>g.term===term);
    if(subj) grades=grades.filter(g=>g.subject===subj);
    this._renderGradeRows(grades);
  },

  openAddGradeModal() {
    const students=DB.getStudents();
    const existing=[...new Set(DB.getGrades().map(g=>g.subject))];
    const commonSubjects=['Mathematics','English','Science','Social Studies','Art','Physical Ed','Computer Science','Music'];
    const allSubjects=[...new Set([...existing,...commonSubjects])].sort();
    buildModal('modal-add-grade','Add Grade Entry', `
      <div class="grid-2">
        <div class="form-group"><label class="form-label">Student *</label>
          <select id="ag-student" class="form-select"><option value="">Select Student</option>
            ${students.map(s=>`<option value="${s.id}">${s.name}</option>`).join('')}
          </select></div>
        <div class="form-group"><label class="form-label">Subject *</label>
          <input id="ag-subject" class="form-input" list="ag-subject-list" placeholder="e.g. Mathematics"/>
          <datalist id="ag-subject-list">${allSubjects.map(s=>`<option>${s}</option>`).join('')}</datalist>
        </div>
      </div>
      <div class="grid-3">
        <div class="form-group"><label class="form-label">Score (0–100) *</label><input id="ag-score" type="number" min="0" max="100" class="form-input" placeholder="85"/></div>
        <div class="form-group"><label class="form-label">Term *</label>
          <select id="ag-term" class="form-select"><option>Term 1</option><option>Term 2</option><option>Term 3</option><option>Final</option></select></div>
        <div class="form-group"><label class="form-label">Date</label><input id="ag-date" type="date" class="form-input" value="${DB.today()}"/></div>
      </div>
      <div class="form-group"><label class="form-label">Teacher Comment</label>
        <input id="ag-comment" class="form-input" placeholder="e.g. Excellent performance!"/></div>`,
      `<button class="btn btn-ghost" onclick="closeModal('modal-add-grade')">Cancel</button>
       <button class="btn btn-primary" onclick="Admin.saveNewGrade()">Save Grade</button>`);
    openModal('modal-add-grade');
  },

  saveNewGrade() {
    const sid=document.getElementById('ag-student')?.value;
    const subj=document.getElementById('ag-subject')?.value.trim();
    const score=parseInt(document.getElementById('ag-score')?.value);
    const term=document.getElementById('ag-term')?.value;
    if(!sid||!subj||isNaN(score)){showToast('Student, subject and score are required.','error');return;}
    if(score<0||score>100){showToast('Score must be 0–100.','error');return;}
    const grades=DB.getGrades();
    grades.push({id:DB.uid(),studentId:sid,subject:subj,score,term,
      comment:document.getElementById('ag-comment')?.value.trim()||'',
      date:document.getElementById('ag-date')?.value||DB.today(),
      createdAt:new Date().toISOString()});
    DB.saveGrades(grades);
    closeModal('modal-add-grade');
    showToast('Grade added!');
    this.renderGrades();
  },

  openEditGradeModal(id) {
    const g=DB.getGrades().find(x=>x.id===id);
    if(!g)return;
    buildModal('modal-edit-grade','Edit Grade', `
      <div class="grid-2">
        <div class="form-group"><label class="form-label">Score (0–100)</label><input id="eg-score" type="number" min="0" max="100" class="form-input" value="${g.score}"/></div>
        <div class="form-group"><label class="form-label">Term</label>
          <select id="eg-term" class="form-select">${['Term 1','Term 2','Term 3','Final'].map(t=>`<option${t===g.term?' selected':''}>${t}</option>`).join('')}</select></div>
      </div>
      <div class="form-group"><label class="form-label">Comment</label><input id="eg-comment" class="form-input" value="${g.comment||''}"/></div>`,
      `<button class="btn btn-ghost" onclick="closeModal('modal-edit-grade')">Cancel</button>
       <button class="btn btn-primary" onclick="Admin.saveEditGrade('${id}')">Update</button>`);
    openModal('modal-edit-grade');
  },

  saveEditGrade(id) {
    const score=parseInt(document.getElementById('eg-score')?.value);
    if(isNaN(score)||score<0||score>100){showToast('Valid score 0–100 required.','error');return;}
    const grades=DB.getGrades();
    const idx=grades.findIndex(g=>g.id===id);
    if(idx<0)return;
    grades[idx]={...grades[idx],score,term:document.getElementById('eg-term')?.value,comment:document.getElementById('eg-comment')?.value.trim()||''};
    DB.saveGrades(grades);
    closeModal('modal-edit-grade');
    showToast('Grade updated!');
    this.renderGrades();
  },

  deleteGrade(id) {
    if(!confirm('Delete this grade entry?'))return;
    DB.saveGrades(DB.getGrades().filter(g=>g.id!==id));
    showToast('Grade deleted.','info');
    this.renderGrades();
  },

  // ════════════════════════════════════════════════
  //  ATTENDANCE
  // ════════════════════════════════════════════════
  renderAttendance() {
    const students=DB.getStudents();
    const classes=DB.getClasses();
    const el=document.getElementById('admin-content');
    el.innerHTML=`
      <div class="section-header">
        <div><div class="section-title">Attendance Management</div><div class="section-sub">Mark and review daily attendance</div></div>
      </div>
      <!-- Controls -->
      <div class="card p-4 mb-5 flex flex-wrap gap-3 items-center no-print">
        <div class="flex items-center gap-2">
          <label class="form-label mb-0">Date:</label>
          <input id="att-date" type="date" class="form-input" style="width:160px" value="${DB.today()}" onchange="Admin.loadAttendanceDate()"/>
        </div>
        <select id="att-class" class="form-select" style="width:200px" onchange="Admin.loadAttendanceDate()">
          <option value="">All Classes</option>${classes.map(c=>`<option value="${c.id}">${c.name}</option>`).join('')}
        </select>
        <button class="btn btn-success" onclick="Admin.markAllPresent()"><i class="fas fa-check-double mr-1"></i>Mark All Present</button>
        <button class="btn btn-primary" onclick="Admin.saveAttendanceBatch()"><i class="fas fa-save mr-1"></i>Save</button>
      </div>
      <div class="card p-5" id="att-table-wrap">
        <div class="text-slate-400 text-sm text-center py-8">Select a date to manage attendance.</div>
      </div>
      <!-- Summary -->
      <div class="card p-5 mt-5">
        <h3 class="font-bold text-slate-800 mb-4">Attendance Summary (Last 30 Days)</h3>
        <div class="table-wrap">
          <table><thead><tr><th>Student</th><th>Class</th><th>Present</th><th>Absent</th><th>Late</th><th>Rate</th></tr></thead>
          <tbody>${students.map(st=>{
            const att=DB.attSummary(DB.getStudentAttendance(st.id));
            const cls=classes.find(c=>c.id===st.classId);
            return `<tr>
              <td><div class="flex items-center gap-2">${avatarHTML(st.name,28,`av-${st.color||'blue'}`)}<span class="text-sm font-600 text-slate-800">${st.name}</span></div></td>
              <td>${cls?`<span class="badge badge-blue">${cls.name}</span>`:'—'}</td>
              <td><span class="text-green-600 font-700">${att.present}</span></td>
              <td><span class="text-red-500 font-700">${att.absent}</span></td>
              <td><span class="text-yellow-600 font-700">${att.late}</span></td>
              <td>
                <div class="flex items-center gap-2">
                  <div class="progress-bar" style="width:80px"><div class="progress-fill" style="width:${att.pct}%;background:${att.pct>=85?'#16a34a':att.pct>=70?'#d97706':'#dc2626'}"></div></div>
                  <span class="text-sm font-700 ${att.pct>=85?'text-green-600':att.pct>=70?'text-yellow-600':'text-red-600'}">${att.pct}%</span>
                </div>
              </td>
            </tr>`;
          }).join('')}</tbody>
        </table></div>
      </div>`;
    this.loadAttendanceDate();
  },

  loadAttendanceDate() {
    const date=document.getElementById('att-date')?.value||DB.today();
    const clsFilter=document.getElementById('att-class')?.value||'';
    let students=DB.getStudents();
    if(clsFilter) students=students.filter(s=>s.classId===clsFilter);
    const attendance=DB.getAttendance();
    const classes=DB.getClasses();
    const wrap=document.getElementById('att-table-wrap');
    if(!wrap)return;
    if(!students.length){wrap.innerHTML='<p class="text-slate-400 text-sm text-center py-8">No students found.</p>';return;}
    wrap.innerHTML=`<div class="flex items-center justify-between mb-4"><h3 class="font-bold text-slate-800">Attendance – ${DB.fmt(date)}</h3><span class="text-sm text-slate-400">${students.length} students</span></div>
      <div class="table-wrap"><table>
        <thead><tr><th>Student</th><th>Class</th><th>Status</th><th>Note</th></tr></thead>
        <tbody>${students.map(st=>{
          const rec=attendance.find(a=>a.studentId===st.id&&a.date===date);
          const cls=classes.find(c=>c.id===st.classId);
          return `<tr>
            <td><div class="flex items-center gap-3">${avatarHTML(st.name,30,`av-${st.color||'blue'}`)}<span class="text-sm font-600 text-slate-800">${st.name}</span></div></td>
            <td>${cls?cls.name:'—'}</td>
            <td><div class="flex gap-2">
              ${['present','absent','late','holiday'].map(s=>`
                <label class="flex items-center gap-1.5 cursor-pointer">
                  <input type="radio" name="att_${st.id}" value="${s}" ${rec?.status===s?'checked':''} class="cursor-pointer"/>
                  <span class="text-xs font-600 capitalize ${s==='present'?'text-green-600':s==='absent'?'text-red-500':s==='late'?'text-yellow-600':'text-slate-400'}">${s}</span>
                </label>`).join('')}
            </div></td>
            <td><input type="text" id="att-note-${st.id}" class="form-input" style="font-size:12px;padding:5px 10px" placeholder="Note…" value="${rec?.note||''}"/></td>
          </tr>`;
        }).join('')}
      </tbody></table></div>`;
  },

  markAllPresent() {
    document.querySelectorAll('[name^="att_"]').forEach(r=>{ if(r.value==='present') r.checked=true; });
  },

  saveAttendanceBatch() {
    const date=document.getElementById('att-date')?.value||DB.today();
    const clsFilter=document.getElementById('att-class')?.value||'';
    let students=DB.getStudents();
    if(clsFilter) students=students.filter(s=>s.classId===clsFilter);
    let attendance=DB.getAttendance().filter(a=>!(a.date===date&&students.some(s=>s.id===a.studentId)));
    students.forEach(st=>{
      const radios=document.querySelectorAll(`[name="att_${st.id}"]`);
      let status='';
      radios.forEach(r=>{ if(r.checked) status=r.value; });
      if(status){
        const note=document.getElementById(`att-note-${st.id}`)?.value||'';
        attendance.push({id:DB.uid(),studentId:st.id,date,status,note});
      }
    });
    DB.saveAttendance(attendance);
    showToast('Attendance saved!');
  },

  // ════════════════════════════════════════════════
  //  GROWTH
  // ════════════════════════════════════════════════
  renderGrowth() {
    const students=DB.getStudents();
    const el=document.getElementById('admin-content');
    el.innerHTML=`
      <div class="section-header">
        <div><div class="section-title">Growth Tracker</div><div class="section-sub">Height &amp; weight records for all students</div></div>
        <button class="btn btn-primary" onclick="Admin.openAddGrowthModal()"><i class="fas fa-plus"></i> Log Entry</button>
      </div>
      <!-- Student selector -->
      <div class="card p-4 mb-5 flex flex-wrap gap-3 items-center no-print">
        <select id="gr-stu-sel" class="form-select" style="width:220px" onchange="Admin.loadGrowthStudent()">
          <option value="">Select Student</option>${students.map(s=>`<option value="${s.id}">${s.name}</option>`).join('')}
        </select>
      </div>
      <div id="growth-detail">
        <div class="card p-10 text-center text-slate-400">Select a student to view growth data.</div>
      </div>`;
  },

  loadGrowthStudent() {
    const sid=document.getElementById('gr-stu-sel')?.value;
    const detail=document.getElementById('growth-detail');
    if(!sid){detail.innerHTML='<div class="card p-10 text-center text-slate-400">Select a student to view growth data.</div>';return;}
    const st=DB.getStudent(sid);
    const growth=DB.getStudentGrowth(sid);
    const latest=growth[growth.length-1];
    const prev=growth[growth.length-2];
    const bmiVal=latest?DB.bmi(latest.height,latest.weight):null;
    const bmiInfo=bmiVal?DB.bmiLabel(bmiVal):null;
    const hDiff=latest&&prev?(latest.height-prev.height).toFixed(1):null;
    const wDiff=latest&&prev?(latest.weight-prev.weight).toFixed(1):null;
    detail.innerHTML=`
      <div class="grid-4 mb-5">
        <div class="stat-card text-center"><div class="text-2xl font-black text-slate-800">${latest?latest.height+' cm':'—'}</div><div class="text-slate-400 text-sm mt-1">Height ${hDiff?`<span class="text-green-500">+${hDiff}</span>`:''}</div></div>
        <div class="stat-card text-center"><div class="text-2xl font-black text-slate-800">${latest?latest.weight+' kg':'—'}</div><div class="text-slate-400 text-sm mt-1">Weight ${wDiff?`<span class="text-blue-500">+${wDiff}</span>`:''}</div></div>
        <div class="stat-card text-center"><div class="text-2xl font-black" style="color:${bmiInfo?bmiInfo.color:'#64748b'}">${bmiVal||'—'}</div><div class="text-slate-400 text-sm mt-1">BMI${bmiInfo?' · '+bmiInfo.label:''}</div></div>
        <div class="stat-card text-center"><div class="text-2xl font-black text-slate-800">${growth.length}</div><div class="text-slate-400 text-sm mt-1">Records</div></div>
      </div>
      <div class="grid" style="grid-template-columns:1fr 1fr;gap:16px;margin-bottom:20px">
        <div class="card p-5"><h3 class="font-bold text-slate-800 mb-3">Height (cm)</h3><div style="height:180px"><canvas id="chart-growth-h"></canvas></div></div>
        <div class="card p-5"><h3 class="font-bold text-slate-800 mb-3">Weight (kg)</h3><div style="height:180px"><canvas id="chart-growth-w"></canvas></div></div>
      </div>
      <div class="card p-5">
        <div class="flex items-center justify-between mb-4">
          <h3 class="font-bold text-slate-800">Growth Records – ${st.name}</h3>
          <button class="btn btn-sm btn-primary" onclick="Admin.openAddGrowthModal('${sid}')"><i class="fas fa-plus mr-1"></i>Add</button>
        </div>
        <div class="table-wrap"><table>
          <thead><tr><th>Date</th><th>Height</th><th>Weight</th><th>BMI</th><th>Note</th><th></th></tr></thead>
          <tbody>${growth.slice().reverse().map(g=>{
            const b=DB.bmi(g.height,g.weight);
            const bi=b?DB.bmiLabel(b):null;
            return `<tr>
              <td>${DB.fmt(g.date)}</td>
              <td><span class="font-700">${g.height} cm</span></td>
              <td><span class="font-700">${g.weight} kg</span></td>
              <td>${b?`<span style="color:${bi.color};font-weight:700">${b} <span style="font-size:11px">(${bi.label})</span></span>`:'—'}</td>
              <td><span class="text-slate-500 text-sm">${g.note||'—'}</span></td>
              <td><button class="btn btn-ghost btn-sm btn-icon" onclick="Admin.deleteGrowth('${g.id}','${sid}')"><i class="fas fa-trash text-red-400"></i></button></td>
            </tr>`;
          }).join('')}
          ${!growth.length?`<tr><td colspan="6" class="text-center text-slate-400 py-8">No records yet.</td></tr>`:''}</tbody>
        </table></div>
      </div>`;
    if(growth.length){
      setTimeout(()=>{
        makeLineChart('chart-growth-h',growth.map(g=>DB.fmtShort(g.date)),[{label:'Height (cm)',data:growth.map(g=>g.height),borderColor:'#6366f1',backgroundColor:'#6366f122',fill:true,tension:.4,pointRadius:4}]);
        makeLineChart('chart-growth-w',growth.map(g=>DB.fmtShort(g.date)),[{label:'Weight (kg)',data:growth.map(g=>g.weight),borderColor:'#10b981',backgroundColor:'#10b98122',fill:true,tension:.4,pointRadius:4}]);
      },100);
    }
  },

  openAddGrowthModal(preStudentId='') {
    const students=DB.getStudents();
    buildModal('modal-add-growth','Log Growth Entry',`
      <div class="form-group"><label class="form-label">Student *</label>
        <select id="gw-student" class="form-select"><option value="">Select Student</option>
          ${students.map(s=>`<option value="${s.id}"${s.id===preStudentId?' selected':''}>${s.name}</option>`).join('')}
        </select></div>
      <div class="form-group"><label class="form-label">Date *</label><input id="gw-date" type="date" class="form-input" value="${DB.today()}"/></div>
      <div class="grid-2">
        <div class="form-group"><label class="form-label">Height (cm) *</label><input id="gw-height" type="number" step="0.1" class="form-input" placeholder="120.5"/></div>
        <div class="form-group"><label class="form-label">Weight (kg) *</label><input id="gw-weight" type="number" step="0.1" class="form-input" placeholder="25.5"/></div>
      </div>
      <div class="form-group"><label class="form-label">Note</label><input id="gw-note" class="form-input" placeholder="e.g. Annual check-up"/></div>`,
      `<button class="btn btn-ghost" onclick="closeModal('modal-add-growth')">Cancel</button>
       <button class="btn btn-success" onclick="Admin.saveNewGrowth()">Save Entry</button>`);
    openModal('modal-add-growth');
  },

  saveNewGrowth() {
    const sid=document.getElementById('gw-student')?.value;
    const h=parseFloat(document.getElementById('gw-height')?.value);
    const w=parseFloat(document.getElementById('gw-weight')?.value);
    const date=document.getElementById('gw-date')?.value;
    if(!sid||!h||!w||!date){showToast('Student, date, height and weight required.','error');return;}
    const growth=DB.getGrowth();
    growth.push({id:DB.uid(),studentId:sid,date,height:h,weight:w,note:document.getElementById('gw-note')?.value.trim()||'',createdAt:new Date().toISOString()});
    DB.saveGrowth(growth);
    closeModal('modal-add-growth');
    showToast('Growth entry saved!');
    const sel=document.getElementById('gr-stu-sel');
    if(sel&&sel.value===sid) this.loadGrowthStudent();
    else this.renderGrowth();
  },

  deleteGrowth(gid, sid) {
    if(!confirm('Delete this growth record?'))return;
    DB.saveGrowth(DB.getGrowth().filter(g=>g.id!==gid));
    showToast('Growth record deleted.','info');
    this.loadGrowthStudent();
  },

  // ════════════════════════════════════════════════
  //  ACTIVITIES
  // ════════════════════════════════════════════════
  renderActivities() {
    const activities=DB.getActivities();
    const students=DB.getStudents();
    const el=document.getElementById('admin-content');
    el.innerHTML=`
      <div class="section-header">
        <div><div class="section-title">Activities &amp; Clubs</div><div class="section-sub">${activities.length} enrollments</div></div>
        <button class="btn btn-primary" onclick="Admin.openAddActivityModal()"><i class="fas fa-plus"></i> Add Activity</button>
      </div>
      <div class="card p-4 mb-5 flex flex-wrap gap-3 items-center no-print">
        <select id="act-stu-filter" class="form-select" style="width:200px" onchange="Admin.filterActivities()">
          <option value="">All Students</option>${students.map(s=>`<option value="${s.id}">${s.name}</option>`).join('')}
        </select>
      </div>
      <div class="card"><div class="table-wrap"><table id="activities-table">
        <thead><tr><th>Student</th><th>Activity</th><th>Type</th><th>Schedule</th><th>Coach</th><th>Join Date</th><th></th></tr></thead>
        <tbody id="activities-tbody"></tbody>
      </table></div></div>`;
    this._renderActivityRows(activities);
  },

  _renderActivityRows(activities) {
    const students=DB.getStudents();
    const tbody=document.getElementById('activities-tbody');
    if(!tbody)return;
    if(!activities.length){tbody.innerHTML=`<tr><td colspan="7" class="text-center text-slate-400 py-10">No activities found.</td></tr>`;return;}
    const typeColors={Sports:'badge-green',Academic:'badge-blue',Arts:'badge-purple',Music:'badge-yellow',Other:'badge-gray'};
    tbody.innerHTML=activities.map(a=>{
      const st=students.find(s=>s.id===a.studentId);
      return `<tr>
        <td><div class="flex items-center gap-2">${st?avatarHTML(st.name,28,`av-${st.color||'blue'}`):''}<span class="text-sm font-600 text-slate-800">${st?st.name:'Unknown'}</span></div></td>
        <td><span class="font-700 text-slate-800">${a.name}</span></td>
        <td><span class="badge ${typeColors[a.type]||'badge-gray'}">${a.type}</span></td>
        <td><span class="text-sm text-slate-500">${a.schedule||'—'}</span></td>
        <td><span class="text-sm text-slate-500">${a.coach||'—'}</span></td>
        <td><span class="text-sm text-slate-400">${DB.fmt(a.joinDate)}</span></td>
        <td><button class="btn btn-ghost btn-sm btn-icon" onclick="Admin.deleteActivity('${a.id}')"><i class="fas fa-trash text-red-400"></i></button></td>
      </tr>`;
    }).join('');
  },

  filterActivities() {
    const sid=document.getElementById('act-stu-filter')?.value||'';
    let acts=DB.getActivities();
    if(sid) acts=acts.filter(a=>a.studentId===sid);
    this._renderActivityRows(acts);
  },

  openAddActivityModal() {
    const students=DB.getStudents();
    buildModal('modal-add-activity','Enroll in Activity',`
      <div class="form-group"><label class="form-label">Student *</label>
        <select id="aa-student" class="form-select"><option value="">Select Student</option>
          ${students.map(s=>`<option value="${s.id}">${s.name}</option>`).join('')}
        </select></div>
      <div class="grid-2">
        <div class="form-group"><label class="form-label">Activity Name *</label><input id="aa-name" class="form-input" placeholder="e.g. Swimming"/></div>
        <div class="form-group"><label class="form-label">Type</label>
          <select id="aa-type" class="form-select"><option>Sports</option><option>Academic</option><option>Arts</option><option>Music</option><option>Other</option></select></div>
      </div>
      <div class="grid-2">
        <div class="form-group"><label class="form-label">Schedule</label><input id="aa-schedule" class="form-input" placeholder="Mon/Wed 3pm"/></div>
        <div class="form-group"><label class="form-label">Coach/Instructor</label><input id="aa-coach" class="form-input" placeholder="Coach Name"/></div>
      </div>
      <div class="form-group"><label class="form-label">Join Date</label><input id="aa-join" type="date" class="form-input" value="${DB.today()}"/></div>`,
      `<button class="btn btn-ghost" onclick="closeModal('modal-add-activity')">Cancel</button>
       <button class="btn btn-primary" onclick="Admin.saveNewActivity()">Enroll</button>`);
    openModal('modal-add-activity');
  },

  saveNewActivity() {
    const sid=document.getElementById('aa-student')?.value;
    const name=document.getElementById('aa-name')?.value.trim();
    if(!sid||!name){showToast('Student and activity name required.','error');return;}
    const activities=DB.getActivities();
    activities.push({id:DB.uid(),studentId:sid,name,type:document.getElementById('aa-type')?.value||'Other',schedule:document.getElementById('aa-schedule')?.value.trim()||'',coach:document.getElementById('aa-coach')?.value.trim()||'',joinDate:document.getElementById('aa-join')?.value||DB.today()});
    DB.saveActivities(activities);
    closeModal('modal-add-activity');
    showToast('Activity enrolled!');
    this.renderActivities();
  },

  deleteActivity(id) {
    if(!confirm('Remove this activity enrollment?'))return;
    DB.saveActivities(DB.getActivities().filter(a=>a.id!==id));
    showToast('Activity removed.','info');
    this.renderActivities();
  },

  // ════════════════════════════════════════════════
  //  ANNOUNCEMENTS
  // ════════════════════════════════════════════════
  renderAnnouncements() {
    const anns=DB.getAnnouncements().slice().sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt));
    const el=document.getElementById('admin-content');
    const typeColors={Event:'badge-green',Meeting:'badge-blue',Academic:'badge-purple',Health:'badge-red',General:'badge-gray'};
    el.innerHTML=`
      <div class="section-header">
        <div><div class="section-title">Announcements</div><div class="section-sub">Communicate with parents</div></div>
        <button class="btn btn-primary" onclick="Admin.openAddAnnouncementModal()"><i class="fas fa-plus"></i> New Announcement</button>
      </div>
      <div class="space-y-4">
        ${anns.map(a=>`
          <div class="card p-5">
            <div class="flex items-start justify-between">
              <div class="flex-1">
                <div class="flex items-center gap-3 mb-2">
                  <span class="badge ${typeColors[a.type]||'badge-gray'}">${a.type}</span>
                  <span class="text-slate-400 text-xs">${DB.fmt(a.createdAt)}</span>
                  ${a.active?'<span class="badge badge-green">Active</span>':'<span class="badge badge-gray">Inactive</span>'}
                </div>
                <div class="font-black text-slate-800 text-base mb-1">${a.title}</div>
                <div class="text-slate-500 text-sm">${a.body}</div>
              </div>
              <div class="flex gap-2 ml-4 shrink-0">
                <button class="btn btn-ghost btn-sm btn-icon" onclick="Admin.toggleAnnouncement('${a.id}')" title="${a.active?'Deactivate':'Activate'}"><i class="fas fa-${a.active?'eye-slash':'eye'} text-slate-500"></i></button>
                <button class="btn btn-ghost btn-sm btn-icon" onclick="Admin.deleteAnnouncement('${a.id}')"><i class="fas fa-trash text-red-400"></i></button>
              </div>
            </div>
          </div>`).join('')}
        ${!anns.length?'<div class="empty-state"><div class="icon">📢</div><h3>No announcements yet</h3><p>Create one to communicate with parents.</p></div>':''}
      </div>`;
  },

  openAddAnnouncementModal() {
    buildModal('modal-add-ann','New Announcement',`
      <div class="form-group"><label class="form-label">Title *</label><input id="an-title" class="form-input" placeholder="Announcement title"/></div>
      <div class="form-group"><label class="form-label">Type</label>
        <select id="an-type" class="form-select"><option>Event</option><option>Meeting</option><option>Academic</option><option>Health</option><option>General</option></select></div>
      <div class="form-group"><label class="form-label">Message *</label><textarea id="an-body" class="form-textarea" rows="4" placeholder="Write your message…"></textarea></div>`,
      `<button class="btn btn-ghost" onclick="closeModal('modal-add-ann')">Cancel</button>
       <button class="btn btn-primary" onclick="Admin.saveNewAnnouncement()"><i class="fas fa-bullhorn mr-1"></i>Publish</button>`);
    openModal('modal-add-ann');
  },

  saveNewAnnouncement() {
    const title=document.getElementById('an-title')?.value.trim();
    const body=document.getElementById('an-body')?.value.trim();
    if(!title||!body){showToast('Title and message required.','error');return;}
    const anns=DB.getAnnouncements();
    anns.push({id:DB.uid(),title,body,type:document.getElementById('an-type')?.value||'General',active:true,createdAt:new Date().toISOString()});
    DB.saveAnnouncements(anns);
    closeModal('modal-add-ann');
    showToast('Announcement published!');
    this.renderAnnouncements();
  },

  toggleAnnouncement(id) {
    const anns=DB.getAnnouncements();
    const idx=anns.findIndex(a=>a.id===id);
    if(idx>=0){anns[idx].active=!anns[idx].active;DB.saveAnnouncements(anns);showToast('Updated.');this.renderAnnouncements();}
  },

  deleteAnnouncement(id) {
    if(!confirm('Delete this announcement?'))return;
    DB.saveAnnouncements(DB.getAnnouncements().filter(a=>a.id!==id));
    showToast('Deleted.','info');
    this.renderAnnouncements();
  },
};
