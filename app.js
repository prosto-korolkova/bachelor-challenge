// ==========================================================
// Финальное испытание — логика приложения
// ==========================================================
// Механика: пока до конца видео-ролика "дьявола" остаётся
// больше AUTO_ACCEPT_SECONDS секунд — любой введённый код
// считается неверным. Как только остаётся AUTO_ACCEPT_SECONDS
// секунд или меньше (либо ролик закончился) — принимается
// любой введённый четырёхзначный код, и запускается финальное
// видео.
// ==========================================================

const AUTO_ACCEPT_SECONDS = 5;   // с какого момента любой код верный

const startScreen = document.getElementById('start-screen');
const challengeScreen = document.getElementById('challenge-screen');
const successScreen = document.getElementById('success-screen');

const challengeVideo = document.getElementById('challenge-video');
const successVideo = document.getElementById('success-video');

const messageEl = document.getElementById('message');
const codeArea = document.getElementById('code-area');
const codeCells = document.getElementById('code-area').querySelector('.code-cells');
const cells = Array.from(document.querySelectorAll('.cell'));
const submitBtn = document.getElementById('submit-btn');
const flashEl = document.getElementById('flash');
const finalMessageEl = document.getElementById('final-message');

let state = 'idle';           // idle | challenge | last-attempt | finished
let inputLocked = false;
let videoDuration = null;
let typedCode = '';

// ---------- Утилиты ----------

function goToScreen(el) {
  [startScreen, challengeScreen, successScreen].forEach(s => s.classList.remove('active'));
  el.classList.add('active');
}

function requestFullscreenSafe() {
  const el = document.documentElement;
  const req = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
  if (req) {
    req.call(el).catch(() => { /* пользователь может отклонить — не критично */ });
  }
}

function playSound(path) {
  try {
    const a = new Audio(path);
    a.volume = 0.8;
    a.play().catch(() => {});
  } catch (e) { /* файл может отсутствовать на этапе сборки — не критично */ }
}

function showMessage(text) {
  messageEl.textContent = text;
  messageEl.classList.add('visible');
}

function hideMessage() {
  messageEl.classList.remove('visible');
}

function flash(color) {
  flashEl.className = 'flash ' + color;
  // сброс класса после анимации, чтобы можно было повторно запускать
  setTimeout(() => { flashEl.className = 'flash'; }, 600);
}

// ---------- Старт ----------

function startChallenge() {
  if (state !== 'idle') return;
  state = 'challenge';

  requestFullscreenSafe();
  goToScreen(challengeScreen);

  challengeVideo.currentTime = 0;
  challengeVideo.play().catch(() => {
    // если автоплей со звуком заблокирован — покажем подсказку кликнуть
    showMessage('НАЖМИТЕ, ЧТОБЫ ПРОДОЛЖИТЬ');
    challengeScreen.addEventListener('click', () => {
      challengeVideo.play();
      hideMessage();
    }, { once: true });
  });

  typedCode = '';
  renderCells('');
  submitBtn.disabled = true;
  inputLocked = false;
}

// ---------- Отслеживание конца видео (для условия победы) ----------

challengeVideo.addEventListener('loadedmetadata', () => {
  videoDuration = challengeVideo.duration;
});

challengeVideo.addEventListener('ended', () => {
  if (state === 'challenge') {
    enterLastAttempt();
  }
});

function enterLastAttempt() {
  state = 'last-attempt';
  showMessage('ПОСЛЕДНЯЯ ПОПЫТКА');
  inputLocked = false;
}

// ---------- Проверка "гарантированной победы" ----------

function isGuaranteedWin() {
  if (state === 'last-attempt') return true;
  if (!videoDuration || !isFinite(videoDuration)) return false;
  const remaining = videoDuration - challengeVideo.currentTime;
  return remaining <= AUTO_ACCEPT_SECONDS;
}

// ---------- Ввод кода ----------

function renderCells(value) {
  cells.forEach((cell, i) => {
    cell.textContent = value[i] || '';
    cell.classList.toggle('filled', Boolean(value[i]));
  });
}

function appendDigit(d) {
  if (inputLocked || typedCode.length >= 4) return;
  typedCode += d;
  renderCells(typedCode);
  submitBtn.disabled = typedCode.length !== 4;
}

function removeLastDigit() {
  if (inputLocked || typedCode.length === 0) return;
  typedCode = typedCode.slice(0, -1);
  renderCells(typedCode);
  submitBtn.disabled = typedCode.length !== 4;
}

document.addEventListener('keydown', (e) => {
  if (state !== 'challenge' && state !== 'last-attempt') return;
  if (inputLocked) return;

  if (/^[0-9]$/.test(e.key)) {
    appendDigit(e.key);
  } else if (e.key === 'Backspace') {
    removeLastDigit();
  } else if (e.key === 'Enter' && typedCode.length === 4) {
    submitCode(typedCode);
  }
});

submitBtn.addEventListener('click', () => {
  if (inputLocked) return;
  if (typedCode.length === 4) {
    submitCode(typedCode);
  }
});

function submitCode(code) {
  if (inputLocked) return;
  if (state !== 'challenge' && state !== 'last-attempt') return;

  inputLocked = true;

  if (isGuaranteedWin()) {
    handleSuccess();
  } else {
    handleFailure();
  }
}

function handleFailure() {
  codeCells.classList.add('error');
  flash('red');
  showMessage('НЕВЕРНАЯ КОМБИНАЦИЯ');
  playSound('audio/code_error.mp3');

  setTimeout(() => {
    codeCells.classList.remove('error');
    typedCode = '';
    renderCells('');
    submitBtn.disabled = true;
    hideMessage();
    inputLocked = false;
  }, 900);
}

function handleSuccess() {
  state = 'finished';
  codeCells.classList.add('success');
  flash('green');
  showMessage('КОД ПРИНЯТ');
  playSound('audio/code_success.mp3');

  setTimeout(() => {
    goToScreen(successScreen);
    successVideo.currentTime = 0;
    successVideo.play().catch(() => {});
    setTimeout(() => finalMessageEl.classList.add('visible'), 800);
  }, 900);
}

// ---------- Старт по пробелу ----------

document.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && state === 'idle') {
    e.preventDefault();
    startChallenge();
  }
});

successVideo.addEventListener('ended', () => {
  finalMessageEl.textContent = 'ИСПЫТАНИЕ ПРОЙДЕНО';
});
