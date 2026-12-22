// v1.7 일일수학 문제 만들기 · 채점 규칙 (서버와 브라우저 단독 모드가 함께 써요)
//
// 문제를 미리 적어 두지 않고, 단원마다 '만드는 방법'을 두어 숫자를 바꿔 가며 새로 만들어요.
// 단원 추가: UNITS[학년]에 { id, name, make: [ () => 문제, ... ] } 를 넣으면 돼요.
// 문제 = { q: 질문, a: 정답, h: 힌트, exact?: true(약분까지 똑같아야 정답), choices?: [보기] }

const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const lcm = (a, b) => (a * b) / gcd(a, b);

// '6을(를)' → '6을', '4와(과)' → '4와': 앞 글자를 읽는 소리에 맞춰 조사를 골라요
const JOSA = { '을(를)': '을를', '를(을)': '을를', '이(가)': '이가', '은(는)': '은는', '와(과)': '과와', '과(와)': '과와' };
function josa(text) {
  return text.replace(/(\d+\/\d+|\d|[가-힣])(을\(를\)|를\(을\)|이\(가\)|은\(는\)|와\(과\)|과\(와\))/g, (_, w, j) => {
    const c = w.split('/')[0].slice(-1); // 분수는 분자를 마지막에 읽어요 (오분의 일)
    const closed = /\d/.test(c) ? '013678'.includes(c) : (c.charCodeAt(0) - 0xac00) % 28 > 0;
    return w + JOSA[j][closed ? 0 : 1];
  });
}
const Q = (q, a, h, extra = {}) => ({ q: josa(q), a: String(a), h: josa(h), ...extra });
// 기약분수인 진분수 하나 [분자, 분모]
function proper(dMin, dMax) {
  const d = ri(dMin, dMax);
  let n = ri(1, d - 1);
  while (gcd(n, d) !== 1) n = ri(1, d - 1);
  return [n, d];
}
// 일의 자리가 0이 아닌 수
function noZero(a, b) {
  let n = ri(a, b);
  while (n % 10 === 0) n = ri(a, b);
  return n;
}
const dec = (n, p) => String(Number(n.toFixed(p)));
const NAMES = ['지우', '민서', '하준', '서연', '도윤', '유나', '시우', '다은'];

// 기약분수 (정수면 정수로)
function frac(n, d) {
  const g = gcd(n, d);
  return d / g === 1 ? String(n / g) : `${n / g}/${d / g}`;
}
const LOW = '기약분수(또는 자연수)로 쓰세요.';

function add(aMin, aMax, bMin, bMax) {
  return () => {
    const a = ri(aMin, aMax);
    const b = ri(bMin, bMax);
    return Q(`${a} + ${b} = ?`, a + b, '일의 자리부터 차례로 더해 보세요.');
  };
}
function sub(aMin, aMax, bMin) {
  return () => {
    const a = ri(aMin, aMax);
    const b = ri(bMin, a - 1);
    return Q(`${a} - ${b} = ?`, a - b, `답에 ${b}를(을) 더하면 ${a}이(가) 되는지 확인해 보세요.`);
  };
}
function seq(steps, startMax) {
  return () => {
    const st = pick(steps);
    const s = ri(1, startMax);
    return Q(`규칙을 찾아 빈칸을 채우세요.  ${s}, ${s + st}, ${s + st * 2}, □, ${s + st * 4}`, s + st * 3, '옆에 있는 두 수가 얼마씩 커지는지 보세요.');
  };
}

const UNITS = {
  1: [
    { id: '1-num9', name: '9까지의 수', make: [
      () => { const n = ri(1, 8); return Q(`${n}보다 1만큼 더 큰 수는?`, n + 1, '수를 차례로 세어 보세요.'); },
      () => { const n = ri(1, 9); return Q(`${n}보다 1만큼 더 작은 수는?`, n - 1, '거꾸로 세어 보세요.'); },
      () => { const a = ri(0, 9); let b = ri(0, 9); if (a === b) b = (b + 1) % 10; return Q(`${a}와(과) ${b} 중에서 더 큰 수는?`, Math.max(a, b), '수를 순서대로 셀 때 나중에 나오는 수가 더 커요.'); },
    ] },
    { id: '1-add', name: '한 자리 수 덧셈', make: [add(1, 9, 1, 9), () => { const a = ri(1, 8); const t = ri(a + 1, 10); return Q(`${a} + □ = ${t}  □에 알맞은 수는?`, t - a, `${a}에서 ${t}까지 몇 번 더 세어야 할까요?`); }] },
    { id: '1-sub', name: '한 자리 수 뺄셈', make: [sub(3, 9, 1), () => { const a = ri(4, 9); const b = ri(1, a - 1); return Q(`사탕 ${a}개 중 ${b}개를 먹었어요. 남은 사탕은 몇 개인가요?`, `${a - b}개`, '먹은 만큼 빼 보세요.'); }] },
    { id: '1-num100', name: '100까지의 수', make: [
      () => { const t = ri(1, 9); const o = ri(1, 9); return Q(`10개씩 묶음 ${t}개와 낱개 ${o}개는 얼마인가요?`, t * 10 + o, '10개씩 묶음은 십의 자리, 낱개는 일의 자리예요.'); },
      () => { const n = ri(11, 98); return Q(`${n} 바로 다음 수는?`, n + 1, '1만큼 더 큰 수예요.'); },
      () => { const n = ri(12, 99); return Q(`${n} 바로 앞의 수는?`, n - 1, '1만큼 더 작은 수예요.'); },
    ] },
    { id: '1-carry', name: '받아올림·받아내림 (20까지)', make: [
      () => { const a = ri(3, 9); const b = ri(11 - a, 9); return Q(`${a} + ${b} = ?`, a + b, `${a}이(가) 10이 되려면 ${10 - a}이(가) 더 필요해요.`); },
      () => { const a = ri(11, 18); const b = ri(a - 9, 9); return Q(`${a} - ${b} = ?`, a - b, `먼저 ${a - 10}을(를) 빼서 10을 만들어 보세요.`); },
    ] },
    { id: '1-clock', name: '시계 보기', make: [
      () => { const h = ri(1, 12); return Q(`짧은바늘이 ${h}, 긴바늘이 12를 가리켜요. 몇 시인가요?`, `${h}시`, '긴바늘이 12를 가리키면 정각이에요.'); },
      () => { const h = ri(1, 11); return Q(`짧은바늘이 ${h}와(과) ${h + 1} 사이, 긴바늘이 6을 가리켜요. 몇 시 몇 분인가요?`, `${h}시 30분`, '긴바늘이 6을 가리키면 30분이에요.'); },
    ] },
    { id: '1-pattern', name: '규칙 찾기', make: [seq([1, 2, 5, 10], 40)] },
  ],
  2: [
    { id: '2-num', name: '세 자리·네 자리 수', make: [
      () => { const a = ri(1, 9), b = ri(0, 9), c = ri(1, 9); return Q(`100이 ${a}개, 10이 ${b}개, 1이 ${c}개인 수는?`, a * 100 + b * 10 + c, '백, 십, 일의 자리에 차례로 써 보세요.'); },
      () => { const n = ri(1000, 8999); return Q(`${n}보다 100만큼 더 큰 수는?`, n + 100, '백의 자리 숫자가 1 커져요.'); },
      () => { const a = ri(1, 9), b = ri(1, 9), c = ri(0, 9), d = ri(0, 9); return Q(`${a}${b}${c}${d}에서 백의 자리 숫자는?`, b, '오른쪽부터 일, 십, 백, 천의 자리예요.'); },
    ] },
    { id: '2-add', name: '두 자리 수 덧셈', make: [add(15, 89, 11, 89)] },
    { id: '2-sub', name: '두 자리 수 뺄셈', make: [sub(35, 99, 12)] },
    { id: '2-gugu', name: '곱셈구구', make: [
      () => { const a = ri(2, 9), b = ri(2, 9); return Q(`${a} × ${b} = ?`, a * b, `${a}을(를) ${b}번 더한 것과 같아요.`); },
      () => { const a = ri(2, 9), b = ri(2, 9); return Q(`${a} × □ = ${a * b}  □에 알맞은 수는?`, b, `${a}단을 외워 보세요.`); },
    ] },
    { id: '2-length', name: '길이 재기', make: [
      () => { const m = ri(1, 9), c = ri(1, 99); return Q(`${m} m ${c} cm는 몇 cm인가요?`, `${m * 100 + c}cm`, '1 m는 100 cm예요.'); },
      () => { const a = ri(1, 4), b = ri(5, 45), c = ri(1, 4), d = ri(5, 45); return Q(`${a} m ${b} cm + ${c} m ${d} cm는 몇 cm인가요?`, `${(a + c) * 100 + b + d}cm`, 'm는 m끼리, cm는 cm끼리 더한 뒤 cm로 바꿔요.'); },
    ] },
    { id: '2-time', name: '시각과 시간', make: [
      () => { const h = ri(1, 3), m = ri(1, 11) * 5; return Q(`${h}시간 ${m}분은 몇 분인가요?`, `${h * 60 + m}분`, '1시간은 60분이에요.'); },
      () => { const h = ri(1, 12), n = ri(1, 11); return Q(`시계의 짧은바늘이 ${h}와(과) ${(h % 12) + 1} 사이에 있고, 긴바늘이 ${n}을(를) 가리켜요. 몇 시 몇 분인가요?`, `${h}시 ${n * 5}분`, '긴바늘이 가리키는 숫자에 5를 곱해요.'); },
      () => { const d = ri(2, 6); return Q(`${d}주일은 며칠인가요?`, `${d * 7}일`, '1주일은 7일이에요.'); },
    ] },
    { id: '2-pattern', name: '규칙 찾기', make: [seq([3, 4, 6, 10, 20, 50, 100], 200)] },
  ],
  3: [
    { id: '3-addsub', name: '세 자리 수 덧셈과 뺄셈', make: [add(125, 899, 115, 899), sub(320, 999, 115)] },
    { id: '3-div', name: '나눗셈 (곱셈구구)', make: [
      () => { const a = ri(2, 9), b = ri(2, 9); return Q(`${a * b} ÷ ${a} = ?`, b, `${a} × □ = ${a * b}에서 □를 찾아요.`); },
      () => { const a = ri(2, 9), b = ri(2, 9); return Q(`연필 ${a * b}자루를 ${a}명이 똑같이 나누면 한 명이 몇 자루씩 가지나요?`, `${b}자루`, '전체를 사람 수로 나눠요.'); },
    ] },
    { id: '3-mul1', name: '곱셈 (한 자리 수 곱하기)', make: [
      () => { const a = ri(12, 98), b = ri(2, 9); return Q(`${a} × ${b} = ?`, a * b, '일의 자리와 십의 자리를 따로 곱한 뒤 더해요.'); },
      () => { const a = ri(112, 698), b = ri(2, 9); return Q(`${a} × ${b} = ?`, a * b, '일, 십, 백의 자리를 따로 곱한 뒤 더해요.'); },
    ] },
    { id: '3-mul2', name: '곱셈 (두 자리 수 곱하기)', make: [() => { const a = ri(12, 89), b = noZero(11, 79); return Q(`${a} × ${b} = ?`, a * b, `${a} × ${b % 10}와(과) ${a} × ${b - (b % 10)}을(를) 더해요.`); }] },
    { id: '3-divr', name: '나눗셈 (나머지)', make: [() => { const b = ri(3, 9), q = ri(11, 29), r = ri(1, b - 1); return pick([
      Q(`${b * q + r} ÷ ${b}의 몫은?`, q, '나머지는 나누는 수보다 작아야 해요.'),
      Q(`${b * q + r} ÷ ${b}의 나머지는?`, r, '몫과 나누는 수를 곱하고, 전체에서 빼 보세요.'),
    ]); }] },
    { id: '3-measure', name: '길이와 시간', make: [
      () => { const k = ri(1, 9), m = ri(1, 99) * 10; return Q(`${k} km ${m} m는 몇 m인가요?`, `${k * 1000 + m}m`, '1 km는 1000 m예요.'); },
      () => { const c = ri(2, 30), m = ri(1, 9); return Q(`${c} cm ${m} mm는 몇 mm인가요?`, `${c * 10 + m}mm`, '1 cm는 10 mm예요.'); },
      () => { const a = ri(1, 9), b = ri(1, 59); return Q(`${a}분 ${b}초는 몇 초인가요?`, `${a * 60 + b}초`, '1분은 60초예요.'); },
    ] },
    { id: '3-frac', name: '분수와 소수', make: [
      () => { const d = ri(3, 9), k = ri(2, 6), n = ri(1, d - 1); return Q(`${d * k}의 ${n}/${d}은(는) 얼마인가요?`, k * n, `${d * k}을(를) ${d}묶음으로 나눈 것 중 ${n}묶음이에요.`); },
      () => { const n = ri(1, 9); return Q(`${n}/10을(를) 소수로 나타내세요.`, `0.${n}`, '1/10은 0.1이에요.'); },
      () => { const n = ri(11, 99); return Q(`0.1이 ${n}개인 수를 쓰세요.`, dec(n / 10, 1), '0.1이 10개면 1이에요.'); },
    ] },
    { id: '3-circle', name: '원', make: [
      () => { const r = ri(2, 30); return Q(`반지름이 ${r} cm인 원의 지름은 몇 cm인가요?`, `${r * 2}cm`, '지름은 반지름의 2배예요.'); },
      () => { const r = ri(2, 30); return Q(`지름이 ${r * 2} cm인 원의 반지름은 몇 cm인가요?`, `${r}cm`, '반지름은 지름의 반이에요.'); },
    ] },
    { id: '3-volume', name: '들이와 무게', make: [
      () => { const l = ri(1, 9), m = ri(1, 9) * 100 + ri(0, 9) * 10; return Q(`${l} L ${m} mL는 몇 mL인가요?`, `${l * 1000 + m}mL`, '1 L는 1000 mL예요.'); },
      () => { const l = ri(1, 9), m = ri(1, 9) * 100 + ri(0, 9) * 10; return Q(`${l} kg ${m} g은 몇 g인가요?`, `${l * 1000 + m}g`, '1 kg은 1000 g이에요.'); },
    ] },
  ],
  4: [
    { id: '4-big', name: '큰 수', make: [
      () => { const p = pick([['만', 10000], ['십만', 100000], ['백만', 1000000]]); const n = ri(2, 9); return Q(`${p[0]}의 자리 숫자가 ${n}일 때, 이 숫자가 나타내는 값은?`, n * p[1], `${{ 만: '1만', 십만: '10만', 백만: '100만' }[p[0]]}이 ${n}개인 수예요.`); },
      () => { const a = ri(11, 9998); return Q(`만이 ${a}개, 일이 ${1000 + (a % 8999)}개인 수를 숫자로 쓰세요.`, a * 10000 + 1000 + (a % 8999), '만의 개수를 먼저 쓰고, 뒤에 네 자리를 이어 써요.'); },
      () => { const a = ri(12, 989); return Q(`${a}만의 10배는 얼마인가요?`, `${a * 10}만`, '10배 하면 뒤에 0이 하나 더 붙어요.'); },
      () => { const a = ri(2, 95), s = pick([10, 100]); return Q(`${s}만씩 뛰어 셀 때, ${a * s}만 다음 수는?`, `${(a + 1) * s}만`, `${s}만을 더해 보세요.`); },
    ] },
    { id: '4-angle', name: '각도', make: [
      () => { const a = ri(20, 85), b = ri(20, 90); return Q(`삼각형의 두 각이 ${a}°, ${b}°예요. 나머지 한 각은 몇 도인가요?`, `${180 - a - b}도`, '삼각형의 세 각의 합은 180°예요.'); },
      () => { const a = ri(60, 120), b = ri(60, 110), c = ri(50, 100); return Q(`사각형의 세 각이 ${a}°, ${b}°, ${c}°예요. 나머지 한 각은 몇 도인가요?`, `${360 - a - b - c}도`, '사각형의 네 각의 합은 360°예요.'); },
      () => { let n = ri(10, 170); if (n === 90) n = 91; return Q(`${n}°는 예각일까요, 둔각일까요?`, n < 90 ? '예각' : '둔각', '90°보다 작으면 예각, 크면 둔각이에요.', { choices: ['예각', '둔각'] }); },
    ] },
    { id: '4-muldiv', name: '곱셈과 나눗셈', make: [
      () => { const a = ri(121, 789), b = ri(12, 68); return Q(`${a} × ${b} = ?`, a * b, '일의 자리와 십의 자리로 나누어 곱한 뒤 더해요.'); },
      () => { const b = ri(12, 39), q = ri(11, 28); return Q(`${b * q} ÷ ${b} = ?`, q, `${b} × 10 = ${b * 10}을(를) 기준으로 어림해 보세요.`); },
      () => { const b = ri(12, 39), q = ri(6, 25), r = ri(1, b - 1); return Q(`${b * q + r} ÷ ${b}의 나머지는?`, r, '몫을 먼저 구하고, 남은 수를 찾아요.'); },
    ] },
    { id: '4-pattern', name: '규칙 찾기', make: [
      seq([11, 15, 25, 110, 101, 200], 500),
      () => { const s = ri(2, 6), r = pick([2, 3]); return Q(`규칙을 찾아 빈칸을 채우세요.  ${s}, ${s * r}, ${s * r * r}, □`, s * r ** 3, '앞의 수에 똑같은 수를 곱하고 있어요.'); },
    ] },
    { id: '4-frac', name: '분수의 덧셈과 뺄셈', make: [
      () => { const d = ri(5, 15), a = ri(1, d - 2), b = ri(1, d - 1 - a); return Q(`${a}/${d} + ${b}/${d} = ?  (예: 3/7처럼 쓰세요)`, `${a + b}/${d}`, '분모는 그대로 두고 분자끼리 더해요.'); },
      () => { const d = ri(5, 15), a = ri(3, d - 1), b = ri(1, a - 1); return Q(`${a}/${d} - ${b}/${d} = ?  (예: 3/7처럼 쓰세요)`, `${a - b}/${d}`, '분모는 그대로 두고 분자끼리 빼요.'); },
      () => { const d = ri(4, 12), n = ri(1, d - 1); return Q(`1 - ${n}/${d} = ?  (예: 3/7처럼 쓰세요)`, `${d - n}/${d}`, `1은 ${d}/${d}와 같아요.`); },
    ] },
    { id: '4-tri', name: '삼각형', make: [
      () => { const a = ri(20, 80); return Q(`이등변삼각형에서 크기가 같은 두 각이 각각 ${a}°예요. 나머지 한 각은 몇 도인가요?`, `${180 - a * 2}도`, '세 각의 합 180°에서 같은 두 각을 빼요.'); },
      () => { const s = ri(3, 40); return Q(`한 변이 ${s} cm인 정삼각형의 세 변의 길이의 합은 몇 cm인가요?`, `${s * 3}cm`, '정삼각형은 세 변의 길이가 모두 같아요.'); },
    ] },
    { id: '4-dec', name: '소수의 덧셈과 뺄셈', make: [
      () => { const a = ri(11, 899), b = ri(11, 899); return Q(`${dec(a / 100, 2)} + ${dec(b / 100, 2)} = ?`, dec((a + b) / 100, 2), '소수점의 자리를 맞추어 더해요.'); },
      () => { const a = ri(300, 999), b = ri(11, 299); return Q(`${dec(a / 100, 2)} - ${dec(b / 100, 2)} = ?`, dec((a - b) / 100, 2), '소수점의 자리를 맞추어 빼요.'); },
    ] },
    { id: '4-quad', name: '사각형과 다각형', make: [
      () => { const a = ri(35, 145) ; return Q(`평행사변형에서 한 각이 ${a}°예요. 이웃한 각은 몇 도인가요?`, `${180 - a}도`, '이웃한 두 각의 합은 180°예요.'); },
      () => { const s = ri(3, 40); return Q(`한 변이 ${s} cm인 마름모의 네 변의 길이의 합은 몇 cm인가요?`, `${s * 4}cm`, '마름모는 네 변의 길이가 모두 같아요.'); },
      () => { const n = pick([5, 6, 8]), s = ri(3, 20); return Q(`한 변이 ${s} cm인 정${{ 5: '오', 6: '육', 8: '팔' }[n]}각형의 모든 변의 길이의 합은 몇 cm인가요?`, `${s * n}cm`, `변이 ${n}개이고 길이가 모두 같아요.`); },
    ] },
  ],
  5: [
    { id: '5-mixed', name: '자연수의 혼합 계산', make: [
      () => { const a = ri(20, 60), b = ri(2, 9), c = ri(2, 6); return Q(`${a} + ${b} × ${c} = ?`, a + b * c, '곱셈을 먼저 계산해요.'); },
      () => { const c = ri(2, 6), k = ri(3, 9), b = ri(2, Math.min(9, c * k - 1)); return Q(`(${c * k - b} + ${b}) ÷ ${c} = ?`, k, '괄호 안을 먼저 계산해요.'); },
      () => { const b = ri(3, 8), c = ri(2, 5), d = ri(2, 5), a = b * (c + d) + ri(3, 30); return Q(`${a} - ${b} × (${c} + ${d}) = ?`, a - b * (c + d), '괄호 → 곱셈 → 뺄셈 순서로 계산해요.'); },
    ] },
    { id: '5-factor', name: '약수와 배수', make: [
      () => { const g = ri(2, 12), a = ri(2, 6); let b = ri(2, 7); while (gcd(a, b) !== 1) b++; return Q(`${g * a}와(과) ${g * b}의 최대공약수는?`, g, '두 수를 모두 나누어떨어지게 하는 가장 큰 수예요.'); },
      () => { const a = ri(4, 15); let b = ri(4, 18); if (a === b) b++; return Q(`${a}와(과) ${b}의 최소공배수는?`, lcm(a, b), '두 수의 배수를 차례로 써서 처음으로 같은 수를 찾아요.'); },
      () => { const n = pick([12, 16, 18, 20, 24, 28, 30, 36, 40, 42, 45, 48]); let c = 0; for (let i = 1; i <= n; i++) if (n % i === 0) c++; return Q(`${n}의 약수는 모두 몇 개인가요?`, `${c}개`, '1부터 차례로 나누어떨어지는 수를 찾아요.'); },
    ] },
    { id: '5-simplify', name: '약분과 통분', make: [
      () => { const d = ri(3, 9), g = ri(2, 6); let n = ri(1, d - 1); while (gcd(n, d) !== 1) n = ri(1, d - 1); return Q(`${n * g}/${d * g}을(를) 기약분수로 나타내세요.`, `${n}/${d}`, '분모와 분자를 최대공약수로 나눠요.', { exact: true }); },
      () => { const d = ri(3, 9), n = ri(1, d - 1), g = ri(2, 6); return Q(`${n}/${d} = □/${d * g}  □에 알맞은 수는?`, n * g, `분모가 ${g}배가 되었으니 분자도 ${g}배예요.`); },
    ] },
    { id: '5-frac', name: '분수의 덧셈과 뺄셈', make: [
      () => { const [n, a] = proper(2, 8); let [m, b] = proper(3, 10); while (a === b) [m, b] = proper(3, 10); return Q(`${n}/${a} + ${m}/${b} = ?  ${LOW}`, frac(n * b + m * a, a * b), '두 분모의 최소공배수로 통분한 뒤 더해요. 1과 2/3처럼 대분수로 써도 돼요.', { exact: true }); },
      () => { let a, b, n, m; do { [n, a] = proper(2, 9); [m, b] = proper(2, 9); } while (a === b || n * b <= m * a); return Q(`${n}/${a} - ${m}/${b} = ?  ${LOW}`, frac(n * b - m * a, a * b), '두 분모의 최소공배수로 통분한 뒤 빼요.', { exact: true }); },
    ] },
    { id: '5-area', name: '다각형의 둘레와 넓이', make: [
      () => { const a = ri(4, 25), b = ri(3, 20); return Q(`가로 ${a} cm, 세로 ${b} cm인 직사각형의 둘레는 몇 cm인가요?`, `${(a + b) * 2}cm`, '(가로 + 세로) × 2'); },
      () => { const a = ri(4, 25), b = ri(3, 20); return Q(`밑변 ${a} cm, 높이 ${b} cm인 평행사변형의 넓이는 몇 cm²인가요?`, `${a * b}cm²`, '(밑변) × (높이)'); },
      () => { const a = ri(2, 15) * 2, b = ri(3, 20); return Q(`밑변 ${a} cm, 높이 ${b} cm인 삼각형의 넓이는 몇 cm²인가요?`, `${(a * b) / 2}cm²`, '(밑변) × (높이) ÷ 2'); },
    ] },
    { id: '5-round', name: '수의 범위와 어림하기', make: [() => {
      const n = noZero(1201, 9799);
      const u = pick([[10, '십'], [100, '백']]);
      const m = pick([['올림', Math.ceil], ['버림', Math.floor], ['반올림', Math.round]]);
      return Q(`${n}을(를) ${m[0]}하여 ${u[1]}의 자리까지 나타내세요.`, m[1](n / u[0]) * u[0], { 올림: '아래 자리에 0이 아닌 수가 있으면 1을 올려요.', 버림: '아래 자리의 수를 모두 0으로 바꿔요.', 반올림: '바로 아래 자리 숫자가 5 이상이면 올리고, 4 이하면 버려요.' }[m[0]]);
    }] },
    { id: '5-fmul', name: '분수의 곱셈', make: [
      () => { const [a, b] = proper(2, 9), [c, d] = proper(2, 9); return Q(`${a}/${b} × ${c}/${d} = ?  ${LOW}`, frac(a * c, b * d), '분자는 분자끼리, 분모는 분모끼리 곱하고 약분해요.', { exact: true }); },
      () => { const [a, b] = proper(2, 9), n = ri(2, 12); return Q(`${a}/${b} × ${n} = ?  ${LOW}`, frac(a * n, b), '자연수를 분자에 곱하고 약분해요.', { exact: true }); },
    ] },
    { id: '5-dmul', name: '소수의 곱셈', make: [
      () => { const a = noZero(12, 98), b = ri(2, 9); return Q(`${dec(a / 10, 1)} × ${b} = ?`, dec((a * b) / 10, 1), '자연수처럼 곱한 뒤 소수점을 찍어요.'); },
      () => { const a = noZero(12, 89), b = noZero(2, 29); return Q(`${dec(a / 10, 1)} × ${dec(b / 10, 1)} = ?`, dec((a * b) / 100, 2), '소수 한 자리 수끼리 곱하면 소수 두 자리 수가 돼요.'); },
    ] },
    { id: '5-avg', name: '평균', make: [
      () => { const m = ri(10, 90), d1 = ri(1, 9), d2 = ri(1, 9); return Q(`네 수 ${m - d1}, ${m + d2}, ${m + d1}, ${m - d2}의 평균은?`, m, '모두 더한 뒤 개수로 나눠요.'); },
      () => { const n = ri(3, 8), m = ri(6, 40); return Q(`${pick(NAMES)}이(가) ${n}일 동안 책을 모두 ${n * m}쪽 읽었어요. 하루 평균 몇 쪽을 읽었나요?`, `${m}쪽`, '전체를 날수로 나눠요.'); },
    ] },
  ],
  6: [
    { id: '6-fdiv', name: '분수의 나눗셈', make: [
      () => { const [a, b] = proper(2, 9), n = ri(2, 9); return Q(`${a}/${b} ÷ ${n} = ?  ${LOW}`, frac(a, b * n), `÷ ${n}은(는) × 1/${n}과(와) 같아요.`, { exact: true }); },
      () => { const [a, b] = proper(2, 9), [c, d] = proper(2, 9); return Q(`${a}/${b} ÷ ${c}/${d} = ?  ${LOW}`, frac(a * d, b * c), '나누는 분수의 분모와 분자를 바꾸어 곱해요. 1과 2/3처럼 대분수로 써도 돼요.', { exact: true }); },
    ] },
    { id: '6-ddiv', name: '소수의 나눗셈', make: [
      () => { const q = noZero(11, 98), b = ri(2, 9); return Q(`${dec((q * b) / 10, 1)} ÷ ${b} = ?`, dec(q / 10, 1), '자연수처럼 나눈 뒤 소수점 자리를 맞춰요.'); },
      () => { const q = ri(3, 29), b = noZero(2, 29); return Q(`${dec((q * b) / 10, 1)} ÷ ${dec(b / 10, 1)} = ?`, q, '두 수에 똑같이 10을 곱해도 몫은 같아요.'); },
    ] },
    { id: '6-ratio', name: '비와 비율', make: [
      () => { const p = pick([5, 10, 15, 20, 25, 30, 40, 50, 60, 75, 80]), t = ri(1, 15) * 20; return Q(`${t}의 ${p}%는 얼마인가요?`, (t * p) / 100, `${p}%는 ${p}/100이에요.`); },
      () => { const t = pick([20, 25, 40, 50, 80, 200]); const p = pick([20, 40, 60, 80, 75, 25].filter((x) => Number.isInteger((t * x) / 100))); return Q(`${t}개 중 ${(t * p) / 100}개는 몇 %인가요?`, `${p}%`, '(비교하는 양) ÷ (기준량) × 100'); },
    ] },
    { id: '6-prop', name: '비례식과 비례배분', make: [
      () => { const a = ri(2, 9); let b = ri(2, 9); if (a === b) b++; const k = ri(2, 9); return Q(`${a} : ${b} = ${a * k} : □  □에 알맞은 수는?`, b * k, '비의 앞과 뒤에 같은 수를 곱해도 비율은 같아요.'); },
      () => { const a = ri(1, 5); let b = ri(2, 6); if (a === b) b++; const k = ri(2, 15); return Q(`${(a + b) * k}을(를) 지우와 민서가 ${a} : ${b}로 나누어 가져요. 지우는 얼마를 가지나요?`, a * k, `전체를 ${a + b}로 나눈 것 중 ${a}만큼이에요.`); },
    ] },
    { id: '6-solid', name: '각기둥과 각뿔', make: [() => {
      const n = ri(3, 8);
      const nm = ['', '', '', '삼', '사', '오', '육', '칠', '팔'][n];
      const t = pick([['각기둥', { 면: n + 2, 모서리: n * 3, 꼭짓점: n * 2 }], ['각뿔', { 면: n + 1, 모서리: n * 2, 꼭짓점: n + 1 }]]);
      const w = pick(['면', '모서리', '꼭짓점']);
      return Q(`${nm}${t[0]}의 ${w}은(는) 모두 몇 개인가요?`, `${t[1][w]}개`, `밑면이 ${nm}각형인 도형을 그려 놓고 세어 보세요.`);
    }] },
    { id: '6-volume', name: '직육면체의 부피와 겉넓이', make: [
      () => { const a = ri(2, 12), b = ri(2, 12), c = ri(2, 12); return Q(`가로 ${a} cm, 세로 ${b} cm, 높이 ${c} cm인 직육면체의 부피는 몇 cm³인가요?`, `${a * b * c}cm³`, '(가로) × (세로) × (높이)'); },
      () => { const a = ri(2, 12); return Q(`한 모서리가 ${a} cm인 정육면체의 겉넓이는 몇 cm²인가요?`, `${a * a * 6}cm²`, '똑같은 정사각형 면이 6개예요.'); },
    ] },
    { id: '6-circle', name: '원의 둘레와 넓이', make: [
      () => { const r = ri(1, 20); return Q(`반지름이 ${r} cm인 원의 둘레는 몇 cm인가요? (원주율 3.14)`, `${dec(r * 6.28, 2)}cm`, '(지름) × (원주율)'); },
      () => { const r = ri(1, 20); return Q(`반지름이 ${r} cm인 원의 넓이는 몇 cm²인가요? (원주율 3)`, `${r * r * 3}cm²`, '(반지름) × (반지름) × (원주율)'); },
    ] },
  ],
};

export const ALL_UNITS = 'all';

export function unitList(grade) {
  return (UNITS[grade] || []).map((u) => ({ id: u.id, name: u.name }));
}
export function unitCatalog() {
  return Object.fromEntries(Object.keys(UNITS).map((g) => [g, unitList(g)]));
}

// count개를 서로 겹치지 않게 만들어요. avoid = 최근에 낸 문제 글 모음(Set)
export function makeQuestions(grade, unitId, count, avoid = new Set()) {
  const units = UNITS[grade] || [];
  const pool = unitId === ALL_UNITS ? units : units.filter((u) => u.id === unitId);
  if (!pool.length) return [];
  const seen = new Set();
  const out = [];
  for (let i = 0; out.length < count && i < count * 80; i++) {
    const u = pool[unitId === ALL_UNITS ? (out.length + (i > count * 20 ? i : 0)) % pool.length : 0];
    const item = pick(u.make)();
    if (seen.has(item.q) || (avoid.has(item.q) && i < count * 40)) continue;
    seen.add(item.q);
    out.push({ ...item, unit: `${grade}학년 ${u.name}` });
  }
  return out;
}

/* ---------- 채점 ---------- */

const clean = (v) => String(v ?? '').normalize('NFKC').replace(/,(?=\d{3})/g, '').replace(/[−–]/g, '-').replace(/℃|°/g, '도').replace(/\s+/g, ' ').trim().toLowerCase();

// '12cm' → {v:12, unit:'cm'} · '3/4' · '1과 2/3' · '9999억' · 숫자가 아니면 null
function parse(text) {
  const t = clean(text);
  let m = t.match(/^(\d+)(?:\s*과\s*|\s+)(\d+)\s*\/\s*(\d+)$/);
  if (m && Number(m[3])) return { n: Number(m[1]) * Number(m[3]) + Number(m[2]), d: Number(m[3]), low: gcd(Number(m[2]), Number(m[3])) === 1 && Number(m[2]) < Number(m[3]), unit: '' };
  m = t.match(/^(\d+)\s*\/\s*(\d+)$/);
  if (m && Number(m[2])) return { n: Number(m[1]), d: Number(m[2]), low: gcd(Number(m[1]), Number(m[2])) === 1 && Number(m[2]) !== 1, unit: '' };
  m = t.replace(/\s/g, '').match(/^(-?)((?:\d+(?:\.\d+)?[조억만천]?)+|\.\d+)(.*)$/);
  if (!m || /\d/.test(m[3].replace(/[23]$/, ''))) return null; // '3시 30분'처럼 숫자가 더 있으면 글자 그대로 비교
  const body = m[2];
  let v = 0;
  if (/[조억만천]/.test(body)) {
    for (const [, num, u] of body.matchAll(/(\d+(?:\.\d+)?)([조억만천]?)/g)) v += Number(num) * ({ 조: 1e12, 억: 1e8, 만: 1e4, 천: 1e3 }[u] || 1);
  } else {
    if (!/^\d*\.?\d+$/.test(body)) return null;
    v = Number(body);
  }
  return { v: m[1] ? -v : v, unit: m[3], low: true };
}

export function isCorrect(question, given) {
  const a = clean(question.a);
  const g = clean(given);
  if (!g) return false;
  if (a.replace(/\s/g, '') === g.replace(/\s/g, '') && !/^\d+ \d+\//.test(g)) return true;
  const pa = parse(a);
  const pg = parse(g);
  if (!pa || !pg) return false;
  if (pg.unit && pg.unit !== pa.unit) return false; // 단위는 안 써도 되지만, 쓰면 맞아야 해요
  if (question.exact && !pg.low) return false;
  if (pa.d || pg.d) {
    const [an, ad, gn, gd] = [pa.d ? pa.n : pa.v, pa.d || 1, pg.d ? pg.n : pg.v, pg.d || 1];
    return Math.abs(an * gd - gn * ad) < 1e-9;
  }
  return Math.abs(pa.v - pg.v) < 1e-9;
}
