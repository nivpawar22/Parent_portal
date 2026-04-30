// ─── State ───────────────────────────────────────────────────────────────────
const state = {
  kids: [],
  selectedKid: null,
  selectedColor: 'purple',
  currentPage: 'dashboard',
  charts: {}
};

const AVATAR_EMOJIS = { purple:'🧒', pink:'👧', blue:'👦', green:'🌟', orange:'⭐' };

// ─── Storage ─────────────────────────────────────────────────────────────────
function save() { localStorage.setItem('kidtrack_data', JSON.stringify(state.kids)); }
function load() {
  const d = localStorage.getItem('kidtrack_data');
  if (d) { state.kids = JSON.parse(d); }
  if (!state.kids.length) seedData();
  if (state.kids.length) state.selectedKid = state.kids[0].id;
}

function seedData() {
  state.kids = [
    {
      id: 'k1', name: 'Emma', age: 9, gradeLevel: '4th Grade', color: 'pink',
      height: 132, weight: 28,
      subjects: [
        {id:'s1', name:'Mathematics',   score:92, term:'Term 1', comment:'Excellent problem-solving skills!'},
        {id:'s2', name:'English',        score:88, term:'Term 1', comment:'Great reading comprehension.'},
        {id:'s3', name:'Science',        score:95, term:'Term 1', comment:'Outstanding curiosity!'},
        {id:'s4', name:'Social Studies', score:80, term:'Term 1', comment:'Good participation.'},
        {id:'s5', name:'Art',            score:98, term:'Term 1', comment:'Very creative talent.'},
      ],
      growth: [
        {id:'g1', date:'2023-01-15', height:121, weight:24, note:'Jan check-up'},
        {id:'g2', date:'2023-06-20', height:125, weight:26, note:'Mid-year'},
        {id:'g3', date:'2023-12-01', height:129, weight:27, note:'Year-end'},
        {id:'g4', date:'2024-06-10', height:132, weight:28, note:'Latest'},
      ],
      attendance: { present:82, absent:5, late:3 },
      activities: ['Piano Lessons','Swimming','Art Club'],
      notes: [
        {id:'n1', title:'Parent-Teacher Meeting', body:'Emma is doing great! Needs more practice in story writing.', cat:'Academic', date:'2024-03-15'},
        {id:'n2', title:'Doctor Visit', body:'Annual check-up completed. Healthy!', cat:'Health', date:'2024-04-02'},
      ]
    },
    {
      id: 'k2', name: 'Liam', age: 7, gradeLevel: '2nd Grade', color: 'blue',
      height: 118, weight: 22,
      subjects: [
        {id:'s6', name:'Mathematics',   score:75, term:'Term 1', comment:'Needs more practice.'},
        {id:'s7', name:'English',        score:82, term:'Term 1', comment:'Good reading speed.'},
        {id:'s8', name:'Science',        score:78, term:'Term 1', comment:'Curious and engaged.'},
        {id:'s9', name:'Physical Ed',    score:96, term:'Term 1', comment:'Very athletic!'},
      ],
      growth: [
        {id:'g5', date:'2023-02-10', height:108, weight:19, note:'Check-up'},
        {id:'g6', date:'2023-08-05', height:112, weight:20, note:'Summer'},
        {id:'g7', date:'2024-01-20', height:115, weight:21, note:'Jan check'},
        {id:'g8', date:'2024-05-18', height:118, weight:22, note:'Latest'},
      ],
      attendance: { present:78, absent:8, late:4 },
      activities: ['Football','Chess Club'],
      notes: [
        {id:'n3', title:'Reading Progress', body:'Liam has improved his reading by 2 levels this term!', cat:'Academic', date:'2024-03-20'},
      ]
    }
  ];
  save();
}

// ─── Navigation ──────────────────────────────────────────────────────────────
function showPage(name) {
  state.currentPage = name;
  document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));
  const pageEl = document.getElementById('page-' + name);
  if (pageEl) pageEl.classList.remove('hidden');

  // Sidebar active
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  const navMap = {dashboard:0, reports:1, growth:2, attendance:3, activities:4, notes:5};
  const navItems = document.querySelectorAll('.nav-item');
  if (navMap[name] !== undefined) navItems[navMap[name]]?.classList.add('active');

  // Mobile nav
  document.querySelectorAll('.mob-nav').forEach(b => {
    b.classList.remove('text-indigo-600'); b.classList.add('text-gray-400');
  });
  const mobPages = ['dashboard','reports','growth','attendance','activities'];
  const mi = mobPages.indexOf(name);
  if (mi >= 0) {
    const mb = document.querySelectorAll('.mob-nav')[mi];
    if (mb) { mb.classList.remove('text-gray-400'); mb.classList.add('text-indigo-600'); }
  }

  const titles = {
    dashboard:'Dashboard', reports:'Report Cards', growth:'Growth Tracker',
    attendance:'Attendance', activities:'Activities', notes:'Notes', settings:'Settings'
  };
  document.getElementById('page-title').textContent    = titles[name] || name;
  document.getElementById('page-subtitle').textContent = 'Keep track of your child\'s progress 📊';

  renderPage(name);
}

function renderPage(name) {
  destroyCharts();
  const fn = {
    dashboard: renderDashboard, reports: renderReports, growth: renderGrowth,
    attendance: renderAttendance, activities: renderActivities,
    notes: renderNotes, settings: renderSettings
  };
  if (fn[name]) fn[name]();
}

function destroyCharts() {
  Object.values(state.charts).forEach(c => { try { c.destroy(); } catch(e){} });
  state.charts = {};
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
function scoreToGrade(s) {
  if (s >= 90) return 'A';
  if (s >= 80) return 'B';
  if (s >= 70) return 'C';
  if (s >= 60) return 'D';
  return 'F';
}
function avg(arr) { return arr.length ? Math.round(arr.reduce((a,b)=>a+b,0)/arr.length) : 0; }
function kidAvg(kid) { return kid.subjects.length ? avg(kid.subjects.map(s=>s.score)) : 0; }
function getKid() { return state.kids.find(k => k.id === state.selectedKid); }
function uid() { return 'id_' + Math.random().toString(36).substr(2,9); }
function fmt(d) { return new Date(d).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}); }

function kidSelectorHTML() {
  if (!state.kids.length) return '';
  let html = '<div class="flex gap-3 flex-wrap mb-6">';
  state.kids.forEach(k => {
    const sel = k.id === state.selectedKid ? 'selected' : '';
    const emoji = AVATAR_EMOJIS[k.color] || '🧒';
    html += `<div class="kid-card card px-4 py-3 flex items-center gap-3 ${sel}" onclick="selectKid('${k.id}')">
      <div class="avatar-${k.color} w-10 h-10 rounded-full flex items-center justify-center text-lg">${emoji}</div>
      <div>
        <div class="font-800 text-gray-800 text-sm">${k.name}</div>
        <div class="text-gray-400 text-xs">${k.gradeLevel}</div>
      </div>
    </div>`;
  });
  html += '</div>';
  return html;
}

function selectKid(id) {
  state.selectedKid = id;
  renderPage(state.currentPage);
}

function emptyState(title, msg) {
  return `<div class="flex flex-col items-center justify-center py-20 text-center">
    <div class="text-6xl mb-4">👨‍👩‍👧‍👦</div>
    <h3 class="font-black text-xl text-gray-700 mb-2">${title}</h3>
    <p class="text-gray-400 mb-6">${msg}</p>
    <button onclick="openAddKidModal()" class="bg-indigo-600 text-white px-6 py-3 rounded-xl font-700 hover:bg-indigo-700 transition">+ Add Child</button>
  </div>`;
}

// ─── Dashboard ───────────────────────────────────────────────────────────────
function renderDashboard() {
  const el = document.getElementById('page-dashboard');
  if (!state.kids.length) { el.innerHTML = emptyState('No children added yet', 'Start by adding your child to track their progress.'); return; }

  const totalAvg = avg(state.kids.map(k => kidAvg(k)));
  const totalPresent = state.kids.reduce((a,k) => a + k.attendance.present, 0);
  const totalActivities = state.kids.reduce((a,k) => a + k.activities.length, 0);

  let statsHTML = `<div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
    <div class="card p-5"><div class="text-3xl mb-1">👨‍👩‍👧‍👦</div><div class="text-2xl font-black text-gray-800">${state.kids.length}</div><div class="text-gray-500 text-sm">Children</div></div>
    <div class="card p-5"><div class="text-3xl mb-1">📊</div><div class="text-2xl font-black text-gray-800">${totalAvg}%</div><div class="text-gray-500 text-sm">Avg Score</div></div>
    <div class="card p-5"><div class="text-3xl mb-1">✅</div><div class="text-2xl font-black text-gray-800">${totalPresent}</div><div class="text-gray-500 text-sm">Days Present</div></div>
    <div class="card p-5"><div class="text-3xl mb-1">🏃</div><div class="text-2xl font-black text-gray-800">${totalActivities}</div><div class="text-gray-500 text-sm">Activities</div></div>
  </div>`;

  let kidsCards = '<div class="grid md:grid-cols-2 gap-5 mb-6">';
  state.kids.forEach(k => {
    const av = kidAvg(k);
    const g = scoreToGrade(av);
    const totAtt = k.attendance.present + k.attendance.absent + k.attendance.late;
    const atPct = totAtt > 0 ? Math.round(k.attendance.present / totAtt * 100) : 0;
    const lastGrowth = k.growth[k.growth.length-1];
    const emoji = AVATAR_EMOJIS[k.color] || '🧒';
    kidsCards += `<div class="card p-5 cursor-pointer hover:shadow-lg transition" onclick="selectKid('${k.id}');showPage('reports')">
      <div class="flex items-center gap-4 mb-4">
        <div class="avatar-${k.color} w-14 h-14 rounded-2xl flex items-center justify-center text-2xl">${emoji}</div>
        <div class="flex-1">
          <div class="font-black text-lg text-gray-800">${k.name}</div>
          <div class="text-gray-400 text-sm">${k.gradeLevel} · Age ${k.age}</div>
        </div>
        <span class="px-3 py-1 rounded-lg text-sm font-800 grade-${g}">${g}</span>
      </div>
      <div class="space-y-2">
        <div class="flex justify-between text-sm mb-1"><span class="text-gray-500">Academic Score</span><span class="font-800 text-gray-800">${av}%</span></div>
        <div class="progress-bar"><div class="progress-fill bg-indigo-500" style="width:${av}%"></div></div>
        <div class="flex justify-between text-sm mb-1 mt-2"><span class="text-gray-500">Attendance</span><span class="font-800 text-gray-800">${atPct}%</span></div>
        <div class="progress-bar"><div class="progress-fill bg-green-500" style="width:${atPct}%"></div></div>
      </div>
      <div class="flex gap-4 mt-4 text-xs text-gray-400">
        <span>📏 ${lastGrowth ? lastGrowth.height+'cm' : 'N/A'}</span>
        <span>⚖️ ${lastGrowth ? lastGrowth.weight+'kg' : 'N/A'}</span>
        <span>🎯 ${k.activities.length} activities</span>
      </div>
    </div>`;
  });
  kidsCards += '</div>';

  // Recent notes
  const allNotes = state.kids.flatMap(k => k.notes.map(n => ({...n, kidName:k.name, color:k.color})));
  allNotes.sort((a,b) => new Date(b.date) - new Date(a.date));
  let notesHTML = `<div class="card p-5">
    <div class="flex items-center justify-between mb-4">
      <h3 class="font-black text-gray-800">Recent Notes</h3>
      <button onclick="showPage('notes')" class="text-indigo-600 text-sm font-700">View All</button>
    </div>`;
  if (allNotes.length) {
    notesHTML += '<div class="space-y-3">';
    allNotes.slice(0,3).forEach(n => {
      const emoji = AVATAR_EMOJIS[n.color] || '🧒';
      notesHTML += `<div class="flex items-start gap-3 p-3 bg-gray-50 rounded-xl">
        <div class="avatar-${n.color} w-8 h-8 rounded-full flex items-center justify-center text-sm shrink-0">${emoji}</div>
        <div class="flex-1 min-w-0">
          <div class="font-700 text-gray-800 text-sm">${n.title}</div>
          <div class="text-gray-400 text-xs truncate">${n.body}</div>
          <div class="text-gray-300 text-xs mt-1">${n.kidName} · ${fmt(n.date)}</div>
        </div>
        <span class="text-xs px-2 py-0.5 bg-indigo-100 text-indigo-600 rounded-full shrink-0">${n.cat}</span>
      </div>`;
    });
    notesHTML += '</div>';
  } else {
    notesHTML += '<p class="text-gray-400 text-sm">No notes yet.</p>';
  }
  notesHTML += '</div>';

  el.innerHTML = statsHTML + kidsCards + notesHTML;

  setTimeout(() => {
    el.querySelectorAll('.progress-fill').forEach(b => {
      const w = b.style.width; b.style.width = '0';
      setTimeout(() => { b.style.width = w; }, 50);
    });
  }, 50);
}

// ─── Reports ─────────────────────────────────────────────────────────────────
function renderReports() {
  const el = document.getElementById('page-reports');
  if (!state.kids.length) { el.innerHTML = emptyState('No children added', 'Add a child first.'); return; }
  const kid = getKid();
  if (!kid) return;
  const av = kidAvg(kid);

  let subHTML = '';
  kid.subjects.forEach(s => {
    const g = scoreToGrade(s.score);
    const barColor = s.score>=90 ? 'bg-green-500' : s.score>=80 ? 'bg-blue-500' : s.score>=70 ? 'bg-yellow-500' : 'bg-red-500';
    subHTML += `<div class="flex items-center gap-4 p-4 rounded-xl hover:bg-gray-50 transition">
      <div class="flex-1">
        <div class="flex justify-between mb-1">
          <span class="font-700 text-gray-800 text-sm">${s.name}</span>
          <span class="text-xs px-2 py-0.5 rounded-lg font-800 grade-${g}">${g} · ${s.score}%</span>
        </div>
        <div class="progress-bar"><div class="progress-fill ${barColor}" style="width:${s.score}%"></div></div>
        <div class="text-xs text-gray-400 mt-1 italic">"${s.comment}" <span class="not-italic text-gray-300">— ${s.term}</span></div>
      </div>
      <button onclick="deleteSubject('${kid.id}','${s.id}')" class="text-gray-300 hover:text-red-400 transition ml-2"><i class="fas fa-trash text-xs"></i></button>
    </div>`;
  });

  const perfLabel = av>=90 ? '🌟 Outstanding!' : av>=80 ? '👍 Good Job!' : av>=70 ? '📚 Keep Going!' : '💪 Needs Work';
  const perfColor = av>=90 ? 'text-green-600' : av>=80 ? 'text-blue-600' : av>=70 ? 'text-yellow-600' : 'text-red-600';

  el.innerHTML = kidSelectorHTML() + `
    <div class="grid md:grid-cols-3 gap-5 mb-6">
      <div class="card p-5 md:col-span-2">
        <div class="flex items-center justify-between mb-4">
          <div>
            <h3 class="font-black text-lg text-gray-800">Report Card</h3>
            <p class="text-gray-400 text-sm">${kid.name} · ${kid.gradeLevel}</p>
          </div>
          <button onclick="openAddSubjectModal()" class="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-xl text-sm font-700 hover:bg-indigo-700 transition">
            <i class="fas fa-plus"></i> Add Subject
          </button>
        </div>
        ${kid.subjects.length ? '<div class="divide-y divide-gray-100">' + subHTML + '</div>' : '<p class="text-gray-400 text-sm py-4">No subjects added. Click "Add Subject" to get started.</p>'}
      </div>
      <div class="space-y-4">
        <div class="card p-5 text-center">
          <div class="text-5xl font-black text-indigo-600 mb-1">${av}%</div>
          <div class="text-2xl font-black mb-1">Grade ${scoreToGrade(av)}</div>
          <div class="text-gray-400 text-sm">Overall Average</div>
          <div class="mt-3 text-sm font-700 ${perfColor}">${perfLabel}</div>
        </div>
        <div class="card p-5">
          <h4 class="font-800 text-gray-700 mb-3 text-sm">Subject Performance</h4>
          <canvas id="chart-radar" width="200" height="200"></canvas>
        </div>
      </div>
    </div>`;

  setTimeout(() => {
    el.querySelectorAll('.progress-fill').forEach(b => {
      const w = b.style.width; b.style.width = '0';
      setTimeout(() => { b.style.width = w; }, 50);
    });
    if (kid.subjects.length > 2) {
      const ctx = document.getElementById('chart-radar');
      if (!ctx) return;
      state.charts.radar = new Chart(ctx, {
        type: 'radar',
        data: {
          labels: kid.subjects.map(s => s.name.length > 8 ? s.name.substr(0,8)+'…' : s.name),
          datasets: [{
            label: 'Score', data: kid.subjects.map(s => s.score),
            backgroundColor: 'rgba(99,102,241,0.2)', borderColor: '#6366f1',
            pointBackgroundColor: '#6366f1', pointRadius: 4
          }]
        },
        options: { scales:{ r:{ beginAtZero:false, min:40, max:100, ticks:{stepSize:20,font:{size:9}}, pointLabels:{font:{size:9}} } }, plugins:{legend:{display:false}} }
      });
    }
  }, 100);
}

// ─── Growth ───────────────────────────────────────────────────────────────────
function renderGrowth() {
  const el = document.getElementById('page-growth');
  if (!state.kids.length) { el.innerHTML = emptyState('No children added', 'Add a child first.'); return; }
  const kid = getKid();
  if (!kid) return;
  const sorted = [...kid.growth].sort((a,b) => new Date(a.date) - new Date(b.date));
  const latest  = sorted[sorted.length - 1];
  const prev    = sorted[sorted.length - 2];

  const heightDiff = (latest && prev) ? (latest.height - prev.height).toFixed(1) : null;
  const weightDiff = (latest && prev) ? (latest.weight - prev.weight).toFixed(1) : null;
  const bmi = latest ? (latest.weight / Math.pow(latest.height/100, 2)).toFixed(1) : null;

  function bmiStatus(b) {
    const v = parseFloat(b);
    if (v < 14) return {label:'Underweight', color:'text-blue-500'};
    if (v < 18) return {label:'Healthy', color:'text-green-600'};
    if (v < 22) return {label:'Overweight', color:'text-yellow-600'};
    return {label:'Obese', color:'text-red-500'};
  }

  const bmiInfo = bmi ? bmiStatus(bmi) : null;

  let tableRows = sorted.slice().reverse().map(g => `
    <tr class="hover:bg-gray-50 transition">
      <td class="px-4 py-3 text-sm text-gray-600">${fmt(g.date)}</td>
      <td class="px-4 py-3 text-sm font-700 text-gray-800">${g.height} cm</td>
      <td class="px-4 py-3 text-sm font-700 text-gray-800">${g.weight} kg</td>
      <td class="px-4 py-3 text-sm text-gray-500 italic">${g.note || '—'}</td>
      <td class="px-4 py-3">
        <button onclick="deleteGrowth('${kid.id}','${g.id}')" class="text-gray-300 hover:text-red-400 transition"><i class="fas fa-trash text-xs"></i></button>
      </td>
    </tr>`).join('');

  el.innerHTML = kidSelectorHTML() + `
    <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
      <div class="card p-5 text-center">
        <div class="text-2xl mb-1">📏</div>
        <div class="text-2xl font-black text-gray-800">${latest ? latest.height + ' cm' : 'N/A'}</div>
        <div class="text-gray-400 text-sm">Current Height</div>
        ${heightDiff ? `<div class="text-green-500 text-xs font-700 mt-1">+${heightDiff} cm ↑</div>` : ''}
      </div>
      <div class="card p-5 text-center">
        <div class="text-2xl mb-1">⚖️</div>
        <div class="text-2xl font-black text-gray-800">${latest ? latest.weight + ' kg' : 'N/A'}</div>
        <div class="text-gray-400 text-sm">Current Weight</div>
        ${weightDiff ? `<div class="text-blue-500 text-xs font-700 mt-1">+${weightDiff} kg ↑</div>` : ''}
      </div>
      <div class="card p-5 text-center">
        <div class="text-2xl mb-1">🧮</div>
        <div class="text-2xl font-black text-gray-800">${bmi || 'N/A'}</div>
        <div class="text-gray-400 text-sm">BMI</div>
        ${bmiInfo ? `<div class="text-xs font-700 mt-1 ${bmiInfo.color}">${bmiInfo.label}</div>` : ''}
      </div>
      <div class="card p-5 text-center">
        <div class="text-2xl mb-1">📅</div>
        <div class="text-2xl font-black text-gray-800">${kid.growth.length}</div>
        <div class="text-gray-400 text-sm">Records</div>
      </div>
    </div>

    <div class="grid md:grid-cols-2 gap-5 mb-6">
      <div class="card p-5">
        <h3 class="font-black text-gray-800 mb-4">Height Over Time</h3>
        <canvas id="chart-height" height="180"></canvas>
      </div>
      <div class="card p-5">
        <h3 class="font-black text-gray-800 mb-4">Weight Over Time</h3>
        <canvas id="chart-weight" height="180"></canvas>
      </div>
    </div>

    <div class="card p-5">
      <div class="flex items-center justify-between mb-4">
        <h3 class="font-black text-gray-800">Growth Log</h3>
        <button onclick="openAddGrowthModal()" class="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-xl text-sm font-700 hover:bg-green-700 transition">
          <i class="fas fa-plus"></i> Log Entry
        </button>
      </div>
      ${sorted.length ? `<div class="overflow-x-auto"><table class="w-full">
        <thead><tr class="border-b border-gray-100 text-left text-xs text-gray-400 font-700">
          <th class="px-4 py-2">Date</th><th class="px-4 py-2">Height</th><th class="px-4 py-2">Weight</th><th class="px-4 py-2">Note</th><th class="px-4 py-2"></th>
        </tr></thead>
        <tbody>${tableRows}</tbody>
      </table></div>` : '<p class="text-gray-400 text-sm">No growth records yet.</p>'}
    </div>`;

  if (sorted.length) {
    setTimeout(() => {
      const labels = sorted.map(g => fmt(g.date));
      const hCtx = document.getElementById('chart-height');
      const wCtx = document.getElementById('chart-weight');
      if (hCtx) state.charts.height = new Chart(hCtx, lineChartConfig(labels, sorted.map(g=>g.height), 'Height (cm)', '#6366f1'));
      if (wCtx) state.charts.weight = new Chart(wCtx, lineChartConfig(labels, sorted.map(g=>g.weight), 'Weight (kg)', '#10b981'));
    }, 100);
  }
}

function lineChartConfig(labels, data, label, color) {
  return {
    type: 'line',
    data: { labels, datasets: [{ label, data, borderColor: color, backgroundColor: color+'22',
      fill:true, tension:0.4, pointRadius:5, pointBackgroundColor:color }] },
    options: { responsive:true, plugins:{ legend:{display:false} },
      scales:{ y:{ ticks:{font:{size:11}} }, x:{ ticks:{font:{size:9},maxRotation:45} } } }
  };
}

// ─── Attendance ───────────────────────────────────────────────────────────────
function renderAttendance() {
  const el = document.getElementById('page-attendance');
  if (!state.kids.length) { el.innerHTML = emptyState('No children added', 'Add a child first.'); return; }
  const kid = getKid();
  if (!kid) return;
  const { present, absent, late } = kid.attendance;
  const total = present + absent + late;
  const pct = total > 0 ? Math.round(present/total*100) : 0;
  const pctLabel = pct>=90 ? '🌟 Excellent attendance!' : pct>=80 ? '⚠️ Room for improvement' : '❌ Needs attention';
  const pctColor = pct>=90 ? 'text-green-600' : pct>=80 ? 'text-yellow-600' : 'text-red-600';

  el.innerHTML = kidSelectorHTML() + `
    <div class="grid grid-cols-3 gap-4 mb-6">
      <div class="card p-5 text-center border-l-4 border-green-500">
        <div class="text-2xl font-black text-green-600">${present}</div>
        <div class="text-gray-500 text-sm mt-1">Present</div>
      </div>
      <div class="card p-5 text-center border-l-4 border-red-400">
        <div class="text-2xl font-black text-red-500">${absent}</div>
        <div class="text-gray-500 text-sm mt-1">Absent</div>
      </div>
      <div class="card p-5 text-center border-l-4 border-yellow-400">
        <div class="text-2xl font-black text-yellow-600">${late}</div>
        <div class="text-gray-500 text-sm mt-1">Late</div>
      </div>
    </div>
    <div class="grid md:grid-cols-2 gap-5">
      <div class="card p-5">
        <h3 class="font-black text-gray-800 mb-4">Attendance Rate</h3>
        <div class="flex items-center justify-center">
          <div class="relative w-48 h-48">
            <canvas id="chart-att"></canvas>
            <div class="absolute inset-0 flex items-center justify-center flex-col">
              <span class="text-3xl font-black text-gray-800">${pct}%</span>
              <span class="text-gray-400 text-xs">attendance</span>
            </div>
          </div>
        </div>
        <div class="mt-4 text-center text-sm font-700 ${pctColor}">${pctLabel}</div>
      </div>
      <div class="card p-5">
        <h3 class="font-black text-gray-800 mb-4">Quick Update</h3>
        <div class="space-y-3">
          <button onclick="updateAttendance('${kid.id}','present')" class="w-full flex items-center gap-3 p-4 rounded-xl border-2 border-green-200 hover:border-green-400 hover:bg-green-50 transition">
            <div class="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center text-green-600"><i class="fas fa-check"></i></div>
            <div class="text-left"><div class="font-800 text-gray-800">Mark Present</div><div class="text-gray-400 text-xs">+1 present day</div></div>
          </button>
          <button onclick="updateAttendance('${kid.id}','absent')" class="w-full flex items-center gap-3 p-4 rounded-xl border-2 border-red-200 hover:border-red-400 hover:bg-red-50 transition">
            <div class="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center text-red-500"><i class="fas fa-times"></i></div>
            <div class="text-left"><div class="font-800 text-gray-800">Mark Absent</div><div class="text-gray-400 text-xs">+1 absent day</div></div>
          </button>
          <button onclick="updateAttendance('${kid.id}','late')" class="w-full flex items-center gap-3 p-4 rounded-xl border-2 border-yellow-200 hover:border-yellow-400 hover:bg-yellow-50 transition">
            <div class="w-10 h-10 bg-yellow-100 rounded-xl flex items-center justify-center text-yellow-600"><i class="fas fa-clock"></i></div>
            <div class="text-left"><div class="font-800 text-gray-800">Mark Late</div><div class="text-gray-400 text-xs">+1 late arrival</div></div>
          </button>
        </div>
      </div>
    </div>`;

  setTimeout(() => {
    const ctx = document.getElementById('chart-att');
    if (!ctx) return;
    state.charts.att = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Present','Absent','Late'],
        datasets: [{ data:[present,absent,late], backgroundColor:['#10b981','#ef4444','#f59e0b'], borderWidth:0, hoverOffset:4 }]
      },
      options: { cutout:'70%', plugins:{legend:{display:false}}, responsive:true }
    });
  }, 100);
}

function updateAttendance(kidId, type) {
  const k = state.kids.find(k => k.id === kidId);
  if (k) { k.attendance[type]++; save(); renderPage(state.currentPage); }
}

// ─── Activities ───────────────────────────────────────────────────────────────
function renderActivities() {
  const el = document.getElementById('page-activities');
  if (!state.kids.length) { el.innerHTML = emptyState('No children added', 'Add a child first.'); return; }
  const kid = getKid();
  if (!kid) return;
  const icons = ['🎵','⚽','🎨','♟️','🏊','📚','🥋','🎭','🏀','🎸','🏃','🎯'];

  const actHTML = kid.activities.map((a,i) => `
    <div class="flex items-center gap-3 p-4 bg-gray-50 rounded-xl hover:bg-indigo-50 transition">
      <div class="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center text-xl">${icons[i % icons.length]}</div>
      <div class="flex-1 font-700 text-gray-800">${a}</div>
      <button onclick="deleteActivity('${kid.id}',${i})" class="text-gray-300 hover:text-red-400 transition"><i class="fas fa-times"></i></button>
    </div>`).join('');

  el.innerHTML = kidSelectorHTML() + `
    <div class="card p-5">
      <div class="flex items-center justify-between mb-5">
        <div>
          <h3 class="font-black text-lg text-gray-800">Extracurricular Activities</h3>
          <p class="text-gray-400 text-sm">${kid.name} — activities &amp; clubs</p>
        </div>
      </div>
      ${kid.activities.length ? '<div class="space-y-2 mb-4">' + actHTML + '</div>' : '<p class="text-gray-400 text-sm mb-4">No activities added yet.</p>'}
      <div class="flex gap-2">
        <input id="new-activity" type="text" placeholder="Add new activity…" class="flex-1 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"/>
        <button onclick="addActivity('${kid.id}')" class="bg-indigo-600 text-white px-5 py-2.5 rounded-xl font-700 text-sm hover:bg-indigo-700 transition">Add</button>
      </div>
    </div>`;
}

function addActivity(kidId) {
  const inp = document.getElementById('new-activity');
  const val = inp.value.trim();
  if (!val) return;
  const k = state.kids.find(k => k.id === kidId);
  if (k) { k.activities.push(val); inp.value = ''; save(); renderPage('activities'); }
}

function deleteActivity(kidId, idx) {
  const k = state.kids.find(k => k.id === kidId);
  if (k) { k.activities.splice(idx, 1); save(); renderPage('activities'); }
}

// ─── Notes ───────────────────────────────────────────────────────────────────
function renderNotes() {
  const el = document.getElementById('page-notes');
  if (!state.kids.length) { el.innerHTML = emptyState('No children added', 'Add a child first.'); return; }
  const kid = getKid();
  if (!kid) return;
  const catColors = {
    Academic: 'bg-blue-100 text-blue-700', Health: 'bg-green-100 text-green-700',
    Behavior: 'bg-yellow-100 text-yellow-700', General: 'bg-gray-100 text-gray-600'
  };

  const notesHTML = kid.notes.length
    ? kid.notes.slice().reverse().map(n => `
      <div class="card p-4">
        <div class="flex items-start justify-between mb-2">
          <div>
            <div class="font-800 text-gray-800">${n.title}</div>
            <div class="text-gray-400 text-xs">${fmt(n.date)}</div>
          </div>
          <div class="flex items-center gap-2">
            <span class="text-xs px-2 py-0.5 rounded-full font-700 ${catColors[n.cat] || 'bg-gray-100 text-gray-600'}">${n.cat}</span>
            <button onclick="deleteNote('${kid.id}','${n.id}')" class="text-gray-300 hover:text-red-400 transition"><i class="fas fa-trash text-xs"></i></button>
          </div>
        </div>
        <p class="text-gray-600 text-sm">${n.body}</p>
      </div>`).join('')
    : '<p class="text-gray-400 text-sm">No notes yet.</p>';

  el.innerHTML = kidSelectorHTML() + `
    <div class="flex items-center justify-between mb-4">
      <h3 class="font-black text-lg text-gray-800">${kid.name} — Notes</h3>
      <button onclick="openAddNoteModal()" class="flex items-center gap-2 bg-yellow-500 text-white px-4 py-2 rounded-xl text-sm font-700 hover:bg-yellow-600 transition">
        <i class="fas fa-plus"></i> Add Note
      </button>
    </div>
    <div class="space-y-3">${notesHTML}</div>`;
}

// ─── Settings ─────────────────────────────────────────────────────────────────
function renderSettings() {
  const el = document.getElementById('page-settings');
  const kidsList = state.kids.map(k => {
    const emoji = AVATAR_EMOJIS[k.color] || '🧒';
    return `<div class="flex items-center gap-4 p-4 bg-gray-50 rounded-xl">
      <div class="avatar-${k.color} w-10 h-10 rounded-xl flex items-center justify-center text-xl">${emoji}</div>
      <div class="flex-1">
        <div class="font-800 text-gray-800">${k.name}</div>
        <div class="text-gray-400 text-xs">${k.gradeLevel} · Age ${k.age}</div>
      </div>
      <button onclick="deleteKid('${k.id}')" class="text-gray-300 hover:text-red-500 transition"><i class="fas fa-trash"></i></button>
    </div>`;
  }).join('');

  el.innerHTML = `
    <div class="max-w-lg space-y-5">
      <div class="card p-5">
        <h3 class="font-black text-gray-800 mb-4">Manage Children</h3>
        ${state.kids.length ? '<div class="space-y-2">' + kidsList + '</div>' : '<p class="text-gray-400 text-sm">No children added yet.</p>'}
        <button onclick="openAddKidModal()" class="mt-4 w-full border-2 border-dashed border-indigo-300 text-indigo-600 py-3 rounded-xl font-700 text-sm hover:bg-indigo-50 transition">+ Add Child</button>
      </div>
      <div class="card p-5">
        <h3 class="font-black text-gray-800 mb-1">About KidTrack</h3>
        <p class="text-gray-400 text-sm">Version 1.0 · Built for parents who care about their children's growth and education.</p>
      </div>
      <div class="card p-5">
        <h3 class="font-black text-gray-800 mb-3">Danger Zone</h3>
        <button onclick="clearAll()" class="bg-red-50 text-red-600 border border-red-200 px-4 py-2 rounded-xl text-sm font-700 hover:bg-red-100 transition">Clear All Data</button>
      </div>
    </div>`;
}

// ─── CRUD ─────────────────────────────────────────────────────────────────────
function addKid(e) {
  e.preventDefault();
  const heightVal = parseFloat(document.getElementById('kid-height').value) || 0;
  const weightVal = parseFloat(document.getElementById('kid-weight').value) || 0;
  const kid = {
    id: uid(),
    name: document.getElementById('kid-name').value.trim(),
    age: parseInt(document.getElementById('kid-age').value),
    gradeLevel: document.getElementById('kid-grade-level').value.trim(),
    height: heightVal, weight: weightVal,
    color: state.selectedColor,
    subjects: [], growth: [], attendance: {present:0,absent:0,late:0}, activities: [], notes: []
  };
  if (heightVal && weightVal) {
    kid.growth.push({ id:uid(), date:new Date().toISOString().split('T')[0], height:heightVal, weight:weightVal, note:'Initial measurement' });
  }
  state.kids.push(kid);
  state.selectedKid = kid.id;
  save();
  closeModal('modal-add-kid');
  document.getElementById('form-add-kid').reset();
  showPage('dashboard');
}

function addSubject(e) {
  e.preventDefault();
  const kid = getKid();
  if (!kid) return;
  kid.subjects.push({
    id: uid(),
    name:    document.getElementById('sub-name').value.trim(),
    score:   parseInt(document.getElementById('sub-score').value),
    term:    document.getElementById('sub-term').value,
    comment: document.getElementById('sub-comment').value.trim() || 'No comment'
  });
  save(); closeModal('modal-add-subject');
  document.getElementById('form-add-subject').reset();
  renderPage('reports');
}

function deleteSubject(kidId, subId) {
  const k = state.kids.find(k => k.id === kidId);
  if (k) { k.subjects = k.subjects.filter(s => s.id !== subId); save(); renderPage('reports'); }
}

function addGrowth(e) {
  e.preventDefault();
  const kid = getKid();
  if (!kid) return;
  kid.growth.push({
    id:     uid(),
    date:   document.getElementById('growth-date').value,
    height: parseFloat(document.getElementById('growth-height').value),
    weight: parseFloat(document.getElementById('growth-weight').value),
    note:   document.getElementById('growth-note').value.trim()
  });
  save(); closeModal('modal-add-growth');
  document.getElementById('form-add-growth').reset();
  renderPage('growth');
}

function deleteGrowth(kidId, gId) {
  const k = state.kids.find(k => k.id === kidId);
  if (k) { k.growth = k.growth.filter(g => g.id !== gId); save(); renderPage('growth'); }
}

function addNote(e) {
  e.preventDefault();
  const kid = getKid();
  if (!kid) return;
  kid.notes.push({
    id:    uid(),
    title: document.getElementById('note-title').value.trim(),
    body:  document.getElementById('note-body').value.trim(),
    cat:   document.getElementById('note-cat').value,
    date:  new Date().toISOString().split('T')[0]
  });
  save(); closeModal('modal-add-note');
  document.getElementById('form-add-note').reset();
  renderPage('notes');
}

function deleteNote(kidId, nId) {
  const k = state.kids.find(k => k.id === kidId);
  if (k) { k.notes = k.notes.filter(n => n.id !== nId); save(); renderPage('notes'); }
}

function deleteKid(kidId) {
  if (!confirm('Delete this child and all their data?')) return;
  state.kids = state.kids.filter(k => k.id !== kidId);
  state.selectedKid = state.kids.length ? state.kids[0].id : null;
  save(); renderPage('settings');
}

function clearAll() {
  if (!confirm('Clear ALL data? This cannot be undone.')) return;
  state.kids = []; state.selectedKid = null;
  localStorage.removeItem('kidtrack_data');
  renderPage(state.currentPage);
}

// ─── Modals ───────────────────────────────────────────────────────────────────
function openAddKidModal() {
  state.selectedColor = 'purple';
  const allRings = ['ring-purple-400','ring-pink-400','ring-blue-400','ring-green-400','ring-yellow-400'];
  document.querySelectorAll('#avatar-color-picker > div').forEach(d => allRings.forEach(r => d.classList.remove(r)));
  const purpleEl = document.querySelector('#avatar-color-picker [data-color="purple"]');
  if (purpleEl) purpleEl.classList.add('ring-purple-400');
  document.getElementById('modal-add-kid').classList.remove('hidden');
}
function openAddSubjectModal() { document.getElementById('modal-add-subject').classList.remove('hidden'); }
function openAddGrowthModal() {
  document.getElementById('growth-date').value = new Date().toISOString().split('T')[0];
  document.getElementById('modal-add-growth').classList.remove('hidden');
}
function openAddNoteModal() { document.getElementById('modal-add-note').classList.remove('hidden'); }
function closeModal(id) { document.getElementById(id).classList.add('hidden'); }

function selectColor(c) {
  state.selectedColor = c;
  const ringMap = { purple:'ring-purple-400', pink:'ring-pink-400', blue:'ring-blue-400', green:'ring-green-400', orange:'ring-yellow-400' };
  const allRings = Object.values(ringMap);
  document.querySelectorAll('#avatar-color-picker > div').forEach(d => allRings.forEach(r => d.classList.remove(r)));
  const el = document.querySelector(`#avatar-color-picker [data-color="${c}"]`);
  if (el && ringMap[c]) el.classList.add(ringMap[c]);
}

// Close modal on overlay click
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.modal-overlay').forEach(m => {
    m.addEventListener('click', e => { if (e.target === m) m.classList.add('hidden'); });
  });
  load();
  showPage('dashboard');
});
