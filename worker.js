import { PGlite } from '@electric-sql/pglite'
import 'mingo/init/system'
import { Query, aggregate } from 'mingo'
import JSON5 from 'json5'
let pg,
  notes = [],
  large = false
const unpack = async (b) =>
  new Response(
    new Blob([Uint8Array.from(atob(b), (c) => c.charCodeAt(0))])
      .stream()
      .pipeThrough(new DecompressionStream('gzip')),
  ).arrayBuffer()
const seed = `
DROP SCHEMA IF EXISTS lab CASCADE;
CREATE SCHEMA lab;
SET search_path=lab;
CREATE TABLE departments(id int PRIMARY KEY,name text UNIQUE);
INSERT INTO departments VALUES(10,'Sales'),(12,'IT'),(14,'HR'),(16,'Legal');
CREATE TABLE employees(id int PRIMARY KEY,name text,dept_id int REFERENCES departments(id),salary int,bonus int);
INSERT INTO employees VALUES (1,'Ahmed',12,5000,NULL),(2,'Sara',14,4000,300),(3,'Omar',12,7000,200),(4,'Ali',10,6000,NULL),(5,'Mona',12,8000,500),(6,'Noor',NULL,4500,NULL);
`
async function sql(code, big, extra = false) {
  await pg.exec('ROLLBACK; DISCARD TEMP;')
  await pg.exec(seed)
  if (extra)
    await pg.exec(
      "INSERT INTO employees VALUES(7,'Amal',12,5700,50),(8,'Hiba',14,8600,NULL),(9,'Nadia',10,7750,NULL)",
    )
  if (big) {
    if (!large) {
      await pg.exec(
        "CREATE TABLE public.directory AS SELECT i AS id, 'user'||i||'@uni.edu' AS email, i%50 AS dept_id FROM generate_series(1,20000) i; ANALYZE public.directory;",
      )
      large = true
    }
    await pg.exec(
      'CREATE TABLE directory AS SELECT * FROM public.directory; ANALYZE directory;',
    )
  }
  notes = []
  const sets = await pg.exec(code, {
    onNotice: (n) => {
      if (n.severity === 'NOTICE' && notes.length < 40) notes.push(n.message)
    },
  })
  const out = sets
    .filter((s) => s.fields.length)
    .map((s) =>
      s.fields.length
        ? {
            cols: s.fields.map((f) => f.name),
            rows: s.rows.slice(0, 50),
            total: s.rows.length,
          }
        : { affected: s.affectedRows },
    )
  if (notes.length) out.unshift({ notes })
  return out
}
function mongo(input, start, extra = false) {
  let docs = start
    ? []
    : [
        { _id: 1, name: 'Sarah Ahmed', department: 'Marketing', salary: 5500 },
        {
          _id: 2,
          name: 'Mohamed Alaa',
          department: 'IT',
          role: 'Developer',
          salary: 18000,
          nationalId: 2980,
        },
        {
          _id: 3,
          name: 'Noor',
          department: 'HR',
          role: 'Manager',
          salary: 9000,
        },
        { _id: 4, name: 'Adam', department: 'IT', salary: 5000 },
        { _id: 5, name: 'Hana', department: 'Sales', salary: 6000 },
        { _id: 6, name: 'Mona', department: 'IT', salary: 7500 },
      ]
  let students = [
    {
      _id: 1,
      name: 'Saif',
      gpa: 3.8,
      major: 'CS',
      skills: ['Java'],
      address: { city: 'Cairo' },
    },
    {
      _id: 2,
      name: 'Omar',
      gpa: 3.2,
      major: 'CS',
      skills: ['Java', 'SQL'],
      address: { city: 'Giza' },
    },
    {
      _id: 3,
      name: 'Salma',
      gpa: 3.9,
      major: 'AI',
      skills: ['SQL'],
      address: { city: 'Cairo' },
    },
  ]
  if (extra && !start) {
    docs.push({
      _id: 7,
      name: 'Asha',
      department: 'Sales',
      salary: 12000,
      role: 'Manager',
    })
    students.push({
      _id: 4,
      name: 'Lena',
      major: 'AI',
      gpa: 3.65,
      skills: ['Java', 'SQL'],
      address: { city: 'Cairo' },
    })
  }
  const result = []
  for (let line of input
    .trim()
    .replace(/^use\s+mydb\s*;?/, '')
    .split(/;|\n(?=\s*db\.)/)) {
    if (!line.trim()) continue
    const m = line
      .trim()
      .match(/^db\.(employees|students)\.(\w+)\s*\(([\s\S]*)\)$/)
    if (!m)
      throw Error('Use db.employees or db.students and check your parentheses.')
    let [, coll, op, body] = m,
      arr = coll === 'students' ? students : docs
    let [args, ...mods] = body.split(
      /\)\s*\.\s*(?=sort\s*\(|limit\s*\(|skip\s*\()/,
    )
    let [filter = {}, arg] = JSON5.parse('[' + args + ']')
    if (op === 'aggregate') {
      result.push(aggregate(arr, filter))
      continue
    }
    if (op === 'createIndex') {
      result.push({ indexSpec: filter, options: arg })
      continue
    }
    if (['insertMany', 'insertOne'].includes(op)) {
      let items = op === 'insertMany' ? filter : [filter]
      for (const item of items) arr.push({ _id: arr.length + 1, ...item })
      result.push(structuredClone(arr))
      continue
    }
    let matches = new Query(filter).find(arr).all()
    if (op === 'countDocuments') {
      result.push(matches.length)
      continue
    }
    if (op === 'find' || op === 'findOne') {
      let opts = {}
      for (let mod of mods) {
        let [key, val] = mod.split('(')
        opts[key.trim()] = JSON5.parse(val)
      }
      const pipe = []
      if (opts.sort) pipe.push({ $sort: opts.sort })
      if (opts.skip) pipe.push({ $skip: opts.skip })
      if (opts.limit || op === 'findOne')
        pipe.push({ $limit: op === 'findOne' ? 1 : opts.limit })
      if (arg) pipe.push({ $project: arg })
      let rows = aggregate(matches, pipe)
      result.push(op === 'findOne' ? (rows[0] ?? null) : rows)
      continue
    }
    if (!/^(update|delete)(Many|One)$/.test(op))
      throw Error(
        'Unsupported shell method. See the reference for supported examples.',
      )
    if (op.endsWith('One')) matches = matches.slice(0, 1)
    for (let row of matches) {
      if (op.startsWith('delete')) arr.splice(arr.indexOf(row), 1)
      else
        for (let [k, v] of Object.entries(arg))
          for (let [field, val] of Object.entries(v)) {
            if (k === '$set') row[field] = val
            else if (k === '$inc') row[field] = (row[field] || 0) + val
            else if (k === '$push') (row[field] ??= []).push(val)
            else if (k === '$addToSet') {
              if (!(row[field] ??= []).includes(val)) row[field].push(val)
            } else if (k === '$pop')
              val === 1 ? row[field].pop() : row[field].shift()
            else if (k === '$pull')
              row[field] = row[field].filter((x) => x !== val)
            else if (k === '$unset') delete row[field]
            else throw Error('Unsupported update operator ' + k)
          }
    }
    result.push({ matched: matches.length, documents: structuredClone(arr) })
  }
  return result
}
const rules = [
  'select,like,order by',
  'select,coalesce,order by',
  'group by,having',
  'left (outer )?join',
  'select.+select',
  'create table,primary key,unique,not null,references,alter table,insert into',
  'begin|start transaction,savepoint,rollback to,commit',
  'create (or replace )?view,select',
  'temp,or replace,drop view,if exists',
  'create (or replace )?view,create materialized view,refresh materialized view',
  'with no data,refresh materialized view,drop materialized view',
  'do,declare,raise notice',
  'do,%type,into,raise notice',
  'do,%rowtype,into,raise notice',
  'if,elsif|elseif,else,end if',
  'loop,exit when',
  'for,loop',
  'while,loop',
  'function,plpgsql,returns,return,count',
  'function,plpgsql,return,drop function',
  'procedure,plpgsql,update,call',
  'procedure,inout,out,call,drop procedure',
  'explain.+analyze.+create index.+explain.+analyze',
  'create index,explain,reindex,drop index',
  'order by,limit,offset',
  'where,order by,limit',
  '',
  '',
  '',
  '',
  '',
  'find',
  'sort,skip,limit',
  'address.city,skills',
  'countdocuments',
  'use mydb,insertmany,findone',
  'find',
  'updateone',
  'delete',
  'sort,limit',
  'or',
  'aggregate,match,group,sum',
  'addtoset,pull',
  'createindex',
  'aggregate,group,sort,limit',
]
const sorted = [0, 1, 3, 4, 6, 7, 8, 10, 16, 19, 20, 24, 25, 32, 39, 43, 44]
function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical)
  if (value && typeof value === 'object')
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((k) => [k, canonical(value[k])]),
    )
  return value
}
function comparable(o, d) {
  const rows = (a) =>
    sorted.includes(d.id)
      ? a
      : a
          .slice()
          .sort((x, y) => JSON.stringify(x).localeCompare(JSON.stringify(y)))
  return JSON.stringify(
    o.map((r) =>
      d.mongo
        ? d.id === 43
          ? r
          : Array.isArray(r)
            ? rows(r.map(canonical))
            : canonical(r)
        : r.rows
          ? [r.total, rows(r.rows.map((row) => r.cols.map((c) => row[c])))]
          : r,
    ),
  )
}
async function assess(d) {
  const { code, id, answer } = d
  const run = (s, extra = false) =>
    d.mongo ? mongo(s, d.start, extra) : sql(s, d.big, extra)
  const out = await run(code)
  if (!answer) return { out }
  const tests = []
  const add = (label, ok, tip = '') => tests.push({ label, ok: !!ok, tip })
  const clean = code
    .toLowerCase()
    .replace(/\/\*[\s\S]*?\*\/|--[^\n]*|\/\/[^\n]*/g, ' ')
    .replace(/\s+/g, ' ')
  const missing = rules[id].split(',').filter((r) => !new RegExp(r).test(clean))
  if (id === 22 && !clean.includes(d.variant ? '982' : 'user900@uni.edu'))
    missing.push('requested lookup value')
  if (id === 23 && !clean.includes(d.variant ? '14' : '12'))
    missing.push('requested department')
  if (id === 3 && !d.variant && !clean.includes('count')) missing.push('count')
  if (id === 17 && !clean.includes('raise notice')) missing.push('raise notice')
  if (id === 25 && /offset/.test(clean))
    missing.push('keyset comparison without offset')
  if (id === 9 && !clean.includes(d.variant ? 'delete' : 'update'))
    missing.push(d.variant ? 'delete' : 'update')
  if (id === 16 && !d.variant && !clean.includes('insert'))
    missing.push('insert')
  if (id === 14 && !clean.includes('into')) missing.push('select into')
  if (id === 5 && !d.variant && !/identity/.test(clean))
    missing.push('identity')
  add(
    'Required constructs',
    !missing.length,
    'Include ' +
      missing
        .map((r) =>
          r
            .replaceAll('(.+)', ' → ')
            .replaceAll('.+', ' → ')
            .replace('(or replace )?', '')
            .replace('(outer )?', '')
            .replace('|', ' or ')
            .toUpperCase(),
        )
        .join(', ') +
      '.',
  )
  if (id === 18) {
    const name = d.variant ? 'paid_above' : 'staff_count'
    try {
      const info = await pg.query(
        "SELECT p.prorettype::regtype::text AS result,l.lanname FROM pg_proc p JOIN pg_language l ON p.prolang=l.oid WHERE p.oid=to_regprocedure('lab." +
          name +
          "(integer)')",
      )
      const ok =
        info.rows[0]?.lanname === 'plpgsql' &&
        ['integer', 'bigint', 'smallint'].includes(info.rows[0]?.result)
      add(
        'Callable ' + name + '(integer)',
        ok,
        'Define the named PL/pgSQL function with an integer input and a numeric count.',
      )
      if (ok) {
        for (const n of d.variant
          ? [4000, 7000, 8000, 9500]
          : [12, 10, 16, 999]) {
          const r = await pg.query(
            'SELECT ' +
              name +
              '(' +
              n +
              ') AS n,(SELECT count(*) FROM employees WHERE ' +
              (d.variant ? 'salary>' : 'dept_id=') +
              n +
              ') AS expected',
          )
          const row = r.rows[0]
          add(
            'Input ' + n,
            row.n === row.expected,
            'Expected ' +
              row.expected +
              ', received ' +
              row.n +
              '. Use the input in WHERE.',
          )
        }
      }
    } catch (e) {
      add('Function tests', false, e.message)
    }
  }
  if (id === 5) {
    const tbl = d.variant ? 'teams' : 'projects'
    const c = await pg.query(
      "SELECT contype AS k FROM pg_constraint WHERE conrelid=to_regclass('lab." +
        tbl +
        "')",
    )
    const types = c.rows.map((x) => x.k)
    add(
      'Table constraints',
      (d.variant ? ['p', 'u', 'f'] : ['p', 'u', 'f', 'c']).every((k) =>
        types.includes(k),
      ),
      'Check the primary key, uniqueness, foreign key and requested checks.',
    )
  }
  if (id === 9) {
    const names = d.variant ? ['live_n', 'saved_n'] : ['live_pay', 'saved_pay']
    const v = await pg.query(
      "SELECT relname,relkind FROM pg_class WHERE relnamespace='lab'::regnamespace AND relkind IN ('v','m')",
    )
    add(
      'Live and stored objects',
      names.every((n, i) =>
        v.rows.some((r) => r.relname === n && r.relkind === ['v', 'm'][i]),
      ),
      'Create both named views and leave them in place.',
    )
  }
  if (id === 7 || id === 20) {
    const name =
      id === 7
        ? d.variant
          ? 'top_staff'
          : 'it_staff'
        : d.variant
          ? 'add_bonus'
          : 'raise_pay'
    try {
      if (id === 7) {
        let x = await pg.query(
          "SELECT count(*) AS n FROM pg_views WHERE schemaname='lab' AND viewname='" +
            name +
            "'",
        )
        add(
          'View exists',
          x.rows[0].n === 1,
          'Create ' + name + ' in the exercise database.',
        )
        if (x.rows[0].n === 1) {
          await pg.exec(
            "INSERT INTO employees VALUES(20,'Kai',12,6400,NULL),(21,'Eve',14,6100,NULL)",
          )
          const count = await pg.query('SELECT count(*) AS n FROM ' + name)
          add(
            'View follows new rows',
            count.rows[0].n === 4,
            'Check the filter in the saved query itself.',
          )
        }
      } else {
        await pg.exec('CALL ' + name + '(14,75)')
        let x = await pg.query('SELECT salary,bonus FROM employees WHERE id=2')
        add(
          'Second department and amount',
          d.variant ? x.rows[0].bonus === 375 : x.rows[0].salary === 4075,
          'Apply the parameters to the requested department only.',
        )
      }
    } catch (e) {
      add('Object validation', false, e.message)
    }
  }
  if (id === 22 || id === 23) {
    const plans = out.filter((r) => r.cols?.includes('QUERY PLAN'))
    add(
      'Plan output',
      plans.length === (id === 22 ? 2 : 1),
      'Inspect the same search before and after indexing, or the requested composite plan.',
    )
    const columns =
      id === 22
        ? d.variant
          ? 'id'
          : 'email'
        : d.variant
          ? 'dept_id,email'
          : 'dept_id,id'
    add(
      'Index column order',
      clean.replace(/[\s"]/g, '').includes('directory(' + columns + ')'),
      'Index directory(' + columns + ').',
    )
    return { out, tests }
  }
  const expected = await run(answer)
  const same = comparable(out, d) === comparable(expected, d)
  add(
    'Output on sample data',
    same,
    'Check column sequence, filters and requested sorting. ' +
      (d.mongo
        ? 'Use the requested field names.'
        : 'Return only the requested result sets.'),
  )
  if (same && ![5, 8, 11, 15, 16, 17, 21, 24, 25, 35, 43].includes(id)) {
    try {
      const x = await run(code, true),
        y = await run(answer, true)
      add(
        'Additional records',
        comparable(x, d) === comparable(y, d),
        'Use the data and parameters. The answer changed when new records were added.',
      )
    } catch (e) {
      add('Additional records', false, e.message)
    }
  }
  return { out, tests, expected: same ? null : expected }
}
onmessage = async ({ data: d }) => {
  try {
    if (d.wasm) {
      pg = new PGlite({
        wasmModule: await WebAssembly.compile(await unpack(d.wasm)),
        fsBundle: new Blob([await unpack(d.data)]),
      })
      await pg.waitReady
      postMessage({ ready: true })
      return
    }
    postMessage(await assess(d))
  } catch (e) {
    postMessage({
      error: [
        e.message,
        e.detail,
        e.hint,
        e.position ? 'Character ' + e.position : '',
      ]
        .filter(Boolean)
        .join('\n'),
      position: e.position,
    })
  }
}
