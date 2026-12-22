// 실행: npm test
// 1) 서버 방식: 임시 폴더에 서버 복사본을 띄워서 시험 (실제 data/db.json은 그대로)
// 2) 브라우저 단독 방식: localBackend.js를 가짜 localStorage로 시험
// 3) 규칙표·화면 코드 문법 검사
import { spawn } from 'node:child_process';
import { cpSync, mkdtempSync, rmSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { runScenario } from './scenario.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let failed = 0;

// --- 1) 서버 방식 ---
const tmp = mkdtempSync(path.join(tmpdir(), 'with-village-test-'));
for (const name of ['server.js', 'package.json', 'lib', 'public']) cpSync(path.join(ROOT, name), path.join(tmp, name), { recursive: true });
const PORT = 3900 + Math.floor(Math.random() * 90);
const srv = spawn(process.execPath, ['server.js'], { cwd: tmp, env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1' }, stdio: ['ignore', 'pipe', 'pipe'] });
let srvErr = '';
srv.stderr.on('data', (d) => (srvErr += d));
try {
  const base = `http://127.0.0.1:${PORT}`;
  for (let i = 0; i < 50; i++) {
    try {
      if ((await fetch(`${base}/api/health`)).ok) break;
    } catch {}
    await new Promise((r) => setTimeout(r, 100));
  }
  for (const p of ['/', '/c/with-3-2', '/board/with-3-2', '/js/app.js', '/js/advancedFeatures.js', '/css/styles.css']) {
    const res = await fetch(base + p);
    if (res.status !== 200) {
      console.log(`   ❌ 화면 파일 ${p} → ${res.status}`);
      failed++;
    }
  }
  // 학생 접속 주소(/c/코드)·전자칠판 주소로 바로 들어와도 js/css를 제대로 찾는지 (빈 화면 방지)
  for (const p of ['/c/with-3-2', '/board/with-3-2']) {
    const html = await (await fetch(base + p)).text();
    if (!html.includes('<base href="/"')) {
      console.log(`   ❌ ${p} 직접 접속 시 화면 파일 경로가 깨짐 (<base> 없음)`);
      failed++;
    }
  }
  const call = async (method, p, body, token) => {
    const res = await fetch(base + p, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    let j;
    try { j = JSON.parse(text); } catch { j = text; }
    return { s: res.status, j };
  };
  failed += await runScenario(call, '서버 방식 (npm start)');
} finally {
  srv.kill();
  rmSync(tmp, { recursive: true, force: true });
  if (srvErr.trim()) console.log('서버 오류 출력:\n' + srvErr);
}

// --- 2) 브라우저 단독 방식 ---
const mem = {};
globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => delete mem[k] };
globalThis.location = { port: '5500' };
globalThis.window = { addEventListener() {}, removeEventListener() {} };
const { handleLocalApi } = await import(pathToFileURL(path.join(ROOT, 'public/js/localBackend.js')).href);
const localCall = async (method, p, body, token) => {
  try {
    return { s: 200, j: await handleLocalApi(p, { method, body }, token) };
  } catch (e) {
    return { s: e.status || 500, j: { error: e.message } };
  }
};
failed += await runScenario(localCall, '브라우저 단독 방식 (Live Server)');

// --- 일일수학 문제: 모든 단원에서 20문제가 나오고, 적어 둔 정답이 채점을 통과하는지 · 날짜가 바뀔 때 ---
{
  const load = (f) => import(pathToFileURL(path.join(ROOT, 'public/js', f)).href);
  const { unitCatalog, makeQuestions, isCorrect } = await load('mathBank.js');
  const rec = await load('recurringTasks.js');
  const dm = await load('dailyMath.js');
  const check = (cond, msg) => {
    if (cond) return;
    console.log(`   ❌ ${msg}`);
    failed++;
  };
  for (const [g, units] of Object.entries(unitCatalog())) {
    for (const u of [...units, { id: 'all', name: '모든 단원' }]) {
      for (let i = 0; i < 20; i++) {
        const qs = makeQuestions(Number(g), u.id, 20);
        check(qs.length === 20 && new Set(qs.map((q) => q.q)).size === 20, `${g}학년 ${u.name}: 겹치지 않는 20문제`);
        const bad = qs.find((q) => !isCorrect(q, q.a) || /NaN|undefined/.test(q.q + q.a + q.h));
        check(!bad, `${g}학년 ${u.name}: 잘못된 문제 ${JSON.stringify(bad)}`);
      }
    }
  }
  for (const [a, given, want, exact] of [
    ['5000', '5,000', true], ['120만', '1200000', true], ['120만', '120', false], ['12cm', '12', true], ['12cm', '12mm', false], ['12cm²', '12㎠', true],
    ['5/3', '1과 2/3', true, true], ['5/3', '1 2/3', true, true], ['5/3', '12/3', false], ['1/2', '2/4', false, true], ['3시 30분', '3시30분', true], ['3시 30분', '3', false], ['30도', '30°', true],
  ]) check(isCorrect({ a, exact }, given) === want, `채점: 정답 ${a}, 쓴 답 ${given}`);

  let n = 0;
  const id = (p) => `${p}${++n}`;
  const db = { classrooms: [], students: [], assignments: [], assignmentSubmissions: [] };
  dm.ensureDailyMathTables(db);
  const cls = { id: 'c', className: '4학년 1반' };
  const at = (day, h) => new Date(2026, 11, day, h, 0); // 2026-12-21 = 월요일
  rec.createRecurring(db, id, cls, { title: '독서', days: [1, 2] });
  rec.refreshRecurring(db, id, cls, at(21, 9));
  rec.refreshRecurring(db, id, cls, at(22, 9));
  rec.refreshRecurring(db, id, cls, at(23, 9));
  check(db.assignments.length === 2 && db.assignments.every((a) => a.status === 'closed'), '주기적 과제: 날이 바뀌면 새로 나오고 지난 것은 마감');
  dm.applyDailyMathSettings(db, cls, { enabled: true, time: '08:30' });
  check(!dm.refreshDailyMath(db, id, cls, at(21, 8)) && dm.refreshDailyMath(db, id, cls, at(21, 9)), '일일수학: 정한 시각 전에는 안 나오고 뒤에 나옴');
  check(!dm.refreshDailyMath(db, id, cls, at(26, 9)), '일일수학: 주말에는 쉼');
}

// --- 3) 문법 검사 ---
const jsDir = path.join(ROOT, 'public/js');
for (const f of readdirSync(jsDir).filter((x) => x.endsWith('.js'))) {
  try {
    await import(pathToFileURL(path.join(jsDir, f)).href);
  } catch (e) {
    // 화면 파일은 document가 없어서 실행 중 멈출 수 있어요. 문법 오류만 실패로 봅니다.
    if (e instanceof SyntaxError) {
      console.log(`   ❌ 문법 오류: ${f} — ${e.message}`);
      failed++;
    }
  }
}

console.log(failed ? `\n❌ 문제 ${failed}건이 있어요.` : '\n✅ 모든 점검을 통과했어요!');
process.exit(failed ? 1 : 0);
