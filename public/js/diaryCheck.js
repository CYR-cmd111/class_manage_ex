// 대충 쓴 글 알아채기 (감정일기 · 친구 칭찬)
// 잘 썼는지를 점수로 매기지 않고, '무슨 일이 있었는지'가 한 가지라도 들어 있는지만 봐요.
//
// 방법: 글을 낱말로 나눈 뒤, "그냥·몰라·재밌었어·오늘·너무"처럼 어느 날에나 쓸 수 있는 말을 모두 지워요.
//       지우고 나서 남는 말이 없으면 '단순한 답'이에요. 띄어쓰기 없이 붙여 써도("그냥재밌었어요") 알아채요.

export const MIN_REASON = 10;

// 어느 날에나 쓸 수 있는 말 (붙여 써도 알아채도록 두 글자 이상만)
const WEAK = (
  // 얼버무리는 말
  '그냥저냥 그냥 걍 기냥 몰라 몰랑 몰러 모름 모르겠 모르게 몰겠 몰르 글쎄 딱히 별로 별루 대충 암튼 아무튼 하여튼 어쨌든 그저그래 그저그랬 그저그럼 그저 그럭저럭 쏘쏘 소소 평범 보통 ' +
  '똑같 비슷 그대로 아무거나 아무것도 아무일 아무 별일 별거 특별한 특별히 특별 없음 없었 없어 없다 없습 없는 없네 없지 있었 있음 있다 있어 있습 이유 없이 왜냐하면 왜냐면 왜냐 때문에 때문 비밀 패스 노코멘트 ' +
  '어쩌구 저쩌구 어쩌고 저쩌고 블라블라 이러쿵 저러쿵 어쩌라고 귀찮 ' +
  // 때·정도·잇는 말
  '오늘 어제 내일 하루 종일 매일 항상 맨날 요즘 지금 아까 이번 너무 넘나 진짜 정말 증말 완전 아주 매우 되게 엄청 무척 많이 조금 쪼금 살짝 약간 제일 가장 정도 ' +
  '그래서 그리고 그런데 근데 하지만 그러나 그랬 그래 그렇 그런 이런 이렇게 그렇게 역시 또한 다시 계속 나는 내가 저는 제가 나도 나의 저의 우리 ' +
  '기분 마음 느낌 생각 감정 학교 재미 ' +
  // 감정·평가만 하는 말 (이유가 함께 있으면 괜찮아요)
  '재밌 재밋 재미있 재미잇 재미없 재미업 잼있 잼났 잼잇 꿀잼 노잼 핵잼 잼써 재밌써 좋았 좋아 좋은 좋다 좋음 좋네 좋습 좋고 좋게 조았 조아 조음 굿굿 굿 싫었 싫어 싫다 싫음 싫은 시러 시름 ' +
  '기뻤 기쁘 기뻐 기쁨 기쁜 슬펐 슬프 슬퍼 슬픔 슬픈 행복 신났 신나 신남 신난 즐거웠 즐거워 즐거움 즐거운 즐거 즐겁 화났 화나 화남 화가 짜증 속상 우울 심심 지루 무서웠 무서워 무섭 무서움 불안 답답 ' +
  '힘들었 힘들 힘듦 힘듬 편안 편했 편해 편함 설렜 설레 뿌듯 괜찮 갠찮 나빴 나빠 나쁘 나쁨 나쁜 안좋 별로였 최고 최악 대박 짱이 짱 멋졌 멋져 멋지 멋있 착해 착하 착한 착함 친절 예뻐 예쁘 예뻤 고마웠 고마워 고맙 감사 부끄러 부러웠 부러워 외로웠 외로워 ' +
  '많았 많아 많은 놀았 났어 났다 났음 났습 납니 무지 헤헤 히히 호호 하하 크크 해요 했어요 했다 합니다 거같 것같 듯해 같아 같았 같다 같습'
).split(/\s+/).filter(Boolean);

// 뒤에 붙는 말끝·조사
const TAIL = (
  '니다 습니다 습니당 습니다만 입니다 합니다 했습니다 이었 이에요 이예요 예요 에요 였 었 았 했 하 해 한 함 할 하고 하는 해서 하다 했다 했어 했어요 되 돼 됐 된 ' +
  '어요 아요 어용 아용 여요 어 아 여 요 용 욥 욤 욧 욬 염 여 다 당 음 슴 움 임 ㅁ 네 네요 지 지요 죠 고 구 서 써 니까 기 게 는데 은데 던 거든 거든요 듯 라 라고 랄까 씀 겠 냥 ' +
  '은 는 이 가 을 를 도 만 의 에 에는 에서 로 으로 랑 와 과 인데 이다 이라 이라서 여서 이고 났 나 난 남 날 웠 워 운 졌 져 럽 러웠 스러웠 스러워 스럽 같 것 거 일 적 때 중 들 뿐 말 점'
).split(/\s+/);

// 혼자 있을 때만 약한 말로 보는 한 글자·짧은 말 ("게임"이 "게+임"으로 지워지지 않게 따로 봐요)
const LONE = new Set(
  ('나 난 내 저 전 제 넌 너 걔 일 일이 일은 일도 일을 것 것이 것은 거 게 건 걸 날 날이 날은 말 말이 말은 더 또 잘 안 못 왜 그 이 저 뭐 뭔 뭐가 네 넵 예 응 웅 엉 어 음 흠 아 오 와 우와 야 헐 아니 아니요 아뇨 아니오 ' +
    '수 좀 꽤 다 참 막 꼭 별 딱 넘 늘 한 함 해 해서 하고 했 했다 했어 했어요 하는 하다 하루 되 됨 됐다 됐어 됐어요 끝 끄읕 그만 이상 이하 등 때 및 이다 입니다 이에요 같다 같아 같아요 같은 하나 것도 거도 수도 줄 데 편 쪽 점 몇 어떤 어떻게 무슨 어디 누가 언제 나요 나서 나고 나는데 써야 쓴다 써요 씁니다 썼다 중입니다 중이다 중임 중이에요 보냈다 보냈어요 보냈습니다 보냄 지냈다 지냈어요 지냈습니다 ' +
    'ok okay good bad no yes idk hi hello so very').split(/\s+/)
);

// 통째로 지우는 말투 (띄어쓰기가 달라도)
const PHRASES = [
  /할\s*(말|이야기|얘기)\s*(이|가|은|는|도|을)?\s*(딱히\s*|별로\s*|아무것도\s*|하나도\s*)?(없|업|읎)[가-힣]*/g,
  /(말|이야기|얘기|말하기)?\s*안\s*(할래|할거|할\s*거|말할|쓸래|쓸거|쓸\s*거|알려)[가-힣]*/g,
  /(쓸|적을|말할|쓰고\s*싶은|생각나는|떠오르는|기억나는|기억에\s*남는)\s*(말|거|게|것|일|내용|이야기|얘기)?\s*(이|가|은|는|도|을)?\s*(딱히\s*|별로\s*|아무것도\s*|하나도\s*)?(없|업|읎)[가-힣]*/g,
  /(뭘|뭐|무엇을|뭐라고|어떻게)\s*(를|을)?\s*(써야|쓸지|쓰지|적어야|적을지|해야)\s*(할지|될지|하지|되지|돼|해|함|하나|하는지)?\s*(잘\s*)?(모르|몰라|모름|몰르)?[가-힣]*/g,
  /(일기\s*)?(말|이야기|얘기|쓰|적)(하)?기(도|가|는)?\s*(너무\s*|진짜\s*)?(싫|귀찮|시러|힘들)[가-힣]*/g,
  /(기억|생각)(이|도|은)?\s*(잘\s*|하나도\s*)?(안|않)\s*(나|남|났|난|납)[가-힣]*/g,
  /(열|십|10)\s*(글자|자)[가-힣]*(\s*(이상|채우|채워|채웠|쓰|써|넘)[가-힣]*)*/g,
  /글자\s*(수)?\s*(를|을|만)?\s*(채우|채워|채웠|맞추|때우)[가-힣]*/g,
  /(유리|재료|벽돌|경험치|xp)\s*(좀|를|을|만)?\s*(주세요|줘|주라|받으려|받고\s*싶|받을|내놔|얻으려)[가-힣]*/gi,
  /(가나다라?|마바사아?|자차카타?|파하|아야어여?|에베베|abc[a-z]*|qwe[a-z]*|asd[a-z]*|zxc[a-z]*|1234\d*)/gi,
  /(특별한|별|아무|아무런|별다른|재미있는|재밌는)\s*(일|거|것|게)(이|은|도|가)?\s*(안\s*)?(없|업|있|안)[가-힣]*/g,
  /(다|전부|그냥|모두)\s*(좋|싫|재밌|재미있)[가-힣]*/g,
];

// '너어어어무' → '너무', '재밌어요오오' → '재밌어요'
const VOWEL = { 1: 0, 2: 0, 3: 0, 5: 4, 6: 4, 7: 4, 12: 8, 17: 13 };
const vowelOf = (ch) => {
  const n = ch.charCodeAt(0) - 0xac00;
  if (n < 0 || n > 11171 || n % 28) return -1;
  const v = Math.floor(n / 28) % 21;
  return VOWEL[v] ?? v;
};
function unstretch(t) {
  return t.replace(/(.?)([아어오우으이에])\2+/g, (_, before, v) => (before && vowelOf(before) === vowelOf(v) ? before : before + v));
}

// 글자를 고르게: 자음·모음만 쓴 것(ㅋㅋ, ㅇㅇ), 이모지, 문장부호를 빼고 늘여 쓴 글자(너어어무, 아아아아)를 줄여요
function clean(text) {
  return unstretch(String(text || '').normalize('NFC'))
    .toLowerCase()
    .replace(/[ㄱ-ㅎㅏ-ㅣ]+/g, ' ')
    .replace(/[^0-9a-z가-힣\s]/g, ' ')
    .replace(/([가-힣a-z0-9])\1{2,}/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

const byLength = (a, b) => b.length - a.length;
const WEAKS = [...new Set(WEAK)].sort(byLength);
const TAILS = [...new Set(TAIL)].filter(Boolean).sort(byLength);

// 낱말 전체가 '약한 말 + 말끝'으로만 이루어졌는지
function isWeakWord(w) {
  if (LONE.has(w) || /^\d+$/.test(w) || /^(날|일|것|거)(이었|이였|였|이에|입니)[가-힣]{0,4}$/.test(w)) return true;
  if (w.length > 60) return false;
  const reach = new Set([0]);
  for (let i = 0; i < w.length; i++) {
    if (!reach.has(i)) continue;
    for (const k of WEAKS) if (w.startsWith(k, i)) reach.add(i + k.length);
    if (i > 0) for (const t of TAILS) if (w.startsWith(t, i)) reach.add(i + t.length);
  }
  return reach.has(w.length);
}

function contentWords(text) {
  let t = clean(text).replace(/할\s*일(이|도)?\s*(?=없)/g, '할일거리 '); // '할 일이 없어서 심심했다'는 이유가 있는 글
  for (const p of PHRASES) t = t.replace(p, ' ');
  return t.split(' ').filter((w) => w && !isWeakWord(w));
}

// 화면에 보이는 글자 수 (띄어쓰기 포함, ㅋㅋㅋ·이모지·문장부호는 세지 않아요)
export function reasonLength(text) {
  return clean(text).length;
}

const MESSAGES = {
  empty: '왜 그런 기분이 들었는지 한 문장만 들려줄래?',
  short: `조금만 더 들려줄래? ${MIN_REASON}자가 넘으면 돼요.`,
  vague: '무슨 일이 있었는지 한 가지만 더 들려줄래?',
  mash: '무슨 말인지 알고 싶어요. 오늘 있었던 일로 다시 써 줄래?',
  repeat: '같은 말이 되풀이돼요. 다른 이야기도 하나 들려줄래?',
  same: '지난번 일기와 똑같아요. 오늘은 무엇이 달랐나요?',
};

// options.prompts: 질문 도우미 문장 (질문만 붙여 넣고 답을 안 쓴 경우를 알아채려고 빼고 봐요)
// options.previous: 최근에 쓴 글들
export function checkReason(text, { prompts = [], previous = [] } = {}) {
  let raw = String(text || '');
  for (const p of prompts) raw = raw.split(p).join(' ');
  const result = (code) => ({ ok: code === 'ok', code, message: MESSAGES[code] || '' });
  if (!raw.trim()) return result('empty');

  const t = clean(raw);
  const letters = t.replace(/\s/g, '');
  const korean = (letters.match(/[가-힣]/g) || []).length;
  const jamo = (raw.match(/[ㄱ-ㅎㅏ-ㅣ]/g) || []).length;
  if (!letters || (letters.length < 4 && jamo > 4)) return result('mash');
  if (t.length < MIN_REASON) {
    // 'ㅋㅋㅋㅋ'나 '아아아아'를 빼고 나니 짧아진 글
    return result(raw.trim().length >= MIN_REASON * 1.5 && contentWords(raw).length === 0 ? 'vague' : 'short');
  }
  // 자판을 마구 누른 글: 한글이 거의 없고 영어 낱말로도 안 보일 때
  if (korean < letters.length * 0.3) {
    const words = t.split(' ').filter((w) => /^[a-z]+$/.test(w));
    const wordlike = words.filter((w) => w.length <= 12 && /[aeiouy]/.test(w) && !/[^aeiouy]{5}/.test(w));
    if (words.length < 3 || wordlike.length < words.length * 0.7) return result('mash');
  }

  const words = t.split(' ');
  const kinds = new Set(words);
  if (words.length >= 3 && kinds.size <= words.length / 3) return result('repeat');
  if (/^(.{1,6}?)\1{2,}$/.test(letters)) return result('repeat');
  const syllables = new Set(letters);
  if (letters.length >= 10 && syllables.size <= 3) return result('repeat');

  const mine = contentWords(raw);
  if (!mine.length || mine.join('').length < 2) return result('vague');

  const key = [...new Set(mine)].sort().join('|');
  for (const old of previous) {
    if (!old) continue;
    if (clean(old) === t || [...new Set(contentWords(old))].sort().join('|') === key) return result('same');
  }
  return result('ok');
}
