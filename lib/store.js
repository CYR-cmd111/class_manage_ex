'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const {
  GRADE_PRESETS,
  BADGES,
  TITLES,
  STARTER_SHOP_ITEMS,
  computeLevelFromXp,
  availableTitles,
  resolveTitleLabel,
  normalizeDiaryEmotions,
  isNegativeEmotion,
  resolveEmotion,
  demoLook,
} = require('./presets');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

function genId(prefix = 'id') {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
}

function hashSecret(secret) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(secret), salt, 32).toString('hex');
  return `${salt}:${hash}`;
}

function verifySecret(secret, stored) {
  if (!stored || typeof stored !== 'string' || !stored.includes(':')) return false;
  const [salt, expectedHex] = stored.split(':');
  try {
    const actual = crypto.scryptSync(String(secret), salt, 32);
    const expected = Buffer.from(expectedHex, 'hex');
    if (actual.length !== expected.length) return false;
    return crypto.timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

function todayLocal(dateObj = new Date()) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return todayLocal(d);
}

function currentWeekKey(dateStr = todayLocal()) {
  const d = new Date(`${dateStr}T12:00:00`);
  const day = d.getDay(); // 0=Sun
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const mon = new Date(d.setDate(diff));
  return `W-${todayLocal(mon)}`;
}

function isValidPin(pin) {
  return /^\d{4}$/.test(String(pin || ''));
}

function slugifyCode(input) {
  const base = String(input || '')
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '')
    .slice(0, 20);
  return base || `with-${crypto.randomBytes(2).toString('hex')}`;
}

function createEmptyDb() {
  return {
    version: 1,
    teachers: [],
    sessions: [],
    classrooms: [],
    students: [],
    roles: [],
    roleChecks: [], // { id, classroomId, date, studentId, roleId, status: 'done'|'missed'|'absent', settledPeriodKey: null|string }
    settlements: [], // { id, classroomId, periodKey, totalPaid, totalTax, count, createdAt }
    transactions: [], // { id, classroomId, studentId, type, amount, balanceAfter, reason, relatedId, createdBy, createdAt, reversedById }
    xpLogs: [], // { id, classroomId, studentId, amount, category, selTag, reason, createdAt }
    shopItems: [],
    purchases: [], // { id, classroomId, studentId, itemId, itemName, category, icon, priceSnapshot, status: 'pending'|'approved'|'rejected'|'used', createdAt, processedAt, avatarSlot, avatarItemId }
    diaries: [], // { id, classroomId, studentId, date, emotions[], intensity, content, needHelp, teacherSticker, teacherReply, repliedAt, createdAt, updatedAt }
    savingsLogs: [], // { id, classroomId, studentId, type: 'deposit'|'withdraw'|'interest', amount, balanceAfter, createdAt }
  };
}

function seedDemoData(db) {
  const teacherId = 'tch_demo';
  const classroomId = 'cls_demo_3_2';
  const preset = GRADE_PRESETS.mid;

  db.teachers.push({
    id: teacherId,
    username: 'teacher',
    name: '김하늘 선생님',
    passwordHash: hashSecret('1234'),
    createdAt: new Date().toISOString(),
  });

  db.classrooms.push({
    id: classroomId,
    teacherId,
    className: '3학년 2반 해바라기 마을',
    classCode: 'with-3-2',
    gradeBand: 'mid',
    currencyName: '위드',
    payCycle: 'weekly',
    payDayLabel: '금요일',
    taxRate: preset.defaultTaxRate,
    enableTax: preset.enableTaxByDefault,
    enableBank: preset.enableBankByDefault,
    bankInterestRate: 5,
    diaryRewardXp: 10,
    diaryStreakBonusXp: 20,
    allowStudentPinChange: true,
    classFund: 45,
    classFundGoal: 500,
    classFundReward: '반 전체 보드게임 & 간식 데이 🎉',
    missionGoalXp: 1000,
    missionTitle: '햇살 마을 나무 키우기',
    todayNotice: '오늘의 미션: 친구에게 고운 말 한마디 건네고, 감정일기 쓰기!',
    createdAt: new Date().toISOString(),
  });

  const roles = preset.starterRoles.map((r, idx) => ({
    id: `role_demo_${idx + 1}`,
    classroomId,
    ...r,
    isActive: true,
  }));
  db.roles.push(...roles);

  const shopItems = STARTER_SHOP_ITEMS.map((item, idx) => ({
    id: `item_demo_${idx + 1}`,
    classroomId,
    ...item,
    isActive: true,
  }));
  db.shopItems.push(...shopItems);

  const demoStudents = [
    { num: 1, name: '김민준', species: 'fox', bodyColor: '#FFD1B3', xp: 145, balance: 210, savings: 60, roleIdx: 0, title: 'explorer', ownedAvatar: ['straw_hat'], equipped: { hat: 'straw_hat', pet: null, bg: 'cream' } },
    { num: 2, name: '이서연', species: 'bunny', bodyColor: '#FFE0EB', xp: 185, balance: 260, savings: 100, roleIdx: 1, title: 'explorer', ownedAvatar: ['flower', 'bunny'], equipped: { hat: 'flower', pet: 'bunny', bg: 'mint' } },
    { num: 3, name: '박도윤', species: 'bear', bodyColor: '#EBD4BE', xp: 95, balance: 130, savings: 0, roleIdx: 2, title: 'helper', ownedAvatar: [], equipped: { hat: null, pet: null, bg: 'cream' } },
    { num: 4, name: '최지우', species: 'cat', bodyColor: '#E8DEF8', xp: 165, balance: 190, savings: 80, roleIdx: 3, title: 'explorer', ownedAvatar: ['bear'], equipped: { hat: null, pet: 'bear', bg: 'sunset' } },
    { num: 5, name: '정하준', species: 'shiba', bodyColor: '#FFE8B6', xp: 75, balance: 160, savings: 0, roleIdx: 4, title: 'helper', ownedAvatar: [], equipped: { hat: null, pet: null, bg: 'cream' } },
    { num: 6, name: '강수아', species: 'chick', bodyColor: '#FFF3B0', xp: 120, balance: 175, savings: 50, roleIdx: 5, title: 'explorer', ownedAvatar: ['flower'], equipped: { hat: 'flower', pet: null, bg: 'cream' } },
    { num: 7, name: '조예준', species: 'panda', bodyColor: '#EEF2F5', xp: 60, balance: 115, savings: 0, roleIdx: 0, title: 'helper', ownedAvatar: [], equipped: { hat: null, pet: null, bg: 'cream' } },
    { num: 8, name: '윤채원', species: 'frog', bodyColor: '#D6F0D8', xp: 205, balance: 295, savings: 120, roleIdx: 6, title: 'citizen', ownedAvatar: ['crown', 'bunny', 'mint'], equipped: { hat: 'crown', pet: 'bunny', bg: 'mint' } },
  ];

  const pinHash = hashSecret('1234');
  const today = todayLocal();

  demoStudents.forEach((ds) => {
    const id = `stu_demo_${ds.num}`;
    const lvl = computeLevelFromXp(ds.xp);
    db.students.push({
      id,
      classroomId,
      number: ds.num,
      name: ds.name,
      passwordHash: pinHash,
      status: 'active',
      roleId: roles[ds.roleIdx].id,
      xp: ds.xp,
      level: lvl.level,
      balance: ds.balance,
      savingsBalance: ds.savings,
      streakCount: ds.num % 2 === 0 ? 3 : 2,
      selectedTitleId: ds.title,
      avatar: {
        species: ds.species,
        bodyColor: ds.bodyColor,
        hat: ds.equipped.hat,
        pet: ds.equipped.pet,
        bg: ds.equipped.bg,
        ...demoLook(ds.num).look,
      },
      ownedAvatarItems: [...ds.ownedAvatar, ...demoLook(ds.num).owned],
      createdAt: new Date().toISOString(),
    });

    // 과거 2일 역할 수행 체크
    for (let d = 1; d <= 2; d++) {
      db.roleChecks.push({
        id: genId('chk'),
        classroomId,
        date: daysAgo(d),
        studentId: id,
        roleId: roles[ds.roleIdx].id,
        status: 'done',
        settledPeriodKey: null,
      });
    }

    // 샘플 통장 내역
    db.transactions.push({
      id: genId('tx'),
      classroomId,
      studentId: id,
      type: 'salary',
      amount: 80,
      balanceAfter: ds.balance,
      reason: '지난주 1인 1역 급여 정산',
      relatedId: null,
      createdBy: teacherId,
      createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
      reversedById: null,
    });

    db.xpLogs.push({
      id: genId('xp'),
      classroomId,
      studentId: id,
      amount: 10,
      category: 'role',
      selTag: 'responsibility',
      reason: '1인 1역 성실 수행',
      createdAt: new Date(Date.now() - 86400000).toISOString(),
    });
  });

  // 샘플 감정일기 (교사 대시보드 마음 신호등 & 익명 통계 체험용)
  const sampleDiaries = [
    { stu: 1, d: 2, emotions: ['happy'], intensity: 4, content: '체육 시간에 친구랑 피구를 해서 즐거웠어요!', needHelp: false, sticker: '🌟', reply: '활기찬 하루였네요! 멋져요 😊' },
    { stu: 1, d: 1, emotions: ['calm'], intensity: 3, content: '조용히 독서하니까 마음이 편했어요.', needHelp: false, sticker: '💛', reply: '마음 돌보기를 잘했네요.' },
    { stu: 2, d: 2, emotions: ['excited', 'happy'], intensity: 5, content: '도서 정리할 때 새 책이 와서 신났어요.', needHelp: false, sticker: '👍', reply: '사서 역할 너무 고마워요!' },
    { stu: 2, d: 1, emotions: ['happy'], intensity: 4, content: '모둠 발표를 무사히 끝내서 뿌듯해요.', needHelp: false, sticker: null, reply: null },
    { stu: 2, d: 0, emotions: ['calm'], intensity: 3, content: '오늘 아침 공기가 상쾌해서 기분이 좋았어요.', needHelp: false, sticker: null, reply: null },
    // 3일 연속 부정 감정 + 도움 필요 -> 마음 신호등 예시
    { stu: 3, d: 2, emotions: ['worried'], intensity: 4, content: '숙제가 조금 어려워서 걱정됐어요.', needHelp: false, sticker: '🤗', reply: '어려운 부분은 언제든 물어봐요.' },
    { stu: 3, d: 1, emotions: ['sad'], intensity: 4, content: '쉬는 시간에 같이 놀 친구가 없어서 속상했어요.', needHelp: false, sticker: '💛', reply: '선생님이 도윤이 마음 꼭 기억할게요.' },
    { stu: 3, d: 0, emotions: ['worried', 'sad'], intensity: 5, content: '오늘도 조금 기운이 없어요. 선생님이랑 이야기하고 싶어요.', needHelp: true, sticker: null, reply: null },
    { stu: 4, d: 1, emotions: ['thinking'], intensity: 3, content: '그림을 어떻게 그릴지 고민됐지만 끝까지 해냈어요.', needHelp: false, sticker: '👏', reply: '끝까지 도전한 게 대단해요!' },
    { stu: 6, d: 0, emotions: ['happy'], intensity: 4, content: '급식 메뉴가 좋아하는 거여서 행복해요!', needHelp: false, sticker: null, reply: null },
    { stu: 8, d: 0, emotions: ['excited'], intensity: 5, content: '아바타 왕관 사서 너무 기뻐요!', needHelp: false, sticker: '🌟', reply: '반짝반짝 잘 어울려요!' },
  ];

  sampleDiaries.forEach((sd) => {
    const dt = daysAgo(sd.d);
    db.diaries.push({
      id: genId('dry'),
      classroomId,
      studentId: `stu_demo_${sd.stu}`,
      date: dt,
      emotions: sd.emotions,
      intensity: sd.intensity,
      content: sd.content,
      needHelp: sd.needHelp,
      teacherSticker: sd.sticker,
      teacherReply: sd.reply,
      repliedAt: sd.reply ? new Date(Date.now() - 3600000 * 6).toISOString() : null,
      createdAt: `${dt}T09:00:00.000Z`,
      updatedAt: `${dt}T09:00:00.000Z`,
    });
  });

  // 대기 중인 상점 구매 요청 1건
  db.purchases.push({
    id: genId('pur'),
    classroomId,
    studentId: 'stu_demo_4',
    itemId: shopItems[1].id,
    itemName: shopItems[1].name,
    category: shopItems[1].category,
    icon: shopItems[1].icon,
    priceSnapshot: shopItems[1].price,
    status: 'pending',
    avatarSlot: null,
    avatarItemId: null,
    createdAt: new Date(Date.now() - 1800000).toISOString(),
    processedAt: null,
  });

  // 승인된 구매(아바타 착용 완료 예시)
  db.purchases.push({
    id: genId('pur'),
    classroomId,
    studentId: 'stu_demo_2',
    itemId: shopItems[6].id,
    itemName: shopItems[6].name,
    category: shopItems[6].category,
    icon: shopItems[6].icon,
    priceSnapshot: shopItems[6].price,
    status: 'approved',
    avatarSlot: 'hat',
    avatarItemId: 'flower',
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    processedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
  });
}

class Store {
  constructor() {
    this.db = null;
    this.load();
  }

  load() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(DB_FILE)) {
      try {
        const raw = fs.readFileSync(DB_FILE, 'utf8');
        this.db = JSON.parse(raw);
        if (!this.db.sessions) this.db.sessions = [];
        if (!this.db.savingsLogs) this.db.savingsLogs = [];
        if (!this.db.settlements) this.db.settlements = [];
        return;
      } catch (e) {
        console.error('Failed to parse DB file, backing up and recreating:', e.message);
        fs.copyFileSync(DB_FILE, `${DB_FILE}.bak-${Date.now()}`);
      }
    }
    this.db = createEmptyDb();
    seedDemoData(this.db);
    this.save();
  }

  save() {
    const tmp = `${DB_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.db, null, 2), 'utf8');
    fs.renameSync(tmp, DB_FILE);
  }

  createSession(payload) {
    const token = crypto.randomBytes(24).toString('hex');
    const session = {
      token,
      ...payload, // { role: 'teacher', teacherId } or { role: 'student', studentId, classroomId }
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 14).toISOString(), // 14 days
    };
    this.db.sessions.push(session);
    // Keep session list tidy
    if (this.db.sessions.length > 500) {
      this.db.sessions = this.db.sessions.slice(-400);
    }
    this.save();
    return session;
  }

  getSession(token) {
    if (!token) return null;
    const now = Date.now();
    const s = this.db.sessions.find((x) => x.token === token);
    if (!s) return null;
    if (new Date(s.expiresAt).getTime() < now) {
      this.deleteSession(token);
      return null;
    }
    return s;
  }

  deleteSession(token) {
    if (!token) return;
    this.db.sessions = this.db.sessions.filter((x) => x.token !== token);
    this.save();
  }

  sanitizeStudent(student, includePrivate = false) {
    const lvl = computeLevelFromXp(student.xp);
    const diaryCount = this.db.diaries.filter((d) => d.studentId === student.id).length;
    const roleChecksDone = this.db.roleChecks.filter((c) => c.studentId === student.id && c.status === 'done').length;
    const stats = { diaryCount, roleChecksDone };
    const unlockedBadges = BADGES.filter((b) => b.condition({ ...student, level: lvl.level }, stats)).map((b) => ({
      id: b.id,
      name: b.name,
      icon: b.icon,
      desc: b.desc,
    }));
    const unlockedTitles = availableTitles(student, lvl.level);
    const base = {
      id: student.id,
      classroomId: student.classroomId,
      number: student.number,
      name: student.name,
      status: student.status,
      roleId: student.roleId,
      xp: student.xp,
      level: lvl.level,
      currentXp: lvl.currentXp,
      neededXp: lvl.neededXp,
      streakCount: student.streakCount || 0,
      selectedTitleId: student.selectedTitleId || 'villager',
      selectedTitleLabel: resolveTitleLabel(student),
      avatar: student.avatar,
      ownedAvatarItems: student.ownedAvatarItems || [],
      ownedTitles: student.ownedTitles || [],
      badges: unlockedBadges,
      unlockedTitles,
    };
    if (includePrivate) {
      base.balance = student.balance;
      base.savingsBalance = student.savingsBalance || 0;
      base.diaryCount = diaryCount;
      base.roleChecksDone = roleChecksDone;
    }
    return base;
  }

  recomputeStreak(studentId) {
    const dates = [...new Set(this.db.diaries.filter((d) => d.studentId === studentId).map((d) => d.date))].sort().reverse();
    if (!dates.length) return 0;
    const today = todayLocal();
    const yesterday = daysAgo(1);
    if (dates[0] !== today && dates[0] !== yesterday) return 0;
    let streak = 1;
    for (let i = 1; i < dates.length; i++) {
      const prev = new Date(`${dates[i - 1]}T12:00:00`);
      const curr = new Date(`${dates[i]}T12:00:00`);
      const diffDays = Math.round((prev - curr) / 86400000);
      if (diffDays === 1) streak += 1;
      else break;
    }
    return streak;
  }

  addXp(classroomId, studentId, amount, category, selTag, reason) {
    const student = this.db.students.find((s) => s.id === studentId && s.classroomId === classroomId);
    if (!student) return null;
    const addAmount = Math.max(0, Math.round(Number(amount) || 0));
    if (addAmount <= 0) return { student, leveledUp: false, oldLevel: student.level, newLevel: student.level };
    const oldLevel = computeLevelFromXp(student.xp).level;
    student.xp = (student.xp || 0) + addAmount;
    const newLevel = computeLevelFromXp(student.xp).level;
    student.level = newLevel;
    this.db.xpLogs.push({
      id: genId('xp'),
      classroomId,
      studentId,
      amount: addAmount,
      category,
      selTag: selTag || null,
      reason: reason || '',
      createdAt: new Date().toISOString(),
    });
    return { student, leveledUp: newLevel > oldLevel, oldLevel, newLevel, added: addAmount };
  }

  addTransaction(classroomId, studentId, type, amount, reason, createdBy, relatedId = null) {
    const student = this.db.students.find((s) => s.id === studentId && s.classroomId === classroomId);
    if (!student) return null;
    const delta = Math.round(Number(amount) || 0);
    student.balance = (student.balance || 0) + delta;
    const tx = {
      id: genId('tx'),
      classroomId,
      studentId,
      type,
      amount: delta,
      balanceAfter: student.balance,
      reason: reason || '',
      relatedId,
      createdBy: createdBy || 'system',
      createdAt: new Date().toISOString(),
      reversedById: null,
    };
    this.db.transactions.push(tx);
    return tx;
  }

  computeAttentionAlerts(classroom) {
    const preset = GRADE_PRESETS[classroom.gradeBand] || GRADE_PRESETS.mid;
    const activeStudents = this.db.students.filter((s) => s.classroomId === classroom.id && s.status === 'active');
    const alerts = [];
    for (const s of activeStudents) {
      const sDiaries = this.db.diaries
        .filter((d) => d.studentId === s.id)
        .sort((a, b) => (a.date < b.date ? 1 : -1));
      if (!sDiaries.length) continue;
      const latest = sDiaries[0];
      const reasons = [];
      if (latest.needHelp && latest.date >= daysAgo(3)) {
        reasons.push('선생님께 대화/도움을 요청했어요');
      }
      if (sDiaries.length >= 3) {
        const last3 = sDiaries.slice(0, 3);
        const allNeg = last3.every((d) => (d.emotions || []).some((em) => isNegativeEmotion(em, preset)));
        if (allNeg) {
          reasons.push('최근 3회 연속 힘든 감정을 기록했어요');
        }
      }
      if (reasons.length) {
        alerts.push({
          studentId: s.id,
          number: s.number,
          name: s.name,
          latestDate: latest.date,
          latestEmotions: latest.emotions,
          latestIntensity: latest.intensity,
          needHelp: latest.needHelp,
          reasons,
          replied: Boolean(latest.teacherReply),
        });
      }
    }
    return alerts;
  }

  computeBoardSummary(classroom) {
    const activeStudents = this.db.students.filter((s) => s.classroomId === classroom.id && s.status === 'active');
    const today = todayLocal();
    const todayDiaries = this.db.diaries.filter((d) => d.classroomId === classroom.id && d.date === today);
    const todayChecks = this.db.roleChecks.filter((c) => c.classroomId === classroom.id && c.date === today && c.status === 'done');
    const totalXp = activeStudents.reduce((acc, s) => acc + (s.xp || 0), 0);
    // 전자칠판 공개 모드: 개인 잔액, 감정일기 본문, 도움 필요 플래그 절대 미포함!
    return {
      className: classroom.className,
      classCode: classroom.classCode,
      gradeBand: classroom.gradeBand,
      currencyName: classroom.currencyName,
      todayNotice: classroom.todayNotice,
      studentCount: activeStudents.length,
      todayDiaryCount: todayDiaries.length,
      todayRoleDoneCount: todayChecks.length,
      totalClassXp: totalXp,
      missionTitle: classroom.missionTitle || '햇살 마을 나무 키우기',
      missionGoalXp: classroom.missionGoalXp || 1000,
      classFund: classroom.classFund || 0,
      classFundGoal: classroom.classFundGoal || 500,
      classFundReward: classroom.classFundReward || '',
    };
  }
}

module.exports = {
  Store,
  genId,
  hashSecret,
  verifySecret,
  todayLocal,
  daysAgo,
  currentWeekKey,
  isValidPin,
  slugifyCode,
};
