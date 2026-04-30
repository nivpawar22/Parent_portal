// ════════════════════════════════════════════════════
//  EduTrack  –  Shared Data Layer  (localStorage)
// ════════════════════════════════════════════════════

const DB = {
  // ── keys ──────────────────────────────────────────
  KEYS: {
    students:      'et_students',
    parents:       'et_parents',
    grades:        'et_grades',
    attendance:    'et_attendance',
    growth:        'et_growth',
    activities:    'et_activities',
    announcements: 'et_announcements',
    classes:       'et_classes',
    session:       'et_session',
  },

  // ── helpers ───────────────────────────────────────
  uid() { return 'id_' + Date.now().toString(36) + Math.random().toString(36).substr(2,5); },
  today() { return new Date().toISOString().split('T')[0]; },
  fmt(d) {
    if (!d) return '—';
    return new Date(d).toLocaleDateString('en-US', { month:'short', day:'numeric', year:'numeric' });
  },
  fmtShort(d) {
    if (!d) return '—';
    return new Date(d).toLocaleDateString('en-US', { month:'short', day:'numeric' });
  },
  get(key)      { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch(e){ return null; } },
  set(key, val) { localStorage.setItem(key, JSON.stringify(val)); },

  // ── getters ───────────────────────────────────────
  getStudents()      { return this.get(this.KEYS.students)      || []; },
  getParents()       { return this.get(this.KEYS.parents)       || []; },
  getGrades()        { return this.get(this.KEYS.grades)        || []; },
  getAttendance()    { return this.get(this.KEYS.attendance)    || []; },
  getGrowth()        { return this.get(this.KEYS.growth)        || []; },
  getActivities()    { return this.get(this.KEYS.activities)    || []; },
  getAnnouncements() { return this.get(this.KEYS.announcements) || []; },
  getClasses()       { return this.get(this.KEYS.classes)       || []; },
  getSession()       { return this.get(this.KEYS.session)       || null; },

  // ── setters ───────────────────────────────────────
  saveStudents(v)      { this.set(this.KEYS.students, v); },
  saveParents(v)       { this.set(this.KEYS.parents, v); },
  saveGrades(v)        { this.set(this.KEYS.grades, v); },
  saveAttendance(v)    { this.set(this.KEYS.attendance, v); },
  saveGrowth(v)        { this.set(this.KEYS.growth, v); },
  saveActivities(v)    { this.set(this.KEYS.activities, v); },
  saveAnnouncements(v) { this.set(this.KEYS.announcements, v); },
  saveClasses(v)       { this.set(this.KEYS.classes, v); },
  saveSession(v)       { this.set(this.KEYS.session, v); },

  // ── student helpers ───────────────────────────────
  getStudent(id)    { return this.getStudents().find(s => s.id === id) || null; },
  getStudentsByClass(cls) { return this.getStudents().filter(s => s.classId === cls); },

  // ── grade helpers ─────────────────────────────────
  getStudentGrades(studentId) { return this.getGrades().filter(g => g.studentId === studentId); },
  gradeAvg(grades) {
    if (!grades.length) return 0;
    return Math.round(grades.reduce((a,g) => a + g.score, 0) / grades.length);
  },
  scoreToLetter(s) {
    if (s >= 90) return 'A';
    if (s >= 80) return 'B';
    if (s >= 70) return 'C';
    if (s >= 60) return 'D';
    return 'F';
  },
  gradeColor(s) {
    if (s >= 90) return '#16a34a';
    if (s >= 80) return '#2563eb';
    if (s >= 70) return '#d97706';
    if (s >= 60) return '#dc2626';
    return '#9d174d';
  },

  // ── attendance helpers ────────────────────────────
  getStudentAttendance(studentId) { return this.getAttendance().filter(a => a.studentId === studentId); },
  attSummary(records) {
    const present = records.filter(r => r.status === 'present').length;
    const absent  = records.filter(r => r.status === 'absent').length;
    const late    = records.filter(r => r.status === 'late').length;
    const total   = present + absent + late;
    const pct     = total ? Math.round(present / total * 100) : 0;
    return { present, absent, late, total, pct };
  },

  // ── growth helpers ────────────────────────────────
  getStudentGrowth(studentId) {
    return this.getGrowth()
      .filter(g => g.studentId === studentId)
      .sort((a,b) => new Date(a.date) - new Date(b.date));
  },
  bmi(h, w) {
    if (!h || !w) return null;
    return (w / Math.pow(h/100, 2)).toFixed(1);
  },
  bmiLabel(b) {
    const v = parseFloat(b);
    if (v < 14)  return { label:'Underweight', color:'#2563eb' };
    if (v < 18)  return { label:'Healthy',     color:'#16a34a' };
    if (v < 22)  return { label:'Overweight',  color:'#d97706' };
    return            { label:'Obese',         color:'#dc2626' };
  },

  // ── parent helpers ────────────────────────────────
  getParentByUsername(u) { return this.getParents().find(p => p.username === u) || null; },
  getParentStudents(parentId) {
    return this.getStudents().filter(s => s.parentId === parentId);
  },

  // ── activities ────────────────────────────────────
  getStudentActivities(studentId) { return this.getActivities().filter(a => a.studentId === studentId); },

  // ── announcements ─────────────────────────────────
  getActiveAnnouncements() {
    return this.getAnnouncements().filter(a => a.active)
      .sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  // ── Seed demo data ────────────────────────────────
  seed() {
    if (this.get('et_seeded')) return;

    // Classes
    const classes = [
      { id:'cls1', name:'Grade 3 – Maple',  teacher:'Ms. Wilson',  section:'A' },
      { id:'cls2', name:'Grade 4 – Oak',    teacher:'Mr. Johnson', section:'B' },
      { id:'cls3', name:'Grade 5 – Pine',   teacher:'Ms. Davis',   section:'A' },
    ];
    this.saveClasses(classes);

    // Parents
    const parents = [
      { id:'p1', name:'Robert & Mary Johnson', username:'parent1', password:'parent123',
        email:'johnson@email.com', phone:'555-0101', role:'parent' },
      { id:'p2', name:'David & Sarah Williams', username:'parent2', password:'parent123',
        email:'williams@email.com', phone:'555-0102', role:'parent' },
      { id:'p3', name:'James & Emma Brown', username:'parent3', password:'parent123',
        email:'brown@email.com', phone:'555-0103', role:'parent' },
      { id:'p4', name:'Michael & Linda Davis', username:'parent4', password:'parent123',
        email:'davis@email.com', phone:'555-0104', role:'parent' },
    ];
    this.saveParents(parents);

    // Students
    const students = [
      { id:'s1', name:'Emma Johnson',   rollNo:'001', classId:'cls1', parentId:'p1',
        dob:'2015-03-12', gender:'Female', bloodGroup:'O+', color:'pink',
        address:'123 Maple St', emergencyContact:'555-0101', joinDate:'2022-06-01', photo:'' },
      { id:'s2', name:'Liam Johnson',   rollNo:'002', classId:'cls2', parentId:'p1',
        dob:'2013-07-22', gender:'Male',   bloodGroup:'A+', color:'blue',
        address:'123 Maple St', emergencyContact:'555-0101', joinDate:'2022-06-01', photo:'' },
      { id:'s3', name:'Sophia Williams',rollNo:'003', classId:'cls1', parentId:'p2',
        dob:'2015-11-05', gender:'Female', bloodGroup:'B+', color:'purple',
        address:'456 Oak Ave', emergencyContact:'555-0102', joinDate:'2022-06-01', photo:'' },
      { id:'s4', name:'Noah Williams',  rollNo:'004', classId:'cls3', parentId:'p2',
        dob:'2012-09-18', gender:'Male',   bloodGroup:'AB+', color:'green',
        address:'456 Oak Ave', emergencyContact:'555-0102', joinDate:'2022-06-01', photo:'' },
      { id:'s5', name:'Olivia Brown',   rollNo:'005', classId:'cls2', parentId:'p3',
        dob:'2013-01-30', gender:'Female', bloodGroup:'O-', color:'orange',
        address:'789 Pine Rd', emergencyContact:'555-0103', joinDate:'2023-06-01', photo:'' },
      { id:'s6', name:'Ethan Davis',    rollNo:'006', classId:'cls3', parentId:'p4',
        dob:'2012-05-14', gender:'Male',   bloodGroup:'A-', color:'teal',
        address:'321 Elm St', emergencyContact:'555-0104', joinDate:'2023-06-01', photo:'' },
    ];
    this.saveStudents(students);

    // Grades
    const subjects = ['Mathematics','English','Science','Social Studies','Art','Physical Ed'];
    const terms    = ['Term 1','Term 2','Term 3'];
    const comments = [
      'Excellent work! Keep it up.', 'Good effort, room to improve.',
      'Needs more practice.', 'Outstanding performance!',
      'Very creative and engaged.', 'Consistent and hardworking.',
    ];
    const grades = [];
    students.forEach(st => {
      subjects.forEach(sub => {
        terms.forEach(term => {
          const score = Math.floor(Math.random() * 38) + 62;
          grades.push({
            id: this.uid(), studentId: st.id, subject: sub, score,
            term, comment: comments[Math.floor(Math.random()*comments.length)],
            date: '2024-03-15', createdAt: new Date().toISOString(),
          });
        });
      });
    });
    this.saveGrades(grades);

    // Attendance – last 30 school days
    const attendance = [];
    const statuses   = ['present','present','present','present','absent','late'];
    students.forEach(st => {
      for (let i = 29; i >= 0; i--) {
        const d = new Date(); d.setDate(d.getDate() - i);
        if (d.getDay() === 0 || d.getDay() === 6) continue;
        attendance.push({
          id: this.uid(), studentId: st.id,
          date: d.toISOString().split('T')[0],
          status: statuses[Math.floor(Math.random()*statuses.length)],
          note: '',
        });
      }
    });
    this.saveAttendance(attendance);

    // Growth records
    const growth = [];
    const growthBase = { s1:[120,25], s2:[132,30], s3:[118,23], s4:[140,36], s5:[128,28], s6:[138,34] };
    students.forEach(st => {
      const base = growthBase[st.id] || [120,25];
      [
        { date:'2023-01-10', dh:0,   dw:0   },
        { date:'2023-06-15', dh:2.5, dw:1   },
        { date:'2023-12-20', dh:2.5, dw:1   },
        { date:'2024-06-10', dh:3,   dw:1.5 },
      ].forEach(r => {
        base[0] += r.dh; base[1] += r.dw;
        growth.push({
          id: this.uid(), studentId: st.id,
          date: r.date,
          height: parseFloat(base[0].toFixed(1)),
          weight: parseFloat(base[1].toFixed(1)),
          note: 'Routine check',
          createdAt: new Date().toISOString(),
        });
      });
    });
    this.saveGrowth(growth);

    // Activities
    const allActivities = [
      { name:'Swimming',     type:'Sports',   schedule:'Mon/Wed 3pm',  coach:'Coach Ryan'  },
      { name:'Chess Club',   type:'Academic', schedule:'Tue 2pm',      coach:'Mr. Kumar'   },
      { name:'Piano',        type:'Arts',     schedule:'Thu 4pm',      coach:'Ms. Chen'    },
      { name:'Football',     type:'Sports',   schedule:'Fri 3pm',      coach:'Coach Mike'  },
      { name:'Art Club',     type:'Arts',     schedule:'Wed 2pm',      coach:'Ms. Lopez'   },
      { name:'Science Club', type:'Academic', schedule:'Mon 2pm',      coach:'Mr. Singh'   },
    ];
    const activities = [];
    students.forEach((st, si) => {
      const picks = allActivities.filter((_, ai) => (si + ai) % 3 !== 0);
      picks.slice(0,3).forEach(a => {
        activities.push({ id: this.uid(), studentId: st.id, ...a, joinDate:'2024-01-10' });
      });
    });
    this.saveActivities(activities);

    // Announcements
    this.saveAnnouncements([
      { id:this.uid(), title:'Annual Sports Day', body:'Sports Day will be held on May 15th. All students must participate.',
        type:'Event', active:true, createdAt: new Date().toISOString() },
      { id:this.uid(), title:'Parent-Teacher Meeting', body:'PTM scheduled for April 28th, 9am–1pm. Attendance is mandatory.',
        type:'Meeting', active:true, createdAt: new Date().toISOString() },
      { id:this.uid(), title:'Term 3 Exams Schedule', body:'Term 3 exams start June 1st. Timetable shared via email.',
        type:'Academic', active:true, createdAt: new Date().toISOString() },
    ]);

    this.set('et_seeded', true);
  },
};

// ── Auth ──────────────────────────────────────────────────────────────────────
const AUTH = {
  ADMIN: { username:'admin', password:'admin123', name:'School Administrator', role:'admin' },

  login(username, password) {
    // Admin check
    if (username === this.ADMIN.username && password === this.ADMIN.password) {
      const session = { ...this.ADMIN, loginTime: new Date().toISOString() };
      DB.saveSession(session);
      return { ok:true, role:'admin', session };
    }
    // Parent check
    const parent = DB.getParentByUsername(username);
    if (parent && parent.password === password) {
      const session = { ...parent, loginTime: new Date().toISOString() };
      DB.saveSession(session);
      return { ok:true, role:'parent', session };
    }
    return { ok:false, error:'Invalid username or password.' };
  },

  logout() { DB.saveSession(null); },
  current() { return DB.getSession(); },
  isAdmin() { const s = this.current(); return s && s.role === 'admin'; },
  isParent() { const s = this.current(); return s && s.role === 'parent'; },
};

// ── Toast ─────────────────────────────────────────────────────────────────────
function showToast(msg, type='success') {
  let c = document.getElementById('toast-container');
  if (!c) { c = document.createElement('div'); c.id='toast-container'; document.body.appendChild(c); }
  const t = document.createElement('div');
  t.className = `toast toast-${type}`;
  t.innerHTML = `<i class="fas fa-${type==='success'?'check-circle':type==='error'?'times-circle':'info-circle'} mr-2"></i>${msg}`;
  c.appendChild(t);
  setTimeout(() => { t.style.opacity='0'; t.style.transition='opacity .3s'; setTimeout(()=>t.remove(),300); }, 3000);
}

// ── Chart helpers ─────────────────────────────────────────────────────────────
const CHARTS = {};
function destroyChart(id) { if (CHARTS[id]) { try { CHARTS[id].destroy(); } catch(e){} delete CHARTS[id]; } }
function makeLineChart(id, labels, datasets) {
  destroyChart(id);
  const ctx = document.getElementById(id);
  if (!ctx) return;
  CHARTS[id] = new Chart(ctx, {
    type: 'line',
    data: { labels, datasets },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { position:'bottom', labels:{ font:{size:12}, boxWidth:12 } } },
      scales: {
        y: { ticks:{ font:{size:11} }, grid:{ color:'#f1f5f9' } },
        x: { ticks:{ font:{size:10}, maxRotation:40 }, grid:{ display:false } },
      },
    },
  });
}
function makeBarChart(id, labels, data, color='#6366f1') {
  destroyChart(id);
  const ctx = document.getElementById(id);
  if (!ctx) return;
  CHARTS[id] = new Chart(ctx, {
    type: 'bar',
    data: { labels, datasets:[{ data, backgroundColor: color+'cc', borderRadius:6 }] },
    options: {
      responsive:true, maintainAspectRatio:false,
      plugins:{ legend:{display:false} },
      scales:{
        y:{ beginAtZero:true, max:100, ticks:{font:{size:11}}, grid:{color:'#f1f5f9'} },
        x:{ ticks:{font:{size:10}}, grid:{display:false} },
      },
    },
  });
}
function makeDoughnutChart(id, labels, data, colors) {
  destroyChart(id);
  const ctx = document.getElementById(id);
  if (!ctx) return;
  CHARTS[id] = new Chart(ctx, {
    type: 'doughnut',
    data: { labels, datasets:[{ data, backgroundColor:colors, borderWidth:0, hoverOffset:4 }] },
    options: {
      responsive:true, maintainAspectRatio:false, cutout:'70%',
      plugins:{ legend:{ position:'bottom', labels:{ font:{size:11}, boxWidth:10 } } },
    },
  });
}
function makeRadarChart(id, labels, data) {
  destroyChart(id);
  const ctx = document.getElementById(id);
  if (!ctx) return;
  CHARTS[id] = new Chart(ctx, {
    type: 'radar',
    data: { labels, datasets:[{ label:'Score', data, backgroundColor:'rgba(99,102,241,.15)',
      borderColor:'#6366f1', pointBackgroundColor:'#6366f1', pointRadius:4 }] },
    options: {
      responsive:true, maintainAspectRatio:false,
      plugins:{ legend:{display:false} },
      scales:{ r:{ beginAtZero:false, min:40, max:100,
        ticks:{ stepSize:20, font:{size:9} },
        pointLabels:{ font:{size:10} } } },
    },
  });
}

// ── Misc UI helpers ───────────────────────────────────────────────────────────
function avatarColors() {
  return ['av-purple','av-pink','av-blue','av-green','av-orange','av-red','av-teal','av-indigo'];
}
function pickColor(name) {
  const c = avatarColors();
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash<<5)-hash);
  return c[Math.abs(hash) % c.length];
}
function initials(name) {
  return (name||'?').split(' ').map(w=>w[0]).join('').substr(0,2).toUpperCase();
}
function avatarHTML(name, size=36, colorClass='') {
  const cls = colorClass || pickColor(name);
  return `<div class="avatar ${cls}" style="width:${size}px;height:${size}px;font-size:${Math.round(size*.38)}px">${initials(name)}</div>`;
}

// ── Modal helpers ─────────────────────────────────────────────────────────────
function openModal(id)  { const m=document.getElementById(id); if(m) m.classList.remove('hidden'); }
function closeModal(id) { const m=document.getElementById(id); if(m) m.classList.add('hidden'); }
function buildModal(id, title, bodyHTML, footerHTML='', maxW='max-w-lg') {
  let m = document.getElementById(id);
  if (!m) { m = document.createElement('div'); m.id = id; m.className='modal-overlay hidden'; document.body.appendChild(m); }
  m.innerHTML = `<div class="modal-box ${maxW}">
    <div class="modal-header">
      <h2>${title}</h2>
      <button class="modal-close" onclick="closeModal('${id}')"><i class="fas fa-times"></i></button>
    </div>
    <div class="modal-body">${bodyHTML}</div>
    ${footerHTML ? `<div class="modal-footer">${footerHTML}</div>` : ''}
  </div>`;
  m.addEventListener('click', e => { if(e.target===m) closeModal(id); });
  return m;
}
