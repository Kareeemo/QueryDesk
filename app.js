import {toggle,isArabic,tr} from './language.js'
import CM from 'codemirror'
import 'codemirror/mode/sql/sql'
import 'codemirror/mode/javascript/javascript'
import 'codemirror/mode/clike/clike'
import 'codemirror/addon/edit/matchbrackets'
import 'codemirror/addon/edit/closebrackets'
import 'codemirror/addon/hint/show-hint'
import 'codemirror/addon/hint/sql-hint'
import 'codemirror/addon/hint/anyword-hint'
import 'codemirror/addon/display/placeholder'
import { tasks, groups } from './tasks.js'
import { lessons, intro, concepts } from './lessons.js'
import { bank } from './bank.js'
const $ = (x) => document.getElementById(x),
  main = document.querySelector('main')
const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const pre = (s) => '<pre>' + esc(s) + '</pre>',
  lab = (g) => (g ? 'Lab ' + (g + 4) : 'Labs 1–4'),
  label = (g) => lab(g) + ' · ' + groups[g]
const range = tasks.map((t) => t.id),
  short = [7, 9, 11, 14, 16, 18, 20, 22, 24, 25, 27, 29, 31, 40, 41]
const desc = [
  'Filters, joins, grouping, keys and transactions',
  'Live queries, snapshots and refresh',
  'Blocks, conditions, loops and routines',
  'Query plans, indexes and pagination',
  'Entities, relationships and persistence',
  'Documents, filters and projections',
  'Writes, arrays, indexes and aggregation',
]
const packs = groups.map((_, g) => range.filter((i) => tasks[i].g === g))
let s = {
  passed: {},
  flags: {},
  stars: {},
  mistakes: {},
  guided: {},
  draft: {},
  seen: {},
  id: 7,
  stage: 0,
  mode: 'Learn',
  size: 15,
  exam: null,
  results: [],
  used: [],
  days: [],
  hint: true,
  fold: false,
  track: 'all',
  paper: false,
}
try {
  Object.assign(s, JSON.parse(localStorage.getItem('qd2')))
} catch {}
const save = () => {
  try {
    localStorage.setItem('qd2', JSON.stringify(s))
  } catch {
    if ($('status')) $('status').textContent = 'Session only'
  }
}
const btn = (text, fn, cl = '', title = '') =>
  '<button data-do="' +
  esc(fn) +
  '" class="' +
  cl +
  '" title="' +
  esc(title) +
  '">' +
  text +
  '</button>'
const section = (title, right = '') =>
  '<div class="spread section"><h2>' + title + '</h2>' + right + '</div>'
const block = (msg, c = 'info') =>
  '<div class="box ' + c + '">' + msg + '</div>'
const tag = (msg, c = '') => '<span class="chip ' + c + '">' + msg + '</span>'
const tabs = (names, value, fn) =>
  '<div class="seg">' +
  names.map((n, i) => btn(n, fn + ':' + i, i === value ? 'on' : '')).join('') +
  '</div>'
const table = (cols, rows) =>
  '<div class="scroll"><table><thead><tr>' +
  cols.map((c) => '<th>' + esc(c) + '</th>').join('') +
  '</tr></thead><tbody>' +
  rows
    .map(
      (r) =>
        '<tr>' +
        r.map((c) => '<td>' + esc(c ?? 'NULL') + '</td>').join('') +
        '</tr>',
    )
    .join('') +
  '</tbody></table></div>'
const opts = (a, v, f) =>
  a
    .map(
      (id, i) =>
        '<option value="' +
        id +
        '" ' +
        (id === v ? 'selected' : '') +
        '>' +
        esc(f(id, i)) +
        '</option>',
    )
    .join('')
function dialog(title, html) {
  $('heading').textContent = title
  $('content').innerHTML = html
  if (!$('modal').open) $('modal').showModal()
  $('modal').scrollTop = 0
}
const close = () => $('modal').close()
$('close').onclick = close
const logo =
  '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.8"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5M3 12a9 3 0 0 0 18 0"/></svg>Query Desk'
const modes = ['Home', 'Learn', 'Practise', 'Playground', 'Exam', 'Revise']
let page = s.exam ? 'Exam' : 'Home',
  t,
  ls,
  phase,
  ids,
  paper,
  cm,
  worker,
  ready = false,
  busy = false,
  pending,
  stamp = 0,
  runTimeout,
  exampleActive = false,
  graded = false
const exam = () => s.exam,
  play = () => page === 'Playground',
  draft = () => (exam() ? s.exam.answers : s.draft)
const key = () =>
  exam() ? t.id : play() ? 'play' + s.play : (paper ? 'paper' : 'code') + t.id
const total = (a) => a.filter((i) => s.passed[i]).length
const marked = (obj) => range.filter((i) => obj[i])
const focus = () =>
  marked(s.flags).sort((a, b) => (s.mistakes[b] || 0) - (s.mistakes[a] || 0))
const mark = (id, good, kind = 'checked') => {
  if (good) {
    s.passed[id] = kind
    delete s.flags[id]
  } else {
    delete s.passed[id]
    s.flags[id] = 1
    s.mistakes[id] = (s.mistakes[id] || 0) + 1
  }
  const day = new Date().toDateString()
  if (!s.days.includes(day)) s.days.push(day)
  save()
}
function header() {
  document.body.classList.toggle('dark', !!s.dark)
  document.querySelector('header').innerHTML =
    (exam()
      ? '<div class="brand">' + logo + '</div>'
      : btn(logo, 'Home', 'brand') +
        '<nav>' +
        modes.map((m) => btn(m, m, m === page ? 'on' : 'plain')).join('') +
        '</nav>') +
    '<div class="spacer"></div><small class="status" id="status"></small>' +
    (exam()
      ? '<span class="examclock" id="clock"></span>' +
        btn('Submit exam', 'submit', 'prime')
      : btn('Syntax guide', 'ref', 'tiny')) +
    btn(isArabic()?'English':'العربية','language','tiny prime') +
    btn(s.dark ? '☀ Light' : '☾ Dark', 'theme', 'tiny')
  if (s.sprint && !exam())
    document
      .querySelector('header')
      .insertAdjacentHTML(
        'beforeend',
        btn('<span id="sprint"></span> ×', 'stop', 'tiny', 'Stop review timer'),
      )
  status()
  tick()
}
function status() {
  if ($('status'))
    $('status').innerHTML =
      '<span class="dot"></span>' +
      (busy ? 'Running…' : ready ? 'Offline ready' : 'Starting engine…')
}
function go(p) {
  if (exam()) p = 'Exam'
  page = p
  render()
}
function render() {
  stamp++
  close()
  cm = null
  header()
  save()
  main.className = 'wrap'
  if (s.review) {
    page = 'Exam'
    grade(s.review)
    return
  }
  if (page === 'Home') home()
  else if (page === 'Revise') revise()
  else if (page === 'Exam' && !exam()) examPage()
  else workspace()
  window.scrollTo(0, 0)
}
const art =
  '<svg class="art" viewBox="0 0 240 240" fill="none" stroke="#85efd5" stroke-width="1.5"><g opacity=".4" stroke-dasharray="4 5"><path d="M0 104h42l80 44h118M40 240v-45l110-60h90M76 0v41l114 64h50"/><circle cx="122" cy="134" r="92"/></g>' +
  [159, 129, 99]
    .map(
      (y, i) =>
        '<g transform="translate(0 ' +
        y +
        ')"><path d="M62 0v25a60 20 0 0 0 120 0V0" fill="#155257"/><ellipse cx="122" cy="0" rx="60" ry="20" fill="' +
        (i === 2 ? '#70dfc1' : '#206c72') +
        '"/><circle cx="162" cy="29" r="2" fill="#83efd1"/></g>',
    )
    .join('') +
  '<circle cx="42" cy="104" r="4"/><circle cx="190" cy="105" r="4"/></svg>'
function home() {
  const n = total(range),
    pct = Math.round((100 * n) / 45)
  let streak = 0,
    day = new Date()
  if (!s.days.includes(day.toDateString())) day.setDate(day.getDate() - 1)
  while (s.days.includes(day.toDateString())) {
    streak++
    day.setDate(day.getDate() - 1)
  }
  main.innerHTML =
    '<div class="hero"><div class="banner">' +
    art +
    '<div class="eyebrow">DBMS • Exam practice</div><h1>' +
    (n || Object.keys(s.seen).length
      ? 'Continue your practice'
      : 'Learn SQL by writing it') +
    '</h1><p>' +
    label(tasks[s.id].g) +
    '<br>' +
    esc(tasks[s.id].title) +
    '</p><div class="row">' +
    btn(
      (Object.keys(s.seen).length ? 'Continue' : 'Start lesson') + ' →',
      'resume',
      'bright',
    ) +
    btn('60-minute review', 'speed', 'glass') +
    '</div></div><div class="card"><div class="spread"><div><h3>Practice progress</h3><div class="sub">' +
    n +
    ' of 45 lessons passed</div><small>' +
    total(short) +
    ' of 15 fast-track tasks</small></div><div class="ring" style="--n:' +
    pct +
    '%"><b>' +
    pct +
    '%</b></div></div><div class="line"></div><div class="row">' +
    btn('Weak topics · ' + focus().length, 'weak', 'tiny') +
    btn('★ Saved · ' + marked(s.stars).length, 'stars', 'tiny') +
    btn('Mock exam →', 'Exam', 'tiny') +
    '</div><p class="sub" style="margin-top:10px">' +
    streak +
    '-day streak · ' +
    marked(s.guided).length +
    ' guided drills complete</p></div></div>' +
    section('Your labs', btn('Fast track · 15 tasks →', 'fast', 'prime')) +
    '<div class="grid">' +
    [1, 2, 3, 4, 5, 6, 0]
      .map((g) => {
        const a = packs[g],
          k = total(a)
        return btn(
          '<div class="spread">' +
            tag(lab(g), g === 4 ? 'purple' : g > 4 ? 'warn' : g ? 'ok' : '') +
            '<small>' +
            k +
            ' / ' +
            a.length +
            '</small></div><h3>' +
            groups[g] +
            ' →</h3><p>' +
            desc[g] +
            '</p><div class="track"><div style="width:' +
            (100 * k) / a.length +
            '%"></div></div><div class="spread"><small>' +
            (k === a.length
              ? '✓ Complete'
              : '~' + (a.length - k) * (g === 2 ? 6 : 4) + ' min left') +
            '</small><small>' +
            (g === 0
              ? 'Optional refresher'
              : g === 2
                ? 'Core practice'
                : g > 4
                  ? 'MongoDB'
                  : g === 4
                    ? 'Java • self-check'
                    : 'PostgreSQL') +
            '</small></div>',
          'group:' + g,
          'card tile',
        )
      })
      .join('') +
    btn(
      '<h3>Personal revision sheet →</h3><p>Revisit your mistakes, saved examples and exam results.</p>',
      'Revise',
      'card tile',
    ) +
    btn(
      '<h3>Milestones</h3><p>' +
        [
          n ? '✓ First independent task' : '○ First independent task',
          total(packs[2]) === 11
            ? '✓ All PL/pgSQL tasks'
            : '○ All PL/pgSQL tasks',
          s.results.length ? '✓ Mock completed' : '○ Mock completed',
        ].join('<br>') +
        '</p>',
      'Revise',
      'card tile',
    ) +
    '</div><p class="sub footer">Time estimates assume short practice sessions. Progress combines automated checks and self-assessment. Saved in this browser.</p>'
}
function openSet(id, mode = 'Learn', stage = 0, track = 'all') {
  s.id = +id
  s.stage = stage
  s.mode = mode
  s.track = track
  go(mode)
}
function list() {
  if (exam()) return s.exam.ids
  if (s.track === 'fast') return short
  if (['weak', 'stars', 'hour'].includes(s.track)) return s.queue
  return packs[t.g]
}
function leftNav() {
  return (
    '<div class="eyebrow" style="padding:9px">' +
    (exam()
      ? 'Exam questions'
      : play()
        ? 'Workspace'
        : s.track === 'all'
          ? lab(t.g)
          : s.track === 'hour'
            ? '60 min · review'
            : s.track + ' set') +
    '</div>' +
    ids
      .map((id, i) =>
        btn(
          '<em>' +
            (exam()
              ? draft()[id]
                ? '●'
                : '○'
              : s.passed[id]
                ? '✓'
                : s.flags[id]
                  ? '!'
                  : s.stars[id]
                    ? '★'
                    : '') +
            '</em>' +
            String(i + 1).padStart(2, '0') +
            ' &nbsp;' +
            esc(tasks[id].title) +
            '<small>' +
            (exam()
              ? lab(tasks[id].g)
              : s.track === 'hour'
                ? [5, 8, 20, 7, 8, 4, 8][i] + ' min'
                : (tasks[id].g === 2 ? '6 min' : '4 min') +
                  ' · ' +
                  ([5, 6, 9, 10, 18, 19, 20, 21, 23, 29, 30, 41, 44].includes(
                    id,
                  )
                    ? 'Advanced'
                    : [0, 1, 7, 11, 12, 15, 24, 26, 31, 32, 36, 38].includes(id)
                      ? 'Basic'
                      : 'Intermediate')) +
            '</small>',
          'jump:' + id,
          'side ' + (id === t.id ? 'on' : ''),
        ),
      )
      .join('')
  )
}
function workspace() {
  if (play()) s.play ??= 0
  t = exam() ? bank[s.exam.current] : tasks[play() ? [7, 22, 31][s.play] : s.id]
  ls = lessons[t.id]
  phase = exam() || play() || page === 'Practise' ? 2 : s.stage
  ids = play() ? [7, 22, 31] : list()
  if (!ids?.includes(t.id)) ids = packs[t.g]
  paper = exam() ? s.exam.paper : !play() && phase === 2 && s.paper
  exampleActive = !exam() && !play() && phase !== 2
  if (!exam() && !play()) {
    s.seen[t.id] = 1
    save()
  }
  const i = ids.indexOf(t.id),
    next = i === ids.length - 1
  main.className = 'work'
  main.innerHTML =
    '<div class="spread headrow"><div class="row">' +
    btn('☰', 'rail', 'railbtn tiny', 'Collapse or expand lessons') +
    (!exam() && !play()
      ? '<select aria-label="Lab" id="group">' +
        opts([1, 2, 3, 4, 5, 6, 0], t.g, (g) => label(g)) +
        '</select>'
      : '') +
    '<select aria-label="Task" id="jump">' +
    opts(ids, t.id, (id, k) =>
      play()
        ? ['PostgreSQL', 'Large directory', 'MongoDB'][k]
        : k + 1 + '. ' + tasks[id].title,
    ) +
    '</select><span class="sub">' +
    (i + 1) +
    ' / ' +
    ids.length +
    '</span></div><div class="row">' +
    (!exam() && !play()
      ? btn(s.stars[t.id] ? '★ Saved' : '☆ Save', 'star', 'tiny') +
        btn(s.flags[t.id] ? '✓ Review' : 'Review later', 'flag', 'tiny')
      : '') +
    (!play()
      ? (i ? btn('←', 'prev', 'tiny', 'Previous task') : '') +
        btn(
          next ? (exam() ? 'Finish' : 'Set summary') : 'Next →',
          'next',
          'tiny',
        )
      : '') +
    '</div></div>' +
    '<div class="workspace ' +
    (s.fold ? 'fold' : '') +
    '" id="workspace"><aside>' +
    leftNav() +
    '</aside><section class="card left" id="left">' +
    lesson() +
    '</section><div class="grip" id="grip" title="Drag to resize"></div><section class="card right" id="right">' +
    editorShell() +
    '</section></div>'
  $('jump').onchange = (e) => jump(+e.target.value)
  if ($('group')) $('group').onchange = (e) => group(+e.target.value)
  $('grip').onpointerdown = (e) => {
    e.target.setPointerCapture(e.pointerId)
    $('grip').onpointermove = (x) => {
      let w = $('workspace'),
        r = w.getBoundingClientRect(),
        v = (isArabic()?$('left').getBoundingClientRect().right-x.clientX:x.clientX-$('left').getBoundingClientRect().left) / r.width
      w.style.setProperty('--mid', Math.max(26, Math.min(50, v * 100)) + '%')
      cm?.refresh()
    }
  }
  $('grip').onpointerup = () => ($('grip').onpointermove = null)
  if (!play() && $('workspace').querySelector('.side.on')) {
    const active = $('workspace').querySelector('.side.on')
    active.parentNode.scrollTop = Math.max(0, active.offsetTop - 260)
  }
  if (phase === 1) setupBlanks()
  if (play())
    document.querySelector('aside').innerHTML = [
      'PostgreSQL',
      'Large directory',
      'MongoDB',
    ]
      .map((x, i) =>
        btn(x, 'jump:' + ids[i], 'side ' + (s.play === i ? 'on' : '')),
      )
      .join('')
  mountEditor()
  if (s.sprint && !exam()) tick()
}
function jump(id) {
  if (exam()) s.exam.current = id
  else if (play()) s.play = ids.indexOf(id)
  else {
    s.id = id
    s.stage = 0
  }
  render()
}
function group(g) {
  let a = packs[g]
  openSet(a.find((i) => !s.passed[i]) ?? a[0])
}
const definitions = {
  'CREATE VIEW': 'Give a query a reusable name',
  AS: 'Begin the defining query',
  INTO: 'Save the result in a variable',
  RETURNS: 'Declare the output type',
  RETURN: 'Send back the value',
  BEGIN: 'Start executable statements',
  DECLARE: 'Define local variables',
  END: 'Close the block',
  SELECT: 'Choose output expressions',
  FROM: 'Name the source table',
  WHERE: 'Filter individual rows',
  CALL: 'Run a procedure',
  LOOP: 'Begin repetition',
  'GROUP BY': 'Put rows with matching keys together',
  'ORDER BY': 'Specify result order',
  IF: 'Test a condition',
  UPDATE: 'Modify existing rows',
  LIMIT: 'Maximum number of rows',
  OFFSET: 'Number of rows to skip',
  DO: 'Run an anonymous block',
  'RAISE NOTICE': 'Print a message',
  LANGUAGE: 'Set the routine language',
}
function annotate(code) {
  return esc(code).replace(
    /§([^§]+)§|\b(CREATE VIEW|RAISE NOTICE|GROUP BY|ORDER BY|SELECT|FROM|WHERE|BEGIN|END|RETURNS|RETURN|INTO|DO|DECLARE|LANGUAGE|CALL|LOOP|IF|LIMIT|OFFSET|UPDATE)\b/g,
    (all, a, b) =>
      '<mark title="' +
      esc(definitions[a || b] || ls.first + ' ' + ls.second) +
      '">' +
      (a || b) +
      '</mark>',
  )
}
function lesson() {
  if (play())
    return (
      '<h1>Playground</h1><p>Build and run your own script. Each run starts from the sample data. Keep related statements together.</p>' +
      explore() +
      btn('Load starter script', 'starter') +
      block(
        'Your script stays in this browser. PostgreSQL uses a local engine. MongoDB supports a subset of mongosh commands.',
      )
    )
  const steps =
    page === 'Learn'
      ? tabs(['1 Example', '2 Fill gaps', '3 Your turn'], phase, 'stage')
      : ''
  const title =
    '<div class="spread">' +
    tag(label(t.g), t.g === 4 ? 'purple' : t.g > 4 ? 'warn' : '') +
    btn('Code ↓', 'toCode', 'mobile tiny') +
    '</div><h1>' +
    esc(t.title) +
    '</h1>'
  if (exam())
    return (
      title +
      '<p>' +
      esc(t.q) +
      '</p>' +
      block(
        paper
          ? 'Write on paper or type a draft. Mark against the rubric after submitting.'
          : t.g === 4
            ? 'Write Java fragments. Self-mark after submission.'
            : 'Run to inspect output. Grading and solutions appear after submission.',
      ) +
      explore()
    )
  const extra =
    btn('Visual walkthrough', 'visual', 'tiny') +
    btn('Explore data', 'data', 'tiny')
  if (phase === 0)
    return (
      steps +
      title +
      block(esc(concepts[t.id])) +
      '<details><summary>What is this lab about?</summary>' +
      esc(intro[t.g]) +
      '</details><div class="eyebrow">Worked example</div><h3>' +
      esc(ls.question) +
      '</h3><div class="guide"><b>1 · Read the request</b><br>' +
      esc(ls.first) +
      '</div><div class="guide"><b>2 · Build the answer</b><br>' +
      esc(ls.second) +
      '</div><div class="row">' +
      extra +
      '</div>' +
      block(
        '<b>Predict the result.</b> Read the highlighted code in the editor. ' +
          (t.g === 4
            ? 'Identify the owner or key before revealing the mapping.'
            : 'Run it, change one value and predict the result again.'),
        'warn',
      ) +
      btn('Fill the gaps →', 'stage:1', 'prime') +
      '<details><summary>Expected result</summary>' +
      esc(ls.expect) +
      '</details>'
    )
  if (phase === 1)
    return (
      steps +
      title +
      '<p>' +
      esc(ls.question) +
      '</p><small>Complete the missing syntax. Each blank turns green when correct.</small><pre id="blanks">' +
      esc(ls.template).replace(
        /§([^§]+)§/g,
        (_, a) =>
          '<input class="blank" aria-label="Missing syntax" data-a="' +
          a +
          '" style="width:' +
          Math.min(24, a.length + 3) +
          'ch" autocomplete="off" spellcheck="false">',
      ) +
      '</pre><div id="feedback"></div><div class="row">' +
      btn('Hint', 'hint', 'tiny') +
      btn('Check gaps', 'checkgap', 'tiny') +
      btn('Your turn →', 'stage:2', 'prime') +
      '</div>'
    )
  return (
    steps +
    title +
    tabs(['Computer', 'Paper'], paper ? 1 : 0, 'paper') +
    '<h3>Write it from memory</h3><p>' +
    esc(t.q) +
    '</p><div class="row">' +
    extra +
    '</div>' +
    explore() +
    '<details><summary>Need a hint?</summary>' +
    block(esc(t.h), 'purple') +
    '</details><div class="row">' +
    btn('Compare solution', 'solution') +
    btn('Worked example', 'backdemo', 'tiny') +
    '</div>' +
    (s.passed[t.id] ? block('Passed · ' + esc(s.passed[t.id]), 'ok') : '')
  )
}
function setupBlanks() {
  let a = [...document.querySelectorAll('.blank')]
  for (let el of a)
    el.oninput = () => {
      let good = a.filter((x) => {
        let ok =
          (t.g >= 4 ? x.value.trim() : x.value.trim().toLowerCase()) ===
          (t.g >= 4 ? x.dataset.a : x.dataset.a.toLowerCase())
        x.className = 'blank ' + (ok ? 'ok' : '')
        return ok
      })
      $('feedback').innerHTML = block(
        good.length +
          ' / ' +
          a.length +
          (good.length === a.length
            ? ' · Ready for the independent task.'
            : ''),
        good.length === a.length ? 'ok' : 'info',
      )
      if (good.length === a.length) {
        s.guided[t.id] = 1
        save()
        if (cm) cm.setValue(ls.code)
      }
    }
}
function editorShell() {
  const guided = phase === 1,
    java = t.g === 4
  return (
    '<div class="spread toolbar"><b>' +
    (paper
      ? 'Paper draft'
      : java
        ? 'Java · self-check'
        : t.g >= 5
          ? 'MongoDB · simulator'
          : t.g === 2
            ? 'PL/pgSQL'
            : 'PostgreSQL') +
    '</b><div class="row">' +
    (!paper
      ? btn('A−', 'smaller', 'tiny') +
        btn('A+', 'larger', 'tiny') +
        (!exam()
          ? btn(
              s.hint ? 'Hints on' : 'Hints off',
              'togglehint',
              'tiny',
              'Ctrl + Space for completion',
            )
          : '')
      : '') +
    btn('⛶', 'expand', 'tiny', 'Expand editor') +
    '</div></div>' +
    '<div class="codearea" id="codearea">' +
    (paper
      ? '<textarea id="draft" class="script" aria-label="Paper answer" placeholder="Write by hand or type from memory…" spellcheck="false"></textarea>'
      : '') +
    '</div>' +
    '<div class="spread runner"><div class="row">' +
    (paper || java
      ? exam()
        ? tag('Self-mark at end')
        : btn(
            phase === 2 ? 'Mark my work' : 'Reveal result',
            phase === 2 ? 'solution' : 'reveal',
            'prime',
          )
      : btn(
          exampleActive
            ? '▷ Run example'
            : exam() || play()
              ? '▷ Run'
              : '▷ Run & check',
          'run',
          'prime',
        )) +
    btn(exampleActive ? 'Restore' : 'Clear', 'clear', 'tiny') +
    '</div><small id="autosave">' +
    (paper
      ? 'Draft saved locally'
      : java
        ? 'Java fragments'
        : exam()
          ? 'Draft autosaved'
          : 'Ctrl + Enter · Fresh data') +
    '</small></div><div class="spread outhead">Output & feedback ' +
    (!exam() && phase === 0
      ? btn('Next step →', 'stage:1', 'tiny')
      : !exam() && phase === 2 && !play()
        ? btn('Solution', 'solution', 'tiny')
        : '') +
    '</div><div class="results" id="output">' +
    (guided
      ? block(
          'Complete the gaps in the lesson. Then run the reconstructed example.',
        )
      : phase === 0
        ? '<small>Hover over highlighted terms for help.</small>' + preMarked()
        : paper || java
          ? '<small>Compare your answer with the rubric when you finish.</small>'
          : '<small>Run your script to see the results here.</small>') +
    '</div>'
  )
}
function preMarked() {
  return '<pre>' + annotate(ls.template) + '</pre>'
}
const baseCode = () =>
  phase === 0
    ? ls.code
    : phase === 1
      ? ls.template.replace(/§[^§]+§/g, '____')
      : draft()[key()] || ''
function wordHint(ed) {
  const c = ed.getCursor(),
    w = ed
      .getLine(c.line)
      .slice(0, c.ch)
      .match(/[a-zA-Z_$@]*$/)[0]
  const words =
    t.g === 4
      ? '@Entity @Table @Id @GeneratedValue @Column @OneToOne @OneToMany @ManyToOne @ManyToMany @JoinColumn @JoinTable mappedBy private public class Integer String Set List'
      : 'db employees students find findOne aggregate insertOne insertMany updateOne updateMany deleteOne deleteMany countDocuments sort skip limit createIndex $gt $lt $gte $lte $sum $group $match $in $or $nin $set $addToSet $push $pull'
  return {
    list: words
      .split(' ')
      .filter((x) => x.toLowerCase().startsWith(w.toLowerCase())),
    from: CM.Pos(c.line, c.ch - w.length),
    to: c,
  }
}
function mountEditor() {
  if (paper) {
    $('draft').value = baseCode()
    $('draft').oninput = () => {
      draft()[key()] = $('draft').value
      save()
    }
    return
  }
  $('codearea').style.setProperty('--font', s.size + 'px')
  const mode =
    t.g === 4 ? 'text/x-java' : t.g > 4 ? 'javascript' : 'text/x-pgsql'
  cm = CM($('codearea'), {
    value: baseCode(),
    mode,
    theme: s.dark || s.lightEditor !== true ? 'material-darker' : 'default',
    lineNumbers: true,
    lineWrapping: true,
    indentUnit: 2,
    tabSize: 2,
    matchBrackets: true,
    autoCloseBrackets: !exam(),
    placeholder: tr('Write your answer here…'),
    extraKeys: {
      'Ctrl-Enter': () => run(),
      'Cmd-Enter': () => run(),
      'Ctrl-Space': (ed) => {
        if (!exam() && s.hint)
          ed.showHint({
            hint: t.g < 4 ? CM.hint.sql : wordHint,
            completeSingle: false,
            tables: {
              employees: ['id', 'name', 'salary', 'dept_id', 'bonus'],
              departments: ['id', 'name'],
              directory: ['id', 'email', 'dept_id'],
            },
          })
      },
      Tab: (ed) => ed.execCommand('insertSoftTab'),
    },
  })
  if (phase === 0)
    cm.getWrapperElement().addEventListener('mouseover', (e) => {
      const term = e.target.textContent.toUpperCase()
      if (definitions[term]) e.target.title = definitions[term]
    })
  cm.on('change', () => {
    stamp++
    if (!exampleActive) {
      draft()[key()] = cm.getValue()
      save()
    }
    $('output').innerHTML =
      '<small>Draft changed. Run again to update the output.</small>'
    if (cm.lastError != null)
      cm.removeLineClass(cm.lastError, 'background', 'mistake')
  })
  cm.refresh()
}
function output(out) {
  if (!out?.length)
    return block(
      'Statement completed. Include a SELECT in your script to inspect the rows.',
      'ok',
    )
  const plans = out.filter((r) => r.cols?.includes('QUERY PLAN'))
  const summary = plans.length
    ? table(
        ['Plan', 'Scan', 'Rows returned', 'Removed by filter', 'Execution ms'],
        plans.map((r, i) => {
          const text = r.rows.map((v) => v['QUERY PLAN']).join(' ')
          return [
            i + 1,
            text.match(
              /(?:Index Only|Index|Seq|Bitmap Heap|Bitmap Index) Scan/,
            )?.[0] || 'See plan',
            text.match(/actual time=[^ ]+ rows=(\d+)/)?.[1] ?? '—',
            text.match(/Rows Removed by Filter: (\d+)/)?.[1] ?? '—',
            text.match(/Execution Time: ([\d.]+)/)?.[1] ?? '—',
          ]
        }),
      ) + '<small>Figures shown when reported. Times vary between runs.</small>'
    : ''
  return (
    summary +
    out
      .map((r) =>
        t.g > 4
          ? pre(JSON.stringify(r, null, 2))
          : r.notes
            ? pre(r.notes.join('\n'))
            : '<small>' +
              r.total +
              ' row' +
              (r.total === 1 ? '' : 's') +
              (r.total > 50 ? ' · first 50 shown' : '') +
              '</small>' +
              table(
                r.cols,
                r.rows.map((row) => r.cols.map((c) => row[c])),
              ),
      )
      .join('')
  )
}
function boot() {
  ready = false
  status()
  let url = URL.createObjectURL(new Blob([engine], { type: 'text/javascript' }))
  worker = new Worker(url)
  worker.onmessage = ({ data: d }) => {
    if (d.ready) {
      URL.revokeObjectURL(url)
      ready = true
      status()
      return
    }
    if (!ready) {
      if ($('status')) $('status').textContent = 'Engine unavailable'
      return
    }
    clearTimeout(runTimeout)
    busy = false
    status()
    pending?.(d)
  }
  worker.onerror = () => {
    busy = false
    ready = false
    clearTimeout(runTimeout)
    pending?.({ error: 'Engine stopped. Reload to restart.' })
    if ($('status')) $('status').textContent = 'Engine unavailable'
  }
  worker.postMessage({ wasm, data })
}
const request = (task, code, check) =>
  new Promise((resolve) => {
    pending = resolve
    busy = true
    status()
    worker.postMessage({
      code,
      id: task.id,
      mongo: task.g > 4,
      start: task.id === 35,
      big: task.g === 3,
      answer: check ? task.a : null,
      variant: !!task.variant,
    })
    runTimeout = setTimeout(() => {
      worker.terminate()
      busy = false
      resolve({
        error:
          'Stopped after 15 seconds. Check loop exits. The engine is restarting.',
      })
      boot()
    }, 15000)
  })
function reason(e) {
  if (/syntax|end of input|unterminated/i.test(e))
    return 'Check the first reported token, then the preceding comma, semicolon, quotes and closing brackets.'
  if (/column/i.test(e))
    return 'Check the column spelling and any table aliases in Explore data.'
  if (/relation|does not exist/i.test(e))
    return 'Run the definition and its use together. Each run starts with fresh sample data.'
  return t.h
}
function checks(d) {
  return d.tests
    .map(
      (x) =>
        '<div class="' +
        (x.ok ? 'ok' : 'bad') +
        '" style="padding:5px 9px">' +
        (x.ok ? '✓ ' : '× ') +
        esc(x.label) +
        (x.ok ? '' : ' · ' + esc(x.tip)) +
        '</div>',
    )
    .join('')
}
async function run() {
  if (paper || t.g === 4 || !cm) return
  const o = $('output'),
    code = cm.getValue().trim(),
    id = ++stamp
  if (!code) {
    o.innerHTML = block('Write an answer first.', 'warn')
    return
  }
  if (phase === 1 && code.includes('____')) {
    o.innerHTML = block('Complete the gaps first.', 'warn')
    return
  }
  if (busy) {
    stamp--
    return
  }
  o.innerHTML = '<small>Starting local database…</small>'
  for (let i = 0; !ready && i < 150 && stamp === id; i++)
    await new Promise((r) => setTimeout(r, 100))
  if (id !== stamp) return
  if (!ready) {
    o.textContent = 'Engine still starting. Try again in a moment.'
    return
  }
  const check = !play() && !exam() && !exampleActive
  o.textContent = 'Running…'
  const d = await request(t, code, check)
  if (id !== stamp) return
  if (d.error) {
    o.innerHTML =
      block(esc(d.error), 'bad') +
      (exam() ? '' : block(esc(reason(d.error)), 'warn'))
    if (d.position) {
      cm.lastError = cm.posFromIndex(+d.position - 1).line
      cm.addLineClass(cm.lastError, 'background', 'mistake')
    }
    if (check) mark(t.id, false)
  } else {
    let feedback = ''
    if (check) {
      const pass = d.tests.every((x) => x.ok)
      mark(t.id, pass)
      feedback =
        '<div class="spread">' +
        tag(pass ? 'Checks passed' : 'Try again', pass ? 'ok' : 'bad') +
        btn(
          pass ? 'Next task →' : 'Compare',
          '' + (pass ? 'next' : 'solution'),
          'tiny',
        ) +
        '</div><details ' +
        (pass ? '' : 'open') +
        '><summary>' +
        d.tests.filter((x) => x.ok).length +
        ' / ' +
        d.tests.length +
        ' checks</summary>' +
        checks(d) +
        '</details>'
    } else if (exampleActive && code === ls.code.trim())
      feedback = '<div class="tag">Expected · ' + esc(ls.expect) + '</div>'
    o.innerHTML =
      feedback +
      output(d.out) +
      (d.expected
        ? '<details><summary>Expected output</summary>' +
          output(d.expected) +
          '</details>'
        : '')
  }
  o.scrollTop = 0
  if (check) document.querySelector('aside').innerHTML = leftNav()
  if (innerWidth < 700) o.scrollIntoView({ block: 'nearest' })
}
const employees = [
  [1, 'Ahmed', 12, 5000, null],
  [2, 'Sara', 14, 4000, 300],
  [3, 'Omar', 12, 7000, 200],
  [4, 'Ali', 10, 6000, null],
  [5, 'Mona', 12, 8000, 500],
  [6, 'Noor', null, 4500, null],
]
const students = [
  [1, 'Saif', 3.8, 'CS', 'Java', 'Cairo'],
  [2, 'Omar', 3.2, 'CS', 'Java, SQL', 'Giza'],
  [3, 'Salma', 3.9, 'AI', 'SQL', 'Cairo'],
]
const docs = [
  [1, 'Sarah Ahmed', 'Marketing', 5500],
  [2, 'Mohamed Alaa', 'IT', 18000, 'Developer', 2980],
  [3, 'Noor', 'HR', 9000, 'Manager'],
  [4, 'Adam', 'IT', 5000],
  [5, 'Hana', 'Sales', 6000],
  [6, 'Mona', 'IT', 7500],
]
function explore(open = false) {
  const fold = (name, html) =>
    '<details ' +
    (open ? 'open' : '') +
    '><summary>' +
    name +
    '</summary>' +
    html +
    '</details>'
  if (t.g === 4 && exam())
    return '<small>Use the entity names and ownership described in this question.</small>'
  if (t.g === 4)
    return fold(
      'Entity relationships',
      '<div class="diagram"><b>Department</b> 1 → N <b>Employee</b> 1 → 1 <b>Profile</b></div><p>Employee and Skill link through employee_skills, a table with two foreign keys.</p>',
    )
  if (t.g === 3)
    return fold(
      'directory · 20,000 rows',
      '<small>id int, email text, dept_id int. No initial indexes. IDs 1 to 20000, dept_id = id % 50.</small>' +
        table(
          ['id', 'email', 'dept_id'],
          [1, 2, 3, 51, 20000].map((i) => [i, 'user' + i + '@uni.edu', i % 50]),
        ),
    )
  if (t.g > 4)
    return (
      fold(
        'students · 3 documents',
        table(
          ['_id', 'name', 'gpa', 'major', 'skills[]', 'address.city'],
          students,
        ),
      ) +
      fold(
        'employees · ' + (t.id === 35 ? 'empty' : '6 documents'),
        t.id === 35
          ? 'Start with an empty employees collection.'
          : table(
              ['_id', 'name', 'department', 'salary', 'role', 'nationalId'],
              docs.map((r) => [...r, ...Array(6 - r.length).fill('—')]),
            ),
      )
    )
  return (
    fold(
      'employees · 6 rows',
      '<small>id int PK, name text, dept_id int FK, salary int, bonus int</small>' +
        table(['id', 'name', 'dept_id', 'salary', 'bonus'], employees),
    ) +
    fold(
      'departments · 4 rows',
      '<small>id int PK, name text UNIQUE</small>' +
        table(
          ['id', 'name'],
          [
            [10, 'Sales'],
            [12, 'IT'],
            [14, 'HR'],
            [16, 'Legal'],
          ],
        ),
    ) +
    '<div class="diagram"><b>departments.id</b><span>1 → many</span><b>employees.dept_id</b></div>'
  )
}
function visual(step = 0) {
  let html = '',
    n = 3
  const diagram = (words) =>
    '<div class="diagram">' +
    words
      .map(
        (w, i) =>
          '<b class="' + (i === step ? 'current' : '') + '">' + w + '</b>',
      )
      .join(' → ') +
    '</div>'
  if (t.g === 1) {
    html =
      diagram(['Create', 'Update', 'Refresh']) +
      table(
        ['Base salary', 'View', 'Snapshot'],
        [[step ? 5500 : 5000, step ? 5500 : 5000, step === 2 ? 5500 : 5000]],
      ) +
      pre(
        [
          'CREATE VIEW v AS SELECT salary FROM employees WHERE id=1;\nCREATE MATERIALIZED VIEW snap AS SELECT * FROM v;',
          'UPDATE employees SET salary=5500 WHERE id=1;',
          'REFRESH MATERIALIZED VIEW snap;',
        ][step],
      ) +
      block(
        [
          'Both views begin with the same value.',
          'Only the base table and live query reflect this change.',
          'The refresh recomputes the stored copy.',
        ][step],
      )
  } else if (t.g === 2) {
    n = 6
    html =
      '<h3>Trace a running total</h3>' +
      pre('total := 0;\nFOR i IN 1..5 LOOP\n  total := total + i;\nEND LOOP;') +
      block(
        step
          ? 'Pass ' +
              step +
              ' · ' +
              (step * (step - 1)) / 2 +
              ' + ' +
              step +
              ' = ' +
              (step * (step + 1)) / 2
          : 'Before the loop, total is zero.',
        'purple',
      ) +
      table(
        ['i', 'total before', 'total after'],
        Array.from({ length: step }, (_, i) => [
          i + 1,
          (i * (i + 1)) / 2,
          ((i + 1) * (i + 2)) / 2,
        ]),
      ) +
      '<p>FOR controls the counter. A WHILE loop needs an explicit increment. A basic LOOP also needs an exit condition.</p>'
    if (![15, 16, 17].includes(t.id))
      html =
        block(ls.first + ' ' + ls.second) +
        pre(ls.code) +
        '<div class="line"></div>' +
        html
  } else if (t.g === 3) {
    if (t.id < 24) {
      n = 2
      html =
        diagram(['Scan table', 'Use index']) +
        block(
          step
            ? 'A B-tree can locate key 75 and follow a pointer to its row. The planner may still choose another plan.'
            : 'With no index on id, a sequential scan tests each row against id = 75.',
        ) +
        pre(
          step
            ? 'B-tree → key 75 → matching row'
            : '1   2   3   …   75   …   20,000',
        ) +
        '<p>Run the plan example in Lab 7 to see measured times. A node’s actual rows are its output. For a scan, also look for Rows Removed by Filter.</p>'
    } else
      html =
        diagram(['Page 1', 'Page 2', 'Page 3']) +
        table(
          ['Offset', 'Last ID', 'IDs returned'],
          [
            [
              step * 4,
              step * 4,
              Array.from({ length: 4 }, (_, i) => step * 4 + i + 1).join(', '),
            ],
          ],
        ) +
        pre(
          'ORDER BY id LIMIT 4 OFFSET ' +
            step * 4 +
            ';\nWHERE id > ' +
            step * 4 +
            ' ORDER BY id LIMIT 4;',
        )
  } else if (t.g === 4) {
    html =
      tabs(['One to one', 'One to many', 'Many to many'], step, 'visual') +
      block(
        [
          'The profile holds a unique employee_id.',
          'Employee holds dept_id. The department has a list.',
          'The owner specifies both keys of the bridge.',
        ][step],
      ) +
      pre(tasks[[28, 27, 29][step]].a) +
      '<p>Which entity owns the mapping?</p>' +
      [
        'EmployeeProfile',
        'Employee',
        'Employee declaring the join table',
        'Department',
        'Skill',
      ]
        .map((x, i) => btn(x, 'owner:' + i + ',' + step, 'tiny'))
        .join(' ') +
      '<div id="ownerResult"></div>'
  } else if (t.g >= 5) {
    n = 5
    html =
      diagram(['Input', '$match', '$group', '$sort', '$limit']) +
      pre(
        [
          'db.employees',
          '{$match:{salary:{$gt:5500}}}',
          '{$group:{_id:"$department",n:{$sum:1}}}',
          '{$sort:{n:-1,_id:1}}',
          '{$limit:1}',
        ][step],
      ) +
      (step < 2
        ? table(
            ['name', 'salary', 'department'],
            docs
              .filter((x) => !step || x[3] > 5500)
              .map((r) => [r[1], r[3], r[2]]),
          )
        : table(
            ['_id', 'n'],
            [
              ['IT', 2],
              ['HR', 1],
              ['Sales', 1],
            ].slice(0, step === 4 ? 1 : 3),
          )) +
      block(
        [
          'Start with all six documents.',
          'Four staff earn more than 5500.',
          'One row per department. The two IT staff combine.',
          'IT ranks first. The secondary key breaks ties.',
          'Keep the largest group.',
        ][step],
      )
  } else
    html =
      diagram(['FROM', 'WHERE', 'SELECT']) +
      table(
        step === 2 ? ['name'] : ['id', 'name', 'dept_id'],
        employees
          .filter((r) => !step || r[2] === 12)
          .map((r) => (step === 2 ? [r[1]] : r.slice(0, 3))),
      ) +
      pre('SELECT name FROM employees WHERE dept_id=12;')
  dialog(
    'Visual walkthrough · ' + groups[t.g],
    '<div class="flash">' +
      html +
      '</div><div class="spread footer">' +
      btn('Restart', 'visual:0') +
      '<small>' +
      (step + 1) +
      ' / ' +
      n +
      '</small>' +
      btn(
        step === n - 1 ? 'Replay' : 'Step →',
        'visual:' + ((step + 1) % n),
        'prime',
      ) +
      '</div>',
  )
}
const reference = () => {
  dialog(
    'Syntax guide',
    `<p>Open a topic for a complete example. Use the lab numbers to keep the languages separate.</p>
 <details><summary>PostgreSQL essentials · replacing Oracle habits</summary>` +
      pre(`varchar(n) instead of VARCHAR2(n) • numeric instead of NUMBER
COALESCE(x,0) replaces NVL(x,0) • CURRENT_TIMESTAMP for current date and time
SELECT 1;   -- no DUAL
SELECT DISTINCT lower(name) FROM employees
WHERE name IS NOT NULL ORDER BY lower(name) LIMIT 3;
SELECT current_date - DATE '2026-01-01'; -- days
CREATE SEQUENCE ticket START 10 INCREMENT 2 NO CYCLE;
SELECT nextval('ticket');
ALTER TABLE employees ALTER COLUMN salary TYPE numeric;
ALTER TABLE employees ADD CONSTRAINT positive CHECK(salary > 0);
ALTER TABLE employees DROP CONSTRAINT positive;
ALTER TABLE employees DROP COLUMN bonus;
DROP TABLE IF EXISTS employees;
-- Write SELECT → FROM/JOIN → WHERE → GROUP BY → HAVING → ORDER BY → LIMIT/OFFSET
-- COUNT, SUM, AVG, MAX and MIN ignore null inputs. COUNT(*) counts rows.
-- Use LEFT JOIN ... ON in place of Oracle (+). Use RAISE NOTICE for output.`) +
      `</details>
 <details><summary>Lab 9 · NoSQL essentials</summary><p>Database → collection → document → field. A BSON document has a unique _id. Tables correspond to collections and rows to documents. MongoDB permits varied fields. Choose embedding for bounded data read together, references for shared or independently updated data.</p><p>SQL is useful for joins and relational constraints. NoSQL models include document, key-value, wide-column and graph. Scale up by adding resources to one server, out by adding servers.</p><p>During a network partition, CAP forces a tradeoff between a consistent latest value and availability. ACID means atomicity, consistency, isolation and durability. BASE means basically available, soft state and eventual consistency. MongoDB supports transactions, read concern and write concern. Majority write concern waits for majority acknowledgment.</p>` +
      pre(`show dbs
use mydb
show collections
db.students.insertOne({name:"Ali",gpa:3})
db.students.find({major:{$in:["CS","AI"]}})
db.students.find({gpa:{$not:{$lt:3}},phone:{$exists:true}})
db.students.updateOne({name:"Ali"},{$inc:{gpa:0.2}})
db.students.updateOne({name:"Ali"},{$unset:{phone:""}})
db.students.updateOne({name:"Ali"},{$push:{skills:"SQL"}})
db.students.deleteMany({gpa:{$lt:1}})
// Shell only: db.students.drop() removes a collection
// db.dropDatabase() removes the selected database`) +
      `</details>` +
      groups
        .map(
          (g, i) =>
            '<h2>' +
            label(i) +
            '</h2>' +
            tasks
              .filter((x) => x.g === i)
              .map(
                (x) =>
                  '<details><summary>' +
                  esc(x.title) +
                  '</summary>' +
                  esc(x.q) +
                  pre(x.a) +
                  esc(x.why) +
                  '</details>',
              )
              .join(''),
        )
        .join(''),
  )
}
function solution() {
  const self = paper || t.g === 4
  dialog(
    self ? 'Self-check' : 'Compare your approach',
    '<p>' +
      esc(t.q) +
      '</p><h3>Your draft</h3>' +
      pre(draft()[key()] || 'Use your handwritten answer.') +
      '<h3>One solution</h3>' +
      pre(t.a) +
      block(esc(t.why), 'ok') +
      block(
        'Check the required construct, the conditions and the final output. Equivalent correct solutions are possible.',
        'warn',
      ) +
      '<div class="row">' +
      btn('Review later', 'miss') +
      (self
        ? btn('I got it right', 'correct', 'prime')
        : btn('Retry', 'close', 'prime')) +
      '</div>',
  )
}
function sessionDescription() {
  return (
    '<div class="row">' +
    tag('7 tasks') +
    tag('25 minutes', 'purple') +
    tag('Labs 5–10', 'ok') +
    '</div>'
  )
}
function examPage() {
  main.innerHTML =
    '<div class="hero"><div class="card"><h1>Mock exam</h1>' +
    sessionDescription() +
    '<p class="section">One view task, two PL/pgSQL tasks and one question from each remaining lab. Each set favors unseen questions from a separate challenge bank.</p>' +
    block(
      'No hints or model answers during the exam. Your answers and deadline are saved locally. The timer continues if you close the page.',
    ) +
    '<div class="row">' +
    btn('Start computer exam', 'begin:0', 'prime') +
    btn('Start paper exam', 'begin:1') +
    '</div></div><div class="card"><h2>How scoring works</h2><p>Two points per task. On computer, earn one for the required structures and one for passing the result checks. You can review alternative solutions after submitting.</p><p>Java and handwritten tasks use a self-marking rubric. Unfinished or partially correct work goes to your revision sheet.</p></div></div>' +
    section('Past attempts') +
    history()
}
function history() {
  return s.results.length
    ? s.results
        .map(
          (r, i) =>
            '<div class="card spread"><b>' +
            new Date(r.time).toLocaleString() +
            ' · ' +
            (r.paper ? 'Paper' : 'Computer') +
            '</b><span>' +
            r.score +
            ' / 14</span>' +
            btn('Review', 'history:' + i) +
            '</div>',
        )
        .join('')
    : '<p class="sub">Completed exams will appear here.</p>'
}
function begin(paper) {
  let ids = []
  for (let g = 1; g <= 6; g++) {
    let a = packs[g].slice()
    for (let j = 0; j < (g === 2 ? 2 : 1); j++) {
      const fewest = Math.min(
          ...a.map((id) => s.used.filter((i) => i === id).length),
        ),
        pool = a.filter(
          (id) => s.used.filter((i) => i === id).length === fewest,
        )
      let id = pool[Math.floor(Math.random() * pool.length)]
      ids.push(id)
      a = a.filter((i) => i !== id)
    }
  }
  s.sprint = null
  s.exam = {
    ids,
    current: ids[0],
    end: Date.now() + 1500000,
    paper,
    answers: {},
  }
  go('Exam')
}
function tick() {
  if (s.exam && $('clock')) {
    const seconds = Math.max(0, Math.ceil((s.exam.end - Date.now()) / 1000))
    $('clock').textContent =
      String(Math.floor(seconds / 60)).padStart(2, '0') +
      ':' +
      String(seconds % 60).padStart(2, '0')
    if ((!seconds || s.exam.submitted) && !graded)
      setTimeout(() => finish(true), 0)
  }
  if (s.sprint && $('sprint')) {
    const n = Math.max(0, Math.ceil((s.sprint - Date.now()) / 1000))
    $('sprint').textContent =
      'Review · ' + Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0')
  }
}
setInterval(tick, 1000)
async function finish(auto = false) {
  if (
    !exam() ||
    graded ||
    (!auto && !confirm(tr('Submit your seven answers now?')))
  )
    return
  const r = s.exam
  graded = true
  r.submitted = true
  save()
  stamp++
  close()
  document.querySelector('header').inert = true
  main.innerHTML =
    '<div class="wrap card"><h2>Checking your answers</h2><p id="counting">Preparing your marking guide…</p></div>'
  r.tests = {}
  r.marks = {}
  for (let id of r.ids) {
    let task = bank[id],
      answer = r.answers[id]?.trim()
    if (r.paper || task.g === 4) {
      r.marks[id] = null
      continue
    }
    if (!answer) {
      r.marks[id] = 0
      r.tests[id] = { error: 'No code submitted.' }
      continue
    }
    $('counting').textContent = 'Checking ' + task.title
    for (let k = 0; k < 200 && (busy || !ready); k++)
      await new Promise((res) => setTimeout(res, 100))
    if (!ready || busy) {
      r.marks[id] = null
      continue
    }
    const d = await request(task, answer, true)
    r.tests[id] = { tests: d.tests, error: d.error }
    r.marks[id] = d.error
      ? 0
      : Number(d.tests[0].ok) + Number(d.tests.slice(1).every((x) => x.ok))
  }
  s.review = r
  s.exam = null
  graded = false
  s.used.push(...r.ids)
  save()
  document.querySelector('header').inert = false
  header()
  grade(r)
}
function grade(r, readonly = false) {
  main.className = 'wrap'
  main.innerHTML =
    '<div class="spread"><h1>' +
    (readonly ? 'Exam review' : 'Mark your exam') +
    '</h1>' +
    btn(readonly ? 'Back to exams' : 'Save marks', 'record', 'prime') +
    '</div>' +
    block(
      readonly
        ? 'Saved score · ' + r.score + ' / 14'
        : 'Give 1 point for correct structure and 1 for the correct result. Review any automated score before saving. A dash means self-marking is required. Every question needs a mark.',
    ) +
    r.ids
      .map((id, i) => {
        const x = bank[id],
          d = r.tests[id]
        return (
          '<div class="card footer" id="mark' +
          id +
          '"><div class="spread"><h3>' +
          (i + 1) +
          '. ' +
          label(x.g) +
          '</h3>' +
          (readonly
            ? tag(r.marks[id] + ' / 2')
            : '<select aria-label="Score for question ' +
              (i + 1) +
              '" data-mark="' +
              id +
              '">' +
              opts([-1, 0, 1, 2], r.marks[id] ?? -1, (n) =>
                n === -1 ? '— Mark' : n + ' / 2',
              ) +
              '</select>') +
          '</div><p>' +
          esc(x.q) +
          '</p>' +
          pre(r.answers[id] || 'Compare your handwritten answer below.') +
          (d?.error ? block(esc(d.error), 'bad') : d ? checks(d) : '') +
          '<h3 class="section">Model answer</h3>' +
          pre(x.a) +
          '</div>'
        )
      })
      .join('') +
    '<div class="footer">' +
    btn(readonly ? 'Back to exams' : 'Save marks', 'record', 'prime') +
    '</div>'
  document.querySelectorAll('[data-mark]').forEach(
    (el) =>
      (el.onchange = () => {
        r.marks[el.dataset.mark] = +el.value < 0 ? null : +el.value
        save()
      }),
  )
  window.scrollTo(0, 0)
}
function record() {
  const r = s.review
  if (!r) return go('Exam')
  const id = r.ids.find((i) => r.marks[i] == null)
  if (id != null) {
    $('mark' + id).scrollIntoView()
    $('mark' + id)
      .querySelector('select')
      .focus()
    return
  }
  r.score = Object.values(r.marks).reduce((a, b) => a + b, 0)
  r.time = Date.now()
  for (let i of r.ids) mark(i, r.marks[i] === 2, 'exam')
  s.results.unshift(r)
  s.review = null
  go('Revise')
  dialog(
    'Your score · ' + r.score + ' / 14',
    '<p>Tasks below full marks have been added to your weak topics.</p>' +
      btn('Review exam', 'history:0', 'prime'),
  )
}
function revise() {
  let a = [...new Set([...focus(), ...marked(s.stars), ...marked(s.mistakes)])]
  main.innerHTML =
    '<div class="spread"><h1>Revision desk</h1><div class="row">' +
    btn('Syntax guide', 'ref') +
    btn('Practise weak topics', 'weak', 'prime') +
    '</div></div>' +
    '<div class="card"><div class="spread"><h2>One hour left?</h2>' +
    btn('Start 60-minute timer', 'speed', 'prime') +
    '</div><p>Read the rule, predict the example, then write the independent task from memory. The timer is a guide. Move between topics freely.</p>' +
    [
      [0, 2, 5],
      [1, 9, 8],
      [2, 18, 20],
      [3, 25, 7],
      [4, 27, 8],
      [5, 31, 4],
      [6, 41, 8],
    ]
      .map(
        ([g, id, min]) =>
          '<details><summary>' +
          min +
          ' min · ' +
          label(g) +
          '</summary>' +
          block(intro[g]) +
          pre(lessons[id].code) +
          block('Remember · ' + tasks[id].h + ' ' + tasks[id].why, 'warn') +
          btn('Attempt ' + tasks[id].title, 'drill:' + id) +
          '</details>',
      )
      .join('') +
    '</div>' +
    section('Personal revision sheet') +
    (a.length
      ? a
          .map(
            (id) =>
              '<details class="card"><summary>' +
              label(tasks[id].g) +
              ' · ' +
              esc(tasks[id].title) +
              ' · ' +
              (s.mistakes[id] || 0) +
              ' misses</summary>' +
              block(tasks[id].h) +
              pre(tasks[id].a) +
              esc(tasks[id].why) +
              '<div>' +
              btn('Retry', 'drill:' + id) +
              '</div></details>',
          )
          .join('')
      : '<p>Missed or saved exercises will appear here with their solution and key rule.</p>') +
    section('Exam results') +
    history()
}
function speed() {
  s.sprint = Date.now() + 3600000
  s.queue = [2, 9, 18, 25, 27, 31, 41]
  openSet(2, 'Learn', 0, 'hour')
}
function endSet() {
  if (exam()) return finish()
  dialog(
    'Set summary · ' + total(ids) + ' / ' + ids.length,
    ids
      .map(
        (id) =>
          '<p>' +
          btn(
            (s.passed[id] ? '✓ ' : '○ ') + esc(tasks[id].title),
            'jump:' + id,
          ) +
          '</p>',
      )
      .join('') + btn('Home', 'Home', 'prime'),
  )
}
function action(cmd) {
  if(cmd==='language'){toggle();cm?.setOption('placeholder',tr('Write your answer here…'));cm?.refresh();return}
  const [f, v] = cmd.split(':'),
    n = +v
  if (s.review && f !== 'record' && f !== 'theme')
    return dialog(
      'Save your marks first',
      'Select a score for each question and choose Save marks. Your answers will stay in Exam results.',
    )
  if (modes.includes(f)) {
    if (f === 'Learn' || f === 'Practise')
      return openSet(s.id, f, f === 'Learn' ? 0 : 2, s.track)
    return go(f)
  }
  switch (f) {
    case 'resume':
      return go(s.mode)
    case 'group':
      return group(n)
    case 'fast':
      return openSet(short.find((i) => !s.passed[i]) ?? 7, 'Learn', 0, 'fast')
    case 'weak':
    case 'stars': {
      let a = f === 'weak' ? focus() : marked(s.stars)
      if (!a.length)
        return dialog(
          'Your list is empty',
          'Use ☆ Save to bookmark an exercise or Review later to flag it.',
        )
      s.queue = a
      return openSet(a[0], 'Practise', 2, f)
    }
    case 'toCode':
      $('right').scrollIntoView({ block: 'start' })
      return
    case 'jump':
      return jump(n)
    case 'drill':
      return openSet(n, 'Practise', 2)
    case 'stage':
      s.stage = n
      return render()
    case 'backdemo':
      return openSet(t.id, 'Learn', 0, s.track)
    case 'theme':
      s.dark = !s.dark
      s.lightEditor = !s.dark
      save()
      header()
      cm?.setOption('theme', s.dark ? 'material-darker' : 'default')
      return
    case 'next':
      return ids.indexOf(t.id) === ids.length - 1
        ? endSet()
        : jump(ids[ids.indexOf(t.id) + 1])
    case 'prev':
      return jump(ids[ids.indexOf(t.id) - 1])
    case 'paper':
      s.paper = !!n
      return render()
    case 'star':
    case 'flag': {
      let o = f === 'star' ? s.stars : s.flags
      if (o[t.id]) delete o[t.id]
      else o[t.id] = 1
      save()
      document.querySelector('aside').innerHTML = leftNav()
      document.querySelector('[data-do="' + f + '"]').textContent =
        f === 'star'
          ? o[t.id]
            ? '★ Saved'
            : '☆ Save'
          : o[t.id]
            ? '✓ Review'
            : 'Review later'
      return
    }
    case 'rail':
      s.fold = !s.fold
      $('workspace').classList.toggle('fold', s.fold)
      cm?.refresh()
      save()
      return
    case 'expand':
      $('right').classList.toggle('full')
      cm?.refresh()
      return
    case 'larger':
    case 'smaller':
      s.size = Math.max(11, Math.min(26, s.size + (f === 'larger' ? 1 : -1)))
      $('codearea').style.setProperty('--font', s.size + 'px')
      cm?.refresh()
      save()
      return
    case 'togglehint':
      s.hint = !s.hint
      document.querySelector('[data-do="togglehint"]').textContent = s.hint
        ? 'Hints on'
        : 'Hints off'
      save()
      return
    case 'clear':
      if (cm) cm.setValue(exampleActive ? baseCode() : '')
      else {
        $('draft').value = ''
        $('draft').oninput()
      }
      return
    case 'run':
      return run()
    case 'starter':
      if (!cm.getValue() || confirm(tr('Replace your current script?')))
        cm.setValue(ls.code)
      return
    case 'hint':
      $('feedback').innerHTML = block(ls.first + ' ' + ls.second, 'purple')
      return
    case 'checkgap':
      document.querySelector('.blank').oninput()
      return
    case 'reveal':
      return dialog('Expected mapping', pre(ls.code) + block(ls.expect))
    case 'data':
      return dialog('Sample data · ' + groups[t.g], explore(true))
    case 'ref':
      return reference()
    case 'solution':
      return solution()
    case 'correct':
    case 'miss':
      mark(t.id, f === 'correct', 'self-checked')
      return render()
    case 'close':
      return close()
    case 'visual':
      return visual(n || 0)
    case 'owner': {
      let [a, b] = v.split(',')
      $('ownerResult').innerHTML =
        a === b
          ? block(
              'Correct. The owner defines the join column or join table.',
              'ok',
            )
          : block('Find the side without mappedBy.', 'warn')
      return
    }
    case 'speed':
      return speed()
    case 'stop':
      s.sprint = null
      save()
      header()
      return
    case 'begin':
      return begin(!!n)
    case 'submit':
      return finish()
    case 'record':
      return record()
    case 'history':
      close()
      page = 'Exam'
      header()
      return grade(s.results[n], true)
  }
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-do]')
  if (b && !b.disabled) action(b.dataset.do)
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && $('right')?.classList.contains('full'))
    action('expand')
})
render()
boot()
