const SETS = [
  "page_1.csv"
];

let allTerms = [];
let queue = [];
let current = null;
let direction = "term_english";
let score = 0;
let total = 0;
let idx = 0;
let answered = false;

const startScreen = document.getElementById('startScreen');
const quizScreen = document.getElementById('quizScreen');
const resultsScreen = document.getElementById('resultsScreen');
const setSelect = document.getElementById('setSelect');
const directionSelect = document.getElementById('directionSelect');
const lengthSelect = document.getElementById('lengthSelect');
const startMsg = document.getElementById('startMsg');
const progressEl = document.getElementById('progress');
const promptEl = document.getElementById('prompt');
const promptSubEl = document.getElementById('promptSub');
const choicesEl = document.getElementById('choices');
const feedbackEl = document.getElementById('feedback');
const finalScoreEl = document.getElementById('finalScore');
const wrongSound = new Audio('fah.mp3');

SETS.forEach((file, i) => {
  const opt = document.createElement('option');
  opt.value = i;
  opt.textContent = file.replace(/\.csv$/i, '');
  setSelect.appendChild(opt);
});

document.getElementById('startBtn').addEventListener('click', startQuiz);
document.getElementById('playAgainBtn').addEventListener('click', showStart);

function showStart() {
  resultsScreen.classList.add('hidden');
  quizScreen.classList.add('hidden');
  startScreen.classList.remove('hidden');
  startMsg.textContent = '';
}

function parseCSV(text) {
  const lines = text.trim().split('\n');
  const header = lines[0].split(',').map(h => h.trim().toLowerCase());
  const ti = header.indexOf('term');
  const pi = header.indexOf('pinyin');
  const ei = header.indexOf('english');
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue;
    const cells = lines[i].split(',');
    rows.push({
      term: (cells[ti] || '').trim(),
      pinyin: (cells[pi] || '').trim(),
      english: (cells[ei] || '').trim()
    });
  }
  return rows.filter(r => r.term && r.english);
}

function sample(arr, n) {
  const copy = [...arr];
  const out = [];
  while (out.length < n && copy.length) {
    out.push(copy.splice(Math.floor(Math.random() * copy.length), 1)[0]);
  }
  return out;
}

function shuffle(arr) {
  return sample(arr, arr.length);
}

async function startQuiz() {
  const set = SETS[setSelect.value];
  direction = directionSelect.value;
  startMsg.textContent = 'Loading…';
  try {
    const res = await fetch('sets/' + set);
    if (!res.ok) throw new Error();
    allTerms = parseCSV(await res.text());
  } catch {
    startMsg.textContent = 'couldnt load ' + set + '. no idea why anyone who isnt me would see this';
    return;
  }
  if (allTerms.length < 4) {
    startMsg.textContent = 'Need at least 4 terms in this set.';
    return;
  }
  queue = shuffle(allTerms).slice(0, Number(lengthSelect.value));
  score = 0;
  total = 0;
  idx = 0;
  startScreen.classList.add('hidden');
  resultsScreen.classList.add('hidden');
  quizScreen.classList.remove('hidden');
  nextQuestion();
}

function nextQuestion() {
  if (idx >= queue.length) return showResults();
  answered = false;
  feedbackEl.textContent = '';
  choicesEl.innerHTML = '';
  progressEl.textContent = (idx + 1) + ' / ' + queue.length;

  current = queue[idx];
  const [promptKey, answerKey] = direction.split('_');
  promptEl.textContent = current[promptKey];
  promptSubEl.textContent = '';

  const distractors = sample(allTerms.filter(r => r !== current), 3);
  const options = shuffle([current, ...distractors]);

  options.forEach(opt => {
    const btn = document.createElement('div');
    btn.className = 'choice';
    btn.textContent = opt[answerKey];
    btn.addEventListener('click', () => checkAnswer(btn, opt, answerKey));
    choicesEl.appendChild(btn);
  });
}

function checkAnswer(btn, opt, answerKey) {
  if (answered) return;
  answered = true;
  total++;

  const allBtns = choicesEl.querySelectorAll('.choice');
  allBtns.forEach(b => b.classList.add('disabled'));

  if (opt === current) {
    btn.classList.add('correct');
    score++;
  } else {
    btn.classList.add('wrong');
    wrongSound.currentTime = 0.8;
    wrongSound.play();
    allBtns.forEach(b => {
      if (b.textContent === current[answerKey]) b.classList.add('correct');
    });
  }

  idx++;
  const nextBtn = document.createElement('button');
  nextBtn.className = 'primary';
  nextBtn.textContent = idx >= queue.length ? 'See results' : 'Next';
  nextBtn.style.gridColumn = '1 / -1';
  nextBtn.addEventListener('click', nextQuestion);
  choicesEl.appendChild(nextBtn);
}

function showResults() {
  quizScreen.classList.add('hidden');
  resultsScreen.classList.remove('hidden');
  const pct = total ? Math.round((score / total) * 100) : 0;
  finalScoreEl.textContent = score + ' / ' + total + ' (' + pct + '%)';
}
