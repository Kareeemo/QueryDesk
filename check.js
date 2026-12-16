import { tasks } from './tasks.js'
import { bank } from './bank.js'
import { lessons } from './lessons.js'
document.body.innerHTML = '<pre id="log"></pre>'
const log = document.querySelector('#log')
const worker = new Worker(
  URL.createObjectURL(new Blob([engine], { type: 'text/javascript' })),
)
let checks = []
for (let t of tasks.filter((x) => x.g !== 4)) {
  for (let mode of ['demo', 'practice', 'exam']) {
    const code =
      mode === 'demo'
        ? lessons[t.id].code
        : mode === 'exam'
          ? bank[t.id].a
          : t.a
    checks.push({
      mode,
      code,
      id: t.id,
      variant: mode === 'exam',
      mongo: t.g > 4,
      big: t.g === 3,
      start: t.id === 35,
      answer: mode === 'demo' ? null : code,
    })
  }
}
checks.push(
  { id: 18, mode: 'negative', code: 'SELECT 3;', answer: tasks[18].a },
  {
    id: 18,
    mode: 'negative',
    code: 'CREATE FUNCTION staff_count(p int) RETURNS bigint LANGUAGE plpgsql AS $$ BEGIN RETURN 3; END; $$; SELECT staff_count(12);',
    answer: tasks[18].a,
  },
  {
    id: 41,
    mode: 'order',
    mongo: true,
    code: tasks[41].a.replace('])', ',{$sort:{_id:1}}])'),
    answer: tasks[41].a,
  },
)
let current,
  failures = 0
worker.onmessage = ({ data: d }) => {
  if (current) {
    const ok =
      !d.error &&
      d.out?.length &&
      (current.mode === 'negative'
        ? d.tests.some((t) => !t.ok)
        : !d.tests?.some((t) => !t.ok))
    if (!ok) failures++
    log.textContent +=
      '\n' +
      (ok ? 'PASS ' : 'FAIL ') +
      current.id +
      ' ' +
      current.mode +
      ' ' +
      (d.error || JSON.stringify(d.tests?.filter((x) => !x.ok) || []))
  } else if (d.error) {
    log.textContent = d.error
    return
  }
  current = checks.shift()
  if (!current) {
    log.textContent += '\nFinished with ' + failures + ' failures'
    worker.terminate()
    return
  }
  worker.postMessage(current)
}
worker.postMessage({ wasm, data })
