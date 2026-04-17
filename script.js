/* ===========================
   LIFEOS – MAIN SCRIPT
   =========================== */

// ========== DATA STORE ==========
let store = {
  user: null,
  xp: 0,
  level: 1,
  streak: 0,
  bestStreak: 0,
  lastActiveDate: null,
  tasks: [],
  studySessions: [],
  workouts: [],
  goals: [],
  pomoDone: 0,
  pomoTotalMinutes: 0,
  weights: [],
};

const RANKS = [
  'Novice', 'Apprentice', 'Learner', 'Explorer', 'Achiever',
  'Warrior', 'Champion', 'Master', 'Grandmaster', 'Legend',
  'Mythic', 'Transcendent', 'Immortal', 'Sovereign', 'Cosmic'
];

const XP_PER_LEVEL = 100;
const PRIORITY_XP = { low: 5, medium: 10, high: 20 };

// ========== PERSISTENCE ==========
function saveData() {
  localStorage.setItem('lifeos_store', JSON.stringify(store));
}

function loadData() {
  const raw = localStorage.getItem('lifeos_store');
  if (raw) {
    try {
      store = { ...store, ...JSON.parse(raw) };
    } catch (e) {}
  }
}

// ========== INIT ==========
document.addEventListener('DOMContentLoaded', () => {
  loadData();
  checkMidnightReset();

  if (!store.user) {
    document.getElementById('onboarding').classList.remove('hidden');
    document.getElementById('usernameInput').focus();
    document.getElementById('usernameInput').addEventListener('keydown', e => {
      if (e.key === 'Enter') startApp();
    });
    document.getElementById('startBtn').addEventListener('click', startApp);
  } else {
    launchApp();
  }
});

function startApp() {
  const name = document.getElementById('usernameInput').value.trim();
  if (!name) { showToast('⚠️ Please enter your name', 'warn'); return; }
  store.user = name;
  store.lastActiveDate = todayStr();
  saveData();
  document.getElementById('onboarding').classList.add('hidden');
  launchApp();
}

function launchApp() {
  document.getElementById('app').classList.remove('hidden');
  updateStreak();
  renderAll();
  initNavigation();
  updateDateBadge();
}

// ========== STREAK ==========
function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

function updateStreak() {
  const today = todayStr();
  if (!store.lastActiveDate) {
    store.lastActiveDate = today;
    store.streak = 1;
    saveData();
    return;
  }

  const last = new Date(store.lastActiveDate);
  const now = new Date(today);
  const diff = Math.round((now - last) / (1000 * 60 * 60 * 24));

  if (diff === 0) return; // Same day
  if (diff === 1) {
    store.streak++;
  } else {
    store.streak = 1;
  }

  store.lastActiveDate = today;
  if (store.streak > store.bestStreak) store.bestStreak = store.streak;
  saveData();
}

function checkMidnightReset() {
  const today = todayStr();
  if (store.lastActiveDate && store.lastActiveDate !== today) {
    // Reset daily task done status tracked per day
    // Tasks stay but daily progress recalculates from today
  }
}

// ========== RENDER ALL ==========
function renderAll() {
  renderSidebar();
  renderDashboard();
  renderTasks();
  renderStudy();
  renderFitness();
  renderGoals();
  renderPomoStats();
}

function renderSidebar() {
  const u = store.user || 'User';
  document.getElementById('sidebarAvatar').textContent = u[0].toUpperCase();
  document.getElementById('sidebarName').textContent = u;

  const lvl = store.level;
  const rank = RANKS[Math.min(lvl - 1, RANKS.length - 1)];
  document.getElementById('sidebarLevel').textContent = `Level ${lvl} · ${rank}`;

  const xpInLevel = store.xp % XP_PER_LEVEL;
  const pct = (xpInLevel / XP_PER_LEVEL) * 100;
  document.getElementById('xpMiniFill').style.width = pct + '%';
  document.getElementById('xpMiniLabel').textContent = `${xpInLevel} / ${XP_PER_LEVEL} XP`;

  // Task badge
  const pending = store.tasks.filter(t => !t.done).length;
  document.getElementById('taskBadge').textContent = pending;
}

function renderDashboard() {
  const u = store.user || 'User';
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  document.getElementById('dashGreeting').textContent = `${greet}, ${u} 👋`;

  // Streak
  document.getElementById('streakCount').textContent = store.streak;

  // Stats
  document.getElementById('statXP').textContent = store.xp;
  document.getElementById('statLevel').textContent = store.level;
  document.getElementById('statTasksDone').textContent = store.tasks.filter(t => t.done).length;
  document.getElementById('statStreak').textContent = store.bestStreak;

  // Daily Progress
  const today = todayStr();
  const todayTasks = store.tasks.filter(t => t.date === today);
  const doneTasks = todayTasks.filter(t => t.done).length;
  const totalTasks = todayTasks.length;
  const pct = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;
  document.getElementById('dpFill').style.width = pct + '%';
  document.getElementById('dpPercent').textContent = pct + '%';
  document.getElementById('dpMeta').textContent = `${doneTasks} of ${totalTasks} tasks completed today`;

  // Level bar
  const xpInLevel = store.xp % XP_PER_LEVEL;
  const lvlPct = (xpInLevel / XP_PER_LEVEL) * 100;
  document.getElementById('levelFillDash').style.width = lvlPct + '%';
  const rank = RANKS[Math.min(store.level - 1, RANKS.length - 1)];
  document.getElementById('levelTagDash').textContent = rank;
  document.getElementById('levelXPDash').textContent = `${xpInLevel} / ${XP_PER_LEVEL} XP to next level`;

  // Dash task list
  const dashTasks = document.getElementById('dashTasks');
  const recent = store.tasks.slice(-5).reverse();
  if (recent.length === 0) {
    dashTasks.innerHTML = '<div class="empty-state">No tasks yet. Add some!</div>';
  } else {
    dashTasks.innerHTML = recent.map(t => `
      <div class="dash-task-item ${t.done ? 'done' : ''}">
        <div class="dash-dot"></div>
        <span>${escHtml(t.text)}</span>
      </div>
    `).join('');
  }

  // Dash study
  const dashStudy = document.getElementById('dashStudy');
  const recentStudy = store.studySessions.slice(-3).reverse();
  if (recentStudy.length === 0) {
    dashStudy.innerHTML = '<div class="empty-state">No study sessions yet.</div>';
  } else {
    dashStudy.innerHTML = recentStudy.map(s => `
      <div class="dash-task-item">
        <div class="dash-dot" style="background:var(--accent2)"></div>
        <span>${escHtml(s.subject)} — ${s.minutes}m</span>
      </div>
    `).join('');
  }

  // Dash fitness
  const dashFitness = document.getElementById('dashFitness');
  const recentFit = store.workouts.slice(-3).reverse();
  if (recentFit.length === 0) {
    dashFitness.innerHTML = '<div class="empty-state">No workouts logged.</div>';
  } else {
    dashFitness.innerHTML = recentFit.map(w => `
      <div class="dash-task-item">
        <div class="dash-dot" style="background:var(--accent3)"></div>
        <span>${escHtml(w.name)} — ${w.duration}m</span>
      </div>
    `).join('');
  }

  // Dash goals
  const dashGoals = document.getElementById('dashGoals');
  const activeGoals = store.goals.slice(0, 3);
  if (activeGoals.length === 0) {
    dashGoals.innerHTML = '<div class="empty-state">No goals set.</div>';
  } else {
    dashGoals.innerHTML = activeGoals.map(g => {
      const pct = Math.min(Math.round((g.current / g.target) * 100), 100);
      return `
        <div class="dash-task-item">
          <div class="dash-dot" style="background:var(--accent-gold)"></div>
          <span>${escHtml(g.title)}</span>
          <span style="margin-left:auto;font-size:11px;color:var(--accent-gold)">${pct}%</span>
        </div>
      `;
    }).join('');
  }
}

// ========== XP SYSTEM ==========
function addXP(amount) {
  const prevLevel = store.level;
  store.xp += amount;
  store.level = Math.floor(store.xp / XP_PER_LEVEL) + 1;

  saveData();
  renderSidebar();
  renderDashboard();

  showToast(`✦ +${amount} XP earned!`);

  if (store.level > prevLevel) {
    showLevelUp();
  }
}

function showLevelUp() {
  const rank = RANKS[Math.min(store.level - 1, RANKS.length - 1)];
  document.getElementById('levelUpSub').textContent = `You reached Level ${store.level}!`;
  document.getElementById('levelUpRank').textContent = rank;
  document.getElementById('levelUpModal').classList.remove('hidden');
}

function closeLevelUp() {
  document.getElementById('levelUpModal').classList.add('hidden');
}

// ========== TASKS ==========
let taskFilter = 'all';

function addTask() {
  const text = document.getElementById('taskInput').value.trim();
  const priority = document.getElementById('taskPriority').value;
  if (!text) { showToast('⚠️ Task text is required', 'warn'); return; }

  const task = {
    id: Date.now(),
    text,
    priority,
    done: false,
    date: todayStr(),
    xp: PRIORITY_XP[priority],
  };

  store.tasks.push(task);
  saveData();
  document.getElementById('taskInput').value = '';

  renderTasks();
  renderDashboard();
  renderSidebar();
  showToast('✓ Task added!');
}

function completeTask(id) {
  const task = store.tasks.find(t => t.id === id);
  if (!task) return;

  if (!task.done) {
    task.done = true;
    saveData();
    addXP(task.xp);
    showToast(`🎯 Task done! +${task.xp} XP`);
  } else {
    task.done = false;
    store.xp = Math.max(0, store.xp - task.xp);
    store.level = Math.floor(store.xp / XP_PER_LEVEL) + 1;
    saveData();
    showToast('↩ Task marked undone');
  }

  renderTasks();
  renderDashboard();
  renderSidebar();
}

function deleteTask(id) {
  store.tasks = store.tasks.filter(t => t.id !== id);
  saveData();
  renderTasks();
  renderDashboard();
  renderSidebar();
  showToast('🗑 Task deleted');
}

function filterTasks(type, btn) {
  taskFilter = type;
  document.querySelectorAll('.filter-tab').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderTasks();
}

function renderTasks() {
  const list = document.getElementById('taskList');
  let tasks = [...store.tasks].reverse();

  if (taskFilter === 'pending') tasks = tasks.filter(t => !t.done);
  if (taskFilter === 'done') tasks = tasks.filter(t => t.done);

  if (tasks.length === 0) {
    list.innerHTML = '<div class="empty-state" style="padding:40px;text-align:center;color:var(--text-muted)">No tasks here yet. Stay disciplined! 💪</div>';
    return;
  }

  list.innerHTML = tasks.map(t => `
    <div class="task-item ${t.done ? 'completed' : ''}" id="task-${t.id}">
      <div class="task-check ${t.done ? 'checked' : ''}" onclick="completeTask(${t.id})">
        ${t.done ? '✓' : ''}
      </div>
      <div class="task-text">${escHtml(t.text)}</div>
      <span class="task-priority priority-${t.priority}">${t.priority}</span>
      <span class="task-xp">+${t.xp} XP</span>
      <button class="task-delete" onclick="deleteTask(${t.id})">✕</button>
    </div>
  `).join('');
}

// ========== STUDY ==========
function addStudySession() {
  const subject = document.getElementById('studySubject').value.trim();
  const minutes = parseInt(document.getElementById('studyMinutes').value);
  const notes = document.getElementById('studyNotes').value.trim();

  if (!subject) { showToast('⚠️ Subject is required', 'warn'); return; }
  if (!minutes || minutes < 1) { showToast('⚠️ Enter valid minutes', 'warn'); return; }

  const session = {
    id: Date.now(),
    subject,
    minutes,
    notes,
    date: todayStr(),
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  };

  store.studySessions.push(session);
  saveData();

  document.getElementById('studySubject').value = '';
  document.getElementById('studyMinutes').value = '';
  document.getElementById('studyNotes').value = '';

  addXP(15);
  renderStudy();
  renderDashboard();
  showToast(`📚 Study session logged! +15 XP`);
}

function deleteStudySession(id) {
  store.studySessions = store.studySessions.filter(s => s.id !== id);
  saveData();
  renderStudy();
  renderDashboard();
}

function renderStudy() {
  const list = document.getElementById('studyList');
  const sessions = [...store.studySessions].reverse();

  // Stats
  const totalMins = store.studySessions.reduce((a, s) => a + s.minutes, 0);
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  document.getElementById('totalStudyTime').textContent = `${hrs}h ${mins}m`;
  document.getElementById('studySessionCount').textContent = store.studySessions.length;

  const today = todayStr();
  const todayMins = store.studySessions.filter(s => s.date === today).reduce((a, s) => a + s.minutes, 0);
  document.getElementById('todayStudyTime').textContent = `${todayMins}m`;

  if (sessions.length === 0) {
    list.innerHTML = '<div class="empty-state" style="padding:40px;text-align:center;color:var(--text-muted)">No study sessions logged yet. Start learning! 📚</div>';
    return;
  }

  list.innerHTML = sessions.map(s => `
    <div class="study-item">
      <div style="flex:1">
        <div class="study-subject">${escHtml(s.subject)}</div>
        ${s.notes ? `<div class="study-notes">${escHtml(s.notes)}</div>` : ''}
        <div class="study-date">${s.date} · ${s.time || ''}</div>
      </div>
      <div class="study-time">${s.minutes}m</div>
      <button class="item-delete" onclick="deleteStudySession(${s.id})">✕</button>
    </div>
  `).join('');
}

// ========== FITNESS ==========
const WORKOUT_ICONS = {
  strength: '💪',
  cardio: '🏃',
  flexibility: '🧘',
  sport: '⚽',
};

function addWorkout() {
  const name = document.getElementById('workoutName').value.trim();
  const duration = parseInt(document.getElementById('workoutDuration').value);
  const type = document.getElementById('workoutType').value;

  if (!name) { showToast('⚠️ Workout name required', 'warn'); return; }
  if (!duration || duration < 1) { showToast('⚠️ Enter valid duration', 'warn'); return; }

  const workout = {
    id: Date.now(),
    name,
    duration,
    type,
    date: todayStr(),
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  };

  store.workouts.push(workout);
  saveData();

  document.getElementById('workoutName').value = '';
  document.getElementById('workoutDuration').value = '';

  addXP(20);
  renderFitness();
  renderDashboard();
  showToast(`💪 Workout logged! +20 XP`);
}

function deleteWorkout(id) {
  store.workouts = store.workouts.filter(w => w.id !== id);
  saveData();
  renderFitness();
  renderDashboard();
}

function logWeight() {
  const w = parseFloat(document.getElementById('weightInput').value);
  if (!w || w < 20 || w > 300) { showToast('⚠️ Enter valid weight (20–300 kg)', 'warn'); return; }

  store.weights.push({ weight: w, date: todayStr() });
  saveData();
  document.getElementById('weightInput').value = '';
  renderFitness();
  showToast(`⚖️ Weight logged: ${w} kg`);
}

function renderFitness() {
  const list = document.getElementById('fitnessList');
  const workouts = [...store.workouts].reverse();

  const totalMins = store.workouts.reduce((a, w) => a + w.duration, 0);
  document.getElementById('totalWorkouts').textContent = store.workouts.length;
  document.getElementById('totalWorkoutTime').textContent = Math.round(totalMins / 60 * 10) / 10 + 'h';

  const latestWeight = store.weights.length > 0 ? store.weights[store.weights.length - 1].weight + ' kg' : '--';
  document.getElementById('currentWeight').textContent = latestWeight;

  if (workouts.length === 0) {
    list.innerHTML = '<div class="empty-state" style="padding:40px;text-align:center;color:var(--text-muted)">No workouts yet. Get moving! 🏃</div>';
    return;
  }

  list.innerHTML = workouts.map(w => `
    <div class="workout-item">
      <div class="workout-icon type-${w.type}">${WORKOUT_ICONS[w.type] || '🏋️'}</div>
      <div class="workout-info">
        <div class="workout-name">${escHtml(w.name)}</div>
        <div class="workout-meta">${w.date} · ${w.time || ''} · ${w.duration} min</div>
      </div>
      <span class="workout-type-badge" style="background:rgba(99,130,255,0.08);color:var(--accent);border:1px solid rgba(99,130,255,0.15);font-size:11px;padding:3px 10px;border-radius:20px;">${w.type}</span>
      <button class="item-delete" onclick="deleteWorkout(${w.id})">✕</button>
    </div>
  `).join('');
}

// ========== GOALS ==========
function addGoal() {
  const title = document.getElementById('goalTitle').value.trim();
  const desc = document.getElementById('goalDesc').value.trim();
  const target = parseInt(document.getElementById('goalTarget').value);
  const unit = document.getElementById('goalUnit').value.trim() || 'units';

  if (!title) { showToast('⚠️ Goal title required', 'warn'); return; }
  if (!target || target < 1) { showToast('⚠️ Set a valid target', 'warn'); return; }

  const goal = {
    id: Date.now(),
    title,
    desc,
    target,
    unit,
    current: 0,
    date: todayStr(),
  };

  store.goals.push(goal);
  saveData();

  document.getElementById('goalTitle').value = '';
  document.getElementById('goalDesc').value = '';
  document.getElementById('goalTarget').value = '';
  document.getElementById('goalUnit').value = '';

  renderGoals();
  renderDashboard();
  showToast('🎯 Goal created!');
}

function updateGoalProgress(id, val) {
  const goal = store.goals.find(g => g.id === id);
  if (!goal) return;
  const num = parseFloat(val);
  if (isNaN(num) || num < 0) return;
  goal.current = Math.min(num, goal.target);
  saveData();
  renderGoals();
  renderDashboard();
  if (goal.current >= goal.target) {
    addXP(50);
    showToast(`🏆 Goal "${goal.title}" completed! +50 XP`);
  }
}

function deleteGoal(id) {
  store.goals = store.goals.filter(g => g.id !== id);
  saveData();
  renderGoals();
  renderDashboard();
}

function renderGoals() {
  const list = document.getElementById('goalList');

  if (store.goals.length === 0) {
    list.innerHTML = '<div class="empty-state" style="padding:40px;text-align:center;color:var(--text-muted)">No goals yet. Dream bigger! 🎯</div>';
    return;
  }

  list.innerHTML = store.goals.map(g => {
    const pct = Math.min(Math.round((g.current / g.target) * 100), 100);
    const completed = pct >= 100;
    return `
      <div class="goal-card" style="${completed ? 'border-color:rgba(52,211,153,0.3)' : ''}">
        <div class="goal-header">
          <div class="goal-title">${escHtml(g.title)} ${completed ? '✅' : ''}</div>
          <button class="item-delete" onclick="deleteGoal(${g.id})">✕</button>
        </div>
        ${g.desc ? `<div class="goal-desc">${escHtml(g.desc)}</div>` : ''}
        <div class="goal-value-row">${g.current} / ${g.target} ${escHtml(g.unit)}</div>
        <div class="goal-progress-row">
          <div class="goal-bar"><div class="goal-fill" style="width:${pct}%"></div></div>
          <span class="goal-pct">${pct}%</span>
        </div>
        <div class="goal-counter">
          <input type="number" id="goalInput-${g.id}" class="num-input" style="width:90px;padding:7px 10px" value="${g.current}" min="0" max="${g.target}" placeholder="Progress">
          <button class="goal-update-btn" onclick="updateGoalProgress(${g.id}, document.getElementById('goalInput-${g.id}').value)">Update</button>
        </div>
      </div>
    `;
  }).join('');
}

// ========== POMODORO ==========
let pomoState = {
  mode: 'focus',
  durations: { focus: 25, short: 5, long: 15 },
  timeLeft: 25 * 60,
  totalTime: 25 * 60,
  running: false,
  interval: null,
  sessionCount: 0,
};

function setPomoMode(mode, btn) {
  if (pomoState.running) return;
  pomoState.mode = mode;
  pomoState.timeLeft = pomoState.durations[mode] * 60;
  pomoState.totalTime = pomoState.timeLeft;

  document.querySelectorAll('.pomo-tab').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');

  const labels = { focus: 'FOCUS', short: 'SHORT BREAK', long: 'LONG BREAK' };
  document.getElementById('pomoMode').textContent = labels[mode];
  updatePomoDisplay();
  updatePomoRing();
}

function togglePomodoro() {
  if (pomoState.running) {
    pausePomodoro();
  } else {
    startPomodoro();
  }
}

function startPomodoro() {
  pomoState.running = true;
  document.getElementById('pomoBtn').textContent = '⏸ Pause';

  pomoState.interval = setInterval(() => {
    pomoState.timeLeft--;
    updatePomoDisplay();
    updatePomoRing();

    if (pomoState.timeLeft <= 0) {
      clearInterval(pomoState.interval);
      pomoState.running = false;
      document.getElementById('pomoBtn').textContent = '▶ Start';

      if (pomoState.mode === 'focus') {
        pomoState.sessionCount++;
        const mins = pomoState.durations['focus'];
        store.pomoDone++;
        store.pomoTotalMinutes = (store.pomoTotalMinutes || 0) + mins;
        saveData();
        addXP(25);
        renderPomoStats();
        showToast(`⏱ Focus session done! +25 XP`);
        document.getElementById('pomoSession').textContent = `Session ${pomoState.sessionCount + 1}`;
      } else {
        showToast('☕ Break time over! Ready to focus.');
      }

      // Auto reset
      pomoState.timeLeft = pomoState.totalTime;
      updatePomoDisplay();
      updatePomoRing();
    }
  }, 1000);
}

function pausePomodoro() {
  clearInterval(pomoState.interval);
  pomoState.running = false;
  document.getElementById('pomoBtn').textContent = '▶ Resume';
}

function resetPomodoro() {
  clearInterval(pomoState.interval);
  pomoState.running = false;
  pomoState.timeLeft = pomoState.totalTime;
  document.getElementById('pomoBtn').textContent = '▶ Start';
  updatePomoDisplay();
  updatePomoRing();
}

function updatePomoDisplay() {
  const m = Math.floor(pomoState.timeLeft / 60).toString().padStart(2, '0');
  const s = (pomoState.timeLeft % 60).toString().padStart(2, '0');
  document.getElementById('pomoTime').textContent = `${m}:${s}`;
}

function updatePomoRing() {
  const circumference = 2 * Math.PI * 88; // r=88
  const progress = pomoState.timeLeft / pomoState.totalTime;
  const offset = circumference * (1 - progress);
  document.getElementById('pomoCircle').style.strokeDashoffset = offset;
  document.getElementById('pomoCircle').style.strokeDasharray = circumference;
}

function renderPomoStats() {
  document.getElementById('pomoDone').textContent = store.pomoDone || 0;
  const pm = store.pomoTotalMinutes || 0;
  document.getElementById('pomoTotalTime').textContent = pm >= 60 ? `${Math.floor(pm/60)}h ${pm%60}m` : `${pm}m`;
}

// ========== AI COACH ==========
const coachRules = [
  {
    keywords: ['lazy', 'unmotivated', 'don\'t want', 'cant', "can't", 'tired'],
    response: `I hear you. Even legends have off days — but here's the truth: **action creates motivation**, not the other way around.
    

Here's your micro-plan for the next 30 minutes:
1. 🚶 Get up and drink a glass of water
2. ✅ Open your task list and do ONE small task
3. 📵 Put your phone on silent for 25 minutes
4. 🎯 Start the Pomodoro timer — just one session

*You don't have to feel motivated to start. You just have to start.*`,
  },
  {
    keywords: ['make my plan', 'plan', 'schedule', 'what should i do'],
    response: `**Here's your optimized daily blueprint:**

🌅 **Morning (6–9 AM)**
— Wake up, hydrate, no phone for 30 mins
— 20-min workout or walk
— Review your top 3 tasks for the day

⚡ **Deep Work Block (9 AM–12 PM)**
— Focus mode: 2–3 Pomodoro sessions
— Tackle your highest-priority task first

🍱 **Afternoon (12–3 PM)**
— Lunch + rest
— Study session (log it here for XP!)
— Handle medium-priority tasks

🌆 **Evening (6–9 PM)**
— Fitness or active recovery
— Review goals progress
— Plan tomorrow's top 3 tasks

🌙 **Wind Down (9–10 PM)**
— No screens 30 mins before bed
— Reflect on wins of the day

*Consistency over perfection. Every day counts!* 🔥`,
  },
  {
    keywords: ['motivate', 'motivation', 'inspire', 'push me'],
    response: `**"You are one decision away from a completely different life."**

The version of you 1 year from now will either thank you or wonder why you stopped. 

Look at what you've already built in LifeOS — every task completed, every workout logged, every study minute tracked. That's REAL progress.

Here's what separates the top 1%:
⚡ They do the work even when they don't feel like it
📈 They track everything so nothing stays invisible
🎯 They focus on systems, not just goals

**Your next action: Open Tasks, pick one thing, do it NOW.** The XP is waiting. 💪`,
  },
  {
    keywords: ['how am i doing', 'progress', 'stats', 'review'],
    response: null, // dynamic
    dynamic: true,
    type: 'stats',
  },
  {
    keywords: ['focus', 'concentrate', 'distracted', 'attention'],
    response: `**Your Focus Protocol:**

The #1 enemy of focus is your environment. Let's fix it:

1. 📵 **Digital:** Phone on DND, close all tabs except what you need
2. 🎧 **Audio:** Use brown noise, lo-fi, or complete silence
3. ⏱ **Time block:** Use the Pomodoro timer (25 min work, 5 min rest)
4. ✍️ **Clarity:** Write ONE sentence: "Right now I am working on..."
5. 🌡️ **Environment:** Cool room, good lighting, no clutter

*Start your timer now → Go to Focus section.*

Deep focus is a skill. The more you train it, the sharper it gets. 🧠`,
  },
  {
    keywords: ['workout', 'exercise', 'training', 'gym'],
    response: `**Quick Home Workout — No Equipment:**

🔥 **Warm Up (5 min)**
— Jumping jacks × 30, High knees × 30, Arm circles

💪 **Main Circuit (3 rounds)**
— Push-ups × 20
— Squats × 25
— Plank hold × 45 sec
— Lunges × 20 (each leg)
— Burpees × 10

🧘 **Cool Down (5 min)**
— Stretching + deep breathing

**Log this in Fitness when done for +20 XP!**

*Consistency is king. A 20-min workout done beats a 2-hour workout planned.* 💪`,
  },
  {
    keywords: ['stress', 'anxious', 'anxiety', 'overwhelmed'],
    response: `I hear you — feeling overwhelmed is your brain's signal that it has too much unprocessed input.

**Immediate relief (do this now):**
1. 🫁 **Box breathing:** Inhale 4s → Hold 4s → Exhale 4s → Hold 4s (repeat 4x)
2. 📝 **Brain dump:** Open notes and write EVERYTHING that's on your mind
3. 🎯 **Pick ONE:** From that list, identify the single most important thing
4. ⏱ **Time-box it:** Give it 25 focused minutes in Pomodoro mode

*Stress comes from avoidance. Action is the antidote.*

You've got this. One step at a time. 🌱`,
  },
  {
    keywords: ['sleep', 'tired', 'rest', 'recovery'],
    response: `**Sleep is your #1 performance multiplier.** No workout, no diet, no hack beats quality sleep.

**Tonight's sleep protocol:**
🌙 Set a consistent bedtime (tonight!)
📵 No screens 30–60 min before bed
🌡️ Cool room (18–20°C / 65–68°F)
📖 Reading > scrolling
🫁 Try 4-7-8 breathing to fall asleep faster: Inhale 4s, Hold 7s, Exhale 8s

**Tomorrow you'll wake up:**
— With better focus, mood, and willpower
— Ready to crush your tasks
— Actually making progress on your goals

*Rest isn't laziness. It's when your gains happen.* 😴✨`,
  },
];

function sendCoachMessage() {
  const input = document.getElementById('coachInput');
  const msg = input.value.trim();
  if (!msg) return;
  input.value = '';
  coachAddMessage(msg, 'user');
  setTimeout(() => coachRespond(msg), 800);
}

function coachSuggest(text) {
  document.getElementById('coachInput').value = text;
  sendCoachMessage();
}

function coachAddMessage(text, sender) {
  const container = document.getElementById('coachMessages');

  if (sender === 'user') {
    const initials = (store.user || 'U')[0].toUpperCase();
    const div = document.createElement('div');
    div.className = 'coach-msg user';
    div.innerHTML = `
      <div class="msg-bubble">${escHtml(text)}</div>
      <div class="user-msg-avatar">${initials}</div>
    `;
    container.appendChild(div);
  } else {
    const div = document.createElement('div');
    div.className = 'coach-msg bot';
    div.innerHTML = `
      <div class="bot-avatar">⬡</div>
      <div class="msg-bubble">${formatCoachText(text)}</div>
    `;
    container.appendChild(div);
  }

  container.scrollTop = container.scrollHeight;
}

function coachTyping() {
  const container = document.getElementById('coachMessages');
  const div = document.createElement('div');
  div.className = 'coach-msg bot';
  div.id = 'typingIndicator';
  div.innerHTML = `
    <div class="bot-avatar">⬡</div>
    <div class="msg-bubble">
      <div class="typing-indicator">
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
      </div>
    </div>
  `;
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
}

function removeTyping() {
  const t = document.getElementById('typingIndicator');
  if (t) t.remove();
}

function coachRespond(msg) {
  coachTyping();
  const lower = msg.toLowerCase();

  let response = null;

  for (const rule of coachRules) {
    if (rule.keywords.some(k => lower.includes(k))) {
      if (rule.dynamic && rule.type === 'stats') {
        response = generateStatsResponse();
      } else {
        response = rule.response;
      }
      break;
    }
  }

  if (!response) {
    response = generateDefaultResponse(msg);
  }

  setTimeout(() => {
    removeTyping();
    coachAddMessage(response, 'bot');
  }, 1200);
}

function generateStatsResponse() {
  const tasks = store.tasks.length;
  const done = store.tasks.filter(t => t.done).length;
  const study = store.studySessions.reduce((a, s) => a + s.minutes, 0);
  const workouts = store.workouts.length;
  const rank = RANKS[Math.min(store.level - 1, RANKS.length - 1)];

  return `**📊 Your LifeOS Report:**

🏆 **Level ${store.level}** — ${rank}
⚡ **${store.xp} Total XP** earned
🔥 **${store.streak}-day streak**

✅ Tasks: ${done}/${tasks} completed
📚 Study: ${Math.floor(study/60)}h ${study%60}m logged
💪 Workouts: ${workouts} sessions

${store.xp < 100 ? '**Getting started — keep going! Every point counts.** 🌱' :
  store.xp < 500 ? '**Great momentum! You\'re building real habits.** ⚡' :
  store.xp < 1000 ? '**Impressive consistency! You\'re in the top tier.** 🔥' :
  '**LEGENDARY. You\'re a LifeOS master. Keep dominating!** 👑'}

*What do you want to work on next?*`;
}

function generateDefaultResponse(msg) {
  const responses = [
    `Interesting question! Here's my take: focus on what you can control right now. Pick ONE task, start the Pomodoro timer, and give it 25 uninterrupted minutes. Small, consistent actions beat big sporadic bursts every time. 🎯`,
    `Great that you're thinking about this! The key is to break it down into the smallest possible action. What's the very first step you could take in the next 5 minutes? Log it as a task and tackle it. 💪`,
    `Here's a powerful reframe: instead of asking "how do I do X?", ask "what's stopping me from doing X?" — then tackle that blocker first. You've got the tools right here in LifeOS to track and crush it. 🔥`,
    `The best time to start is always now. Add this as a goal, break it into tasks, and start earning XP. Before you know it, you'll have built real momentum. You've got this! ✦`,
    `Everything starts with clarity. Write it down as a task, give it a priority, and start with just ONE focused Pomodoro session. Clarity → Action → Results. Let's go! 🚀`,
  ];
  return responses[Math.floor(Math.random() * responses.length)];
}

function formatCoachText(text) {
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/\n/g, '<br>')
    .replace(/— /g, '&mdash; ');
}

// ========== NAVIGATION ==========
function initNavigation() {
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', () => {
      const section = item.dataset.section;
      showSection(section);
      // Close mobile sidebar
      document.getElementById('sidebar').classList.remove('open');
    });
  });

  document.getElementById('hamburger').addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('open');
  });

  // Close sidebar on outside click
  document.addEventListener('click', (e) => {
    const sidebar = document.getElementById('sidebar');
    const hamburger = document.getElementById('hamburger');
    if (sidebar.classList.contains('open') && !sidebar.contains(e.target) && e.target !== hamburger) {
      sidebar.classList.remove('open');
    }
  });

  // Level up modal outside click
  document.getElementById('levelUpModal').addEventListener('click', (e) => {
    if (e.target === document.getElementById('levelUpModal')) closeLevelUp();
  });
}

function showSection(name) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  const section = document.getElementById(`section-${name}`);
  if (section) section.classList.add('active');

  const navItem = document.querySelector(`[data-section="${name}"]`);
  if (navItem) navItem.classList.add('active');

  // Refresh on show
  if (name === 'dashboard') renderDashboard();
  if (name === 'tasks') renderTasks();
  if (name === 'study') renderStudy();
  if (name === 'fitness') renderFitness();
  if (name === 'goals') renderGoals();
  if (name === 'focus') renderPomoStats();
}

// ========== DATE BADGE ==========
function updateDateBadge() {
  const now = new Date();
  const options = { weekday: 'short', month: 'short', day: 'numeric' };
  document.getElementById('dateBadge').textContent = now.toLocaleDateString('en-US', options);
}

// ========== TOAST ==========
let toastTimer;
function showToast(msg, type = 'info') {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.className = 'toast show';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
  }, 3000);
}

// ========== UTILS ==========
function escHtml(str) {
  const d = document.createElement('div');
  d.appendChild(document.createTextNode(String(str || '')));
  return d.innerHTML;
}

// ========== SVG GRADIENT INJECT ==========
document.addEventListener('DOMContentLoaded', () => {
  // Inject SVG defs for pomodoro gradient after DOM loads
  const svg = document.querySelector('.pomo-svg');
  if (svg) {
    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    defs.innerHTML = `
      <linearGradient id="pomoGrad" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" style="stop-color:#6382ff"/>
        <stop offset="100%" style="stop-color:#a78bfa"/>
      </linearGradient>
    `;
    svg.insertBefore(defs, svg.firstChild);
  }
});

// ========== KEYBOARD SHORTCUTS ==========
document.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
  const shortcuts = { '1': 'dashboard', '2': 'tasks', '3': 'study', '4': 'fitness', '5': 'goals', '6': 'focus', '7': 'coach' };
  if (shortcuts[e.key]) showSection(shortcuts[e.key]);
});
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('service-worker.js')
    .then(() => console.log("Service Worker Registered"));
}