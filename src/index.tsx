import { Hono } from 'hono'
import { serveStatic } from 'hono/cloudflare-workers'

const app = new Hono()

app.use('/static/*', serveStatic({ root: './' }))

app.get('/', (c) => {
  return c.html(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>KidTrack - Parent Dashboard</title>
  <link rel="icon" href="/static/favicon.svg" type="image/svg+xml"/>
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css"/>
  <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
  <link href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&display=swap" rel="stylesheet"/>
  <style>
    * { font-family: 'Nunito', sans-serif; }
    body { background: #f0f4ff; }
    .sidebar { background: linear-gradient(180deg, #6c63ff 0%, #4f46e5 100%); }
    .nav-item { transition: all 0.2s; cursor: pointer; }
    .nav-item:hover, .nav-item.active { background: rgba(255,255,255,0.2); border-radius: 12px; }
    .card { background: white; border-radius: 20px; box-shadow: 0 4px 20px rgba(0,0,0,0.06); }
    .kid-card { transition: all 0.3s; cursor: pointer; border: 3px solid transparent; }
    .kid-card:hover { transform: translateY(-4px); box-shadow: 0 10px 30px rgba(108,99,255,0.2); }
    .kid-card.selected { border-color: #6c63ff; }
    .avatar-purple { background: linear-gradient(135deg, #a78bfa, #7c3aed); }
    .avatar-pink   { background: linear-gradient(135deg, #f9a8d4, #ec4899); }
    .avatar-blue   { background: linear-gradient(135deg, #93c5fd, #3b82f6); }
    .avatar-green  { background: linear-gradient(135deg, #6ee7b7, #10b981); }
    .avatar-orange { background: linear-gradient(135deg, #fcd34d, #f59e0b); }
    .grade-A { background:#d1fae5; color:#065f46; }
    .grade-B { background:#dbeafe; color:#1e40af; }
    .grade-C { background:#fef3c7; color:#92400e; }
    .grade-D { background:#fee2e2; color:#991b1b; }
    .grade-F { background:#fce7f3; color:#9d174d; }
    .progress-bar { height: 10px; border-radius: 999px; background: #e5e7eb; overflow: hidden; }
    .progress-fill { height: 100%; border-radius: 999px; transition: width 0.8s ease; }
    .modal-overlay { background: rgba(0,0,0,0.45); backdrop-filter: blur(4px); }
    ::-webkit-scrollbar { width: 6px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb { background: #c4c4c4; border-radius: 999px; }
    @keyframes slideIn { from{opacity:0;transform:translateY(20px)} to{opacity:1;transform:translateY(0)} }
    .slide-in { animation: slideIn 0.35s ease; }
    @media(max-width:768px){ .sidebar-desktop{display:none!important;} .mobile-nav{display:flex!important;} }
    @media(min-width:769px){ .mobile-nav{display:none!important;} }
  </style>
</head>
<body class="flex h-screen overflow-hidden">

<!-- SIDEBAR -->
<aside class="sidebar sidebar-desktop w-64 flex flex-col p-6 text-white shrink-0 h-screen overflow-y-auto">
  <div class="flex items-center gap-3 mb-10">
    <div class="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center text-xl">&#127891;</div>
    <div>
      <div class="font-black text-lg leading-tight">KidTrack</div>
      <div class="text-white/60 text-xs">Parent Dashboard</div>
    </div>
  </div>
  <nav class="space-y-1 flex-1">
    <div class="nav-item active px-4 py-3 flex items-center gap-3" onclick="showPage('dashboard')"><i class="fas fa-th-large w-5 text-center"></i><span>Dashboard</span></div>
    <div class="nav-item px-4 py-3 flex items-center gap-3" onclick="showPage('reports')"><i class="fas fa-file-alt w-5 text-center"></i><span>Report Cards</span></div>
    <div class="nav-item px-4 py-3 flex items-center gap-3" onclick="showPage('growth')"><i class="fas fa-chart-line w-5 text-center"></i><span>Growth Tracker</span></div>
    <div class="nav-item px-4 py-3 flex items-center gap-3" onclick="showPage('attendance')"><i class="fas fa-calendar-check w-5 text-center"></i><span>Attendance</span></div>
    <div class="nav-item px-4 py-3 flex items-center gap-3" onclick="showPage('activities')"><i class="fas fa-running w-5 text-center"></i><span>Activities</span></div>
    <div class="nav-item px-4 py-3 flex items-center gap-3" onclick="showPage('notes')"><i class="fas fa-sticky-note w-5 text-center"></i><span>Notes</span></div>
  </nav>
  <div class="mt-6 pt-6 border-t border-white/20">
    <div class="nav-item px-4 py-3 flex items-center gap-3" onclick="openAddKidModal()"><i class="fas fa-plus-circle w-5 text-center"></i><span>Add Child</span></div>
    <div class="nav-item px-4 py-3 flex items-center gap-3" onclick="showPage('settings')"><i class="fas fa-cog w-5 text-center"></i><span>Settings</span></div>
  </div>
</aside>

<!-- MAIN -->
<main class="flex-1 overflow-y-auto pb-20 md:pb-0">
  <header class="sticky top-0 z-20 bg-white/80 backdrop-blur border-b border-gray-100 px-6 py-4 flex items-center justify-between">
    <div>
      <h1 class="font-black text-xl text-gray-800" id="page-title">Dashboard</h1>
      <p class="text-gray-400 text-sm" id="page-subtitle">Welcome back, Parent &#128075;</p>
    </div>
    <div class="flex items-center gap-3">
      <button onclick="openAddKidModal()" class="hidden md:flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-xl text-sm font-bold hover:bg-indigo-700 transition">
        <i class="fas fa-plus"></i> Add Child
      </button>
      <div class="w-9 h-9 rounded-xl bg-indigo-100 flex items-center justify-center text-indigo-600"><i class="fas fa-bell"></i></div>
      <div class="w-9 h-9 rounded-full bg-gradient-to-br from-purple-400 to-indigo-600 flex items-center justify-center text-white text-sm font-bold">P</div>
    </div>
  </header>

  <div id="page-dashboard"  class="page p-6 slide-in"></div>
  <div id="page-reports"    class="page p-6 slide-in hidden"></div>
  <div id="page-growth"     class="page p-6 slide-in hidden"></div>
  <div id="page-attendance" class="page p-6 slide-in hidden"></div>
  <div id="page-activities" class="page p-6 slide-in hidden"></div>
  <div id="page-notes"      class="page p-6 slide-in hidden"></div>
  <div id="page-settings"   class="page p-6 slide-in hidden"></div>
</main>

<!-- MOBILE BOTTOM NAV -->
<nav class="mobile-nav fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-gray-200 flex justify-around py-2">
  <button onclick="showPage('dashboard')"  class="mob-nav flex flex-col items-center text-xs gap-1 px-3 py-1 text-indigo-600"><i class="fas fa-th-large text-lg"></i><span>Home</span></button>
  <button onclick="showPage('reports')"    class="mob-nav flex flex-col items-center text-xs gap-1 px-3 py-1 text-gray-400"><i class="fas fa-file-alt text-lg"></i><span>Reports</span></button>
  <button onclick="showPage('growth')"     class="mob-nav flex flex-col items-center text-xs gap-1 px-3 py-1 text-gray-400"><i class="fas fa-chart-line text-lg"></i><span>Growth</span></button>
  <button onclick="showPage('attendance')" class="mob-nav flex flex-col items-center text-xs gap-1 px-3 py-1 text-gray-400"><i class="fas fa-calendar-check text-lg"></i><span>Attend</span></button>
  <button onclick="showPage('activities')" class="mob-nav flex flex-col items-center text-xs gap-1 px-3 py-1 text-gray-400"><i class="fas fa-running text-lg"></i><span>Activities</span></button>
</nav>

<!-- ADD KID MODAL -->
<div id="modal-add-kid" class="hidden fixed inset-0 z-50 modal-overlay flex items-center justify-center p-4">
  <div class="card w-full max-w-md p-6 slide-in">
    <div class="flex items-center justify-between mb-5">
      <h2 class="font-black text-xl text-gray-800">Add New Child</h2>
      <button onclick="closeModal('modal-add-kid')" class="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center text-gray-500 hover:bg-gray-200"><i class="fas fa-times text-sm"></i></button>
    </div>
    <form id="form-add-kid" onsubmit="addKid(event)" class="space-y-4">
      <div>
        <label class="block text-sm font-bold text-gray-700 mb-1">Child Name</label>
        <input id="kid-name" type="text" required placeholder="e.g. Emma" class="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"/>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-sm font-bold text-gray-700 mb-1">Age</label>
          <input id="kid-age" type="number" required min="1" max="18" placeholder="8" class="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"/>
        </div>
        <div>
          <label class="block text-sm font-bold text-gray-700 mb-1">Grade</label>
          <input id="kid-grade-level" type="text" required placeholder="3rd Grade" class="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"/>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-sm font-bold text-gray-700 mb-1">Height (cm)</label>
          <input id="kid-height" type="number" placeholder="120" class="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"/>
        </div>
        <div>
          <label class="block text-sm font-bold text-gray-700 mb-1">Weight (kg)</label>
          <input id="kid-weight" type="number" placeholder="25" class="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"/>
        </div>
      </div>
      <div>
        <label class="block text-sm font-bold text-gray-700 mb-2">Avatar Color</label>
        <div id="avatar-color-picker" class="flex gap-3">
          <div class="avatar-purple w-9 h-9 rounded-full cursor-pointer ring-2 ring-offset-2 ring-purple-400" onclick="selectColor('purple')" data-color="purple"></div>
          <div class="avatar-pink   w-9 h-9 rounded-full cursor-pointer ring-2 ring-offset-2 ring-transparent" onclick="selectColor('pink')"   data-color="pink"></div>
          <div class="avatar-blue   w-9 h-9 rounded-full cursor-pointer ring-2 ring-offset-2 ring-transparent" onclick="selectColor('blue')"   data-color="blue"></div>
          <div class="avatar-green  w-9 h-9 rounded-full cursor-pointer ring-2 ring-offset-2 ring-transparent" onclick="selectColor('green')"  data-color="green"></div>
          <div class="avatar-orange w-9 h-9 rounded-full cursor-pointer ring-2 ring-offset-2 ring-transparent" onclick="selectColor('orange')" data-color="orange"></div>
        </div>
      </div>
      <button type="submit" class="w-full bg-indigo-600 text-white font-bold py-3 rounded-xl hover:bg-indigo-700 transition">Add Child &#127881;</button>
    </form>
  </div>
</div>

<!-- ADD SUBJECT MODAL -->
<div id="modal-add-subject" class="hidden fixed inset-0 z-50 modal-overlay flex items-center justify-center p-4">
  <div class="card w-full max-w-sm p-6 slide-in">
    <div class="flex items-center justify-between mb-5">
      <h2 class="font-black text-xl text-gray-800">Add Subject Grade</h2>
      <button onclick="closeModal('modal-add-subject')" class="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center text-gray-500 hover:bg-gray-200"><i class="fas fa-times text-sm"></i></button>
    </div>
    <form id="form-add-subject" onsubmit="addSubject(event)" class="space-y-4">
      <div>
        <label class="block text-sm font-bold text-gray-700 mb-1">Subject</label>
        <input id="sub-name" type="text" required placeholder="e.g. Mathematics" class="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"/>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-sm font-bold text-gray-700 mb-1">Score (%)</label>
          <input id="sub-score" type="number" required min="0" max="100" placeholder="85" class="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"/>
        </div>
        <div>
          <label class="block text-sm font-bold text-gray-700 mb-1">Term</label>
          <select id="sub-term" class="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400">
            <option>Term 1</option><option>Term 2</option><option>Term 3</option><option>Final</option>
          </select>
        </div>
      </div>
      <div>
        <label class="block text-sm font-bold text-gray-700 mb-1">Teacher Comment</label>
        <input id="sub-comment" type="text" placeholder="Great performance!" class="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"/>
      </div>
      <button type="submit" class="w-full bg-indigo-600 text-white font-bold py-3 rounded-xl hover:bg-indigo-700 transition">Add Grade</button>
    </form>
  </div>
</div>

<!-- ADD GROWTH MODAL -->
<div id="modal-add-growth" class="hidden fixed inset-0 z-50 modal-overlay flex items-center justify-center p-4">
  <div class="card w-full max-w-sm p-6 slide-in">
    <div class="flex items-center justify-between mb-5">
      <h2 class="font-black text-xl text-gray-800">Log Growth Entry</h2>
      <button onclick="closeModal('modal-add-growth')" class="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center text-gray-500 hover:bg-gray-200"><i class="fas fa-times text-sm"></i></button>
    </div>
    <form id="form-add-growth" onsubmit="addGrowth(event)" class="space-y-4">
      <div>
        <label class="block text-sm font-bold text-gray-700 mb-1">Date</label>
        <input id="growth-date" type="date" required class="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"/>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-sm font-bold text-gray-700 mb-1">Height (cm)</label>
          <input id="growth-height" type="number" step="0.1" required placeholder="120" class="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"/>
        </div>
        <div>
          <label class="block text-sm font-bold text-gray-700 mb-1">Weight (kg)</label>
          <input id="growth-weight" type="number" step="0.1" required placeholder="25" class="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"/>
        </div>
      </div>
      <div>
        <label class="block text-sm font-bold text-gray-700 mb-1">Notes</label>
        <input id="growth-note" type="text" placeholder="Annual check-up" class="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"/>
      </div>
      <button type="submit" class="w-full bg-green-600 text-white font-bold py-3 rounded-xl hover:bg-green-700 transition">Save Entry</button>
    </form>
  </div>
</div>

<!-- ADD NOTE MODAL -->
<div id="modal-add-note" class="hidden fixed inset-0 z-50 modal-overlay flex items-center justify-center p-4">
  <div class="card w-full max-w-sm p-6 slide-in">
    <div class="flex items-center justify-between mb-5">
      <h2 class="font-black text-xl text-gray-800">Add Note</h2>
      <button onclick="closeModal('modal-add-note')" class="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center text-gray-500 hover:bg-gray-200"><i class="fas fa-times text-sm"></i></button>
    </div>
    <form id="form-add-note" onsubmit="addNote(event)" class="space-y-4">
      <div>
        <label class="block text-sm font-bold text-gray-700 mb-1">Title</label>
        <input id="note-title" type="text" required placeholder="Note title" class="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"/>
      </div>
      <div>
        <label class="block text-sm font-bold text-gray-700 mb-1">Note</label>
        <textarea id="note-body" rows="3" required placeholder="Write your note here..." class="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 resize-none"></textarea>
      </div>
      <div>
        <label class="block text-sm font-bold text-gray-700 mb-1">Category</label>
        <select id="note-cat" class="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400">
          <option>Academic</option><option>Health</option><option>Behavior</option><option>General</option>
        </select>
      </div>
      <button type="submit" class="w-full bg-yellow-500 text-white font-bold py-3 rounded-xl hover:bg-yellow-600 transition">Save Note</button>
    </form>
  </div>
</div>

<script src="/static/app.js"></script>
</body>
</html>`)
})

export default app
