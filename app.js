// ── DATE & TIME ──────────────────────────────────────────────
function updateDateTime() {
  const now = new Date();
  document.getElementById('time').textContent = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  document.getElementById('date').textContent = now.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}
updateDateTime();
setInterval(updateDateTime, 1000);

// ── WEATHER ───────────────────────────────────────────────────
function loadWeather() {
  if (!navigator.geolocation) {
    document.getElementById('weather-info').textContent = 'Geolocalização não suportada';
    return;
  }
  navigator.geolocation.getCurrentPosition(async ({ coords }) => {
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${coords.latitude}&longitude=${coords.longitude}&current_weather=true`;
      const res = await fetch(url);
      const data = await res.json();
      const temp = Math.round(data.current_weather.temperature);
      const code = data.current_weather.weathercode;
      document.getElementById('weather-icon').textContent = weatherIcon(code);
      document.getElementById('weather-info').textContent = `${temp}°C — ${weatherDesc(code)}`;
    } catch {
      document.getElementById('weather-info').textContent = 'Sem dados de clima';
    }
  }, () => {
    document.getElementById('weather-info').textContent = 'Localização negada';
  });
}

function weatherIcon(code) {
  if (code === 0) return '☀️';
  if (code <= 2) return '⛅';
  if (code <= 3) return '☁️';
  if (code <= 48) return '🌫️';
  if (code <= 67) return '🌧️';
  if (code <= 77) return '❄️';
  if (code <= 82) return '🌦️';
  if (code <= 99) return '⛈️';
  return '🌤️';
}

function weatherDesc(code) {
  if (code === 0) return 'Céu limpo';
  if (code <= 2) return 'Parcialmente nublado';
  if (code <= 3) return 'Nublado';
  if (code <= 48) return 'Nevoeiro';
  if (code <= 55) return 'Garoa';
  if (code <= 67) return 'Chuva';
  if (code <= 77) return 'Neve';
  if (code <= 82) return 'Pancadas de chuva';
  return 'Tempestade';
}

loadWeather();

// ── TO-DO ─────────────────────────────────────────────────────
let todos = JSON.parse(localStorage.getItem('todos') || '[]');

function saveTodos() {
  localStorage.setItem('todos', JSON.stringify(todos));
}

function renderTodos() {
  const list = document.getElementById('todo-list');
  list.innerHTML = '';
  todos.forEach((todo, i) => {
    const li = document.createElement('li');
    if (todo.done) li.classList.add('done');

    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = todo.done;
    cb.addEventListener('change', () => { todos[i].done = cb.checked; saveTodos(); renderTodos(); });

    const span = document.createElement('span');
    span.textContent = todo.text;

    const del = document.createElement('button');
    del.className = 'delete-btn';
    del.textContent = '×';
    del.addEventListener('click', () => { todos.splice(i, 1); saveTodos(); renderTodos(); });

    li.appendChild(cb);
    li.appendChild(span);
    li.appendChild(del);
    list.appendChild(li);
  });
}

document.getElementById('todo-add').addEventListener('click', addTodo);
document.getElementById('todo-input').addEventListener('keydown', e => { if (e.key === 'Enter') addTodo(); });

function addTodo() {
  const input = document.getElementById('todo-input');
  const text = input.value.trim();
  if (!text) return;
  todos.unshift({ text, done: false });
  saveTodos();
  renderTodos();
  input.value = '';
}

renderTodos();

// ── POMODORO ──────────────────────────────────────────────────
const MODES = { focus: 25 * 60, short: 5 * 60, long: 15 * 60 };
let pomodoroMode = 'focus';
let pomodoroSeconds = MODES.focus;
let pomodoroRunning = false;
let pomodoroInterval = null;
let sessionCount = parseInt(localStorage.getItem('sessions') || '0');

document.getElementById('session-count').textContent = sessionCount;

function renderTimer() {
  const m = String(Math.floor(pomodoroSeconds / 60)).padStart(2, '0');
  const s = String(pomodoroSeconds % 60).padStart(2, '0');
  document.getElementById('pomodoro-display').textContent = `${m}:${s}`;
}

document.querySelectorAll('.mode-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    clearInterval(pomodoroInterval);
    pomodoroRunning = false;
    document.getElementById('pomo-start').textContent = 'Iniciar';
    pomodoroMode = btn.dataset.mode;
    pomodoroSeconds = MODES[pomodoroMode];
    document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    renderTimer();
  });
});

document.getElementById('pomo-start').addEventListener('click', () => {
  if (pomodoroRunning) {
    clearInterval(pomodoroInterval);
    pomodoroRunning = false;
    document.getElementById('pomo-start').textContent = 'Continuar';
  } else {
    pomodoroRunning = true;
    document.getElementById('pomo-start').textContent = 'Pausar';
    pomodoroInterval = setInterval(() => {
      if (pomodoroSeconds <= 0) {
        clearInterval(pomodoroInterval);
        pomodoroRunning = false;
        document.getElementById('pomo-start').textContent = 'Iniciar';
        if (pomodoroMode === 'focus') {
          sessionCount++;
          localStorage.setItem('sessions', sessionCount);
          document.getElementById('session-count').textContent = sessionCount;
        }
        new Notification('Pomodoro', { body: pomodoroMode === 'focus' ? 'Sessão concluída! Hora da pausa.' : 'Pausa encerrada! Foco.' });
        return;
      }
      pomodoroSeconds--;
      renderTimer();
    }, 1000);
  }
});

document.getElementById('pomo-reset').addEventListener('click', () => {
  clearInterval(pomodoroInterval);
  pomodoroRunning = false;
  pomodoroSeconds = MODES[pomodoroMode];
  document.getElementById('pomo-start').textContent = 'Iniciar';
  renderTimer();
});

if (Notification.permission === 'default') Notification.requestPermission();
renderTimer();

// ── NOTAS ─────────────────────────────────────────────────────
const notesArea = document.getElementById('notes-area');
const notesSaved = document.getElementById('notes-saved');
let saveTimeout;

notesArea.value = localStorage.getItem('notes') || '';

notesArea.addEventListener('input', () => {
  clearTimeout(saveTimeout);
  saveTimeout = setTimeout(() => {
    localStorage.setItem('notes', notesArea.value);
    notesSaved.classList.add('visible');
    setTimeout(() => notesSaved.classList.remove('visible'), 2000);
  }, 600);
});

document.getElementById('notes-clear').addEventListener('click', () => {
  if (notesArea.value && confirm('Limpar todas as notas?')) {
    notesArea.value = '';
    localStorage.removeItem('notes');
  }
});
