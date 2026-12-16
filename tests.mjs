import { tasks } from './src/tasks.js'
import { bank } from './src/bank.js'
import { lessons, concepts } from './src/lessons.js'
import assert from 'node:assert/strict'
for (const list of [tasks, bank, lessons, concepts])
  assert.equal(list.length, 45)
tasks.forEach((task, id) => {
  const demo = lessons[id]
  assert.ok(
    task.a &&
      task.h &&
      task.q &&
      task.why &&
      demo.expect &&
      bank[id].a &&
      bank[id].q &&
      concepts[id],
    String(id),
  )
  assert.notEqual(demo.code, task.a)
  assert.notEqual(bank[id].a, task.a)
  assert.ok(demo.template.match(/§[^§]+§/g)?.length >= 2)
})
console.log('45 complete lesson sets')
import {arabic,explanations} from './src/ar.js'
assert.equal(arabic.length,tasks.length)
assert.equal(explanations.length,tasks.length)
for(const fields of arabic)assert.ok(fields.length===9&&fields.every(x=>x.trim()))
console.log('Arabic lessons and exam prompts complete')
