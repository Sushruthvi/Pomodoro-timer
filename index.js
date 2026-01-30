// Pomodoro timer – runs when DOM is ready (script loaded at end of body)
const TITLE_BASE = 'Pomodoro Timer';
let totalSeconds = 25 * 60;
let remaining = 25 * 60;
let intervalId = null;
let sessionCount = parseInt(localStorage.getItem('pomodoroSessions') || '0', 10);
let muted = false;
const display = document.getElementById('display');
const messageEl = document.getElementById('message');
const progressBar = document.getElementById('progressBar');
const durationSelect = document.getElementById('duration');
const alarm = document.getElementById('alarm');
const sessionCountEl = document.getElementById('sessionCount');
const muteBtn = document.getElementById('mute');
const notifyBtn = document.getElementById('notifyBtn');

function getSelectedSeconds() { return parseInt(durationSelect.value, 10) * 60; }

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function updateProgress() {
  const pct = totalSeconds > 0 ? (remaining / totalSeconds) * 100 : 0;
  progressBar.style.width = pct + '%';
}

function updatePageTitle() {
  document.title = intervalId ? formatTime(remaining) + ' – ' + TITLE_BASE : TITLE_BASE;
}

function showNotification() {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
  try {
    new Notification(TITLE_BASE, { body: "Time's up!", icon: null });
  } catch (e) {}
}

function updateDisplay() {
  display.textContent = formatTime(remaining);
  updateProgress();
  updatePageTitle();
  if (remaining <= 0) {
    clearInterval(intervalId);
    intervalId = null;
    messageEl.textContent = "Time's up!";
    if (!muted) playAlarm();
    showNotification();
    if (totalSeconds === 25 * 60) {
      sessionCount++;
      sessionCountEl.textContent = sessionCount;
      localStorage.setItem('pomodoroSessions', String(sessionCount));
    }
  }
}

function playAlarm() {
  if (alarm.src) {
    alarm.currentTime = 0;
    alarm.play().catch(function () {});
  }
}

function tick() {
  remaining--;
  updateDisplay();
}

durationSelect.addEventListener('change', function () {
  const sec = getSelectedSeconds();
  if (!intervalId) {
    remaining = sec;
    totalSeconds = sec;
    messageEl.textContent = '';
    updateDisplay();
  }
});

document.querySelectorAll('.presets button').forEach(function (btn) {
  btn.addEventListener('click', function () {
    var min = parseInt(this.getAttribute('data-min'), 10);
    durationSelect.value = String(min);
    if (!intervalId) {
      remaining = min * 60;
      totalSeconds = min * 60;
      messageEl.textContent = '';
      updateDisplay();
    }
  });
});

muteBtn.addEventListener('click', function () {
  muted = !muted;
  muteBtn.textContent = muted ? '🔕 Unmute' : '🔔 Mute';
  muteBtn.classList.toggle('muted', muted);
});

notifyBtn.addEventListener('click', function () {
  if (typeof Notification === 'undefined') return;
  if (Notification.permission === 'granted') return;
  Notification.requestPermission().then(function (p) {
    if (p === 'granted') notifyBtn.classList.add('granted');
  });
});
if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
  notifyBtn.classList.add('granted');
}

document.getElementById('start').onclick = function () {
  messageEl.textContent = '';
  if (intervalId) return;
  if (remaining <= 0) {
    totalSeconds = getSelectedSeconds();
    remaining = totalSeconds;
  }
  intervalId = setInterval(tick, 1000);
};

document.getElementById('pause').onclick = function () {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
  }
};

document.getElementById('reset').onclick = function () {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
  }
  totalSeconds = getSelectedSeconds();
  remaining = totalSeconds;
  messageEl.textContent = '';
  updateDisplay();
};

(function initAlarm() {
  try {
    var ctx = new (window.AudioContext || window.webkitAudioContext)();
    var len = ctx.sampleRate * 0.3;
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = Math.sin(440 * Math.PI * 2 * i / ctx.sampleRate) * 0.3;
    var wav = createWav(buf);
    alarm.src = URL.createObjectURL(new Blob([wav], { type: 'audio/wav' }));
    function createWav(buffer) {
      var numCh = buffer.numberOfChannels, sampleRate = buffer.sampleRate, bytes = buffer.length * numCh * 2;
      var arr = new ArrayBuffer(44 + bytes), view = new DataView(arr), pos = 0;
      function write(s) { for (var j = 0; j < s.length; j++) view.setUint8(pos++, s.charCodeAt(j)); }
      write('RIFF'); view.setUint32(pos, 36 + bytes, true); pos += 4;
      write('WAVE'); write('fmt '); view.setUint32(pos, 16, true); pos += 4;
      view.setUint16(pos, 1, true); pos += 2;
      view.setUint16(pos, numCh, true); pos += 2;
      view.setUint32(pos, sampleRate, true); pos += 4;
      view.setUint32(pos, sampleRate * numCh * 2, true); pos += 4;
      view.setUint16(pos, numCh * 2, true); pos += 2;
      view.setUint16(pos, 16, true); pos += 2;
      write('data'); view.setUint32(pos, bytes, true); pos += 4;
      var ch0 = buffer.getChannelData(0);
      for (var i = 0; i < buffer.length; i++) {
        var x = Math.max(-1, Math.min(1, ch0[i]));
        view.setInt16(pos, x < 0 ? x * 0x8000 : x * 0x7FFF, true);
        pos += 2;
      }
      return arr;
    }
  } catch (e) { /* no audio if unsupported */ }
})();

sessionCountEl.textContent = sessionCount;
updateDisplay();
