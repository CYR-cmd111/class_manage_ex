// 위드 빌리지 자동 점검: 서버 방식과 브라우저 단독 방식에 같은 시나리오를 돌립니다.
// 실행: npm test   (실제 data/db.json은 건드리지 않아요)

export async function runScenario(call, label) {
  let pass = 0;
  const failures = [];
  const ok = (cond, msg, extra = '') => {
    if (cond) pass++;
    else failures.push(`${msg} ${extra}`);
  };
  const login = async (body) => (await call('POST', '/api/student/login', body)).j.token;

  // --- 교사 기본 ---
  let r = await call('POST', '/api/teacher/login', { username: 'teacher', password: 'wrong' });
  ok(r.s === 401, '틀린 교사 비밀번호 거절', r.s);
  r = await call('POST', '/api/teacher/login', { username: 'teacher', password: '1234' });
  ok(r.j.token, '교사 로그인');
  const T = r.j.token;
  const cid = (await call('GET', '/api/teacher/classrooms', null, T)).j.classrooms[0].id;
  r = await call('GET', `/api/teacher/classrooms/${cid}/dashboard`, null, T);
  ok(r.s === 200 && r.j.students.length === 8, '대시보드');
  const st = r.j.students;
  ok(r.j.advanced && r.j.advanced.enableCredit === false && !('transfers' in r.j), '중학년 기본값: 신용등급 꺼짐 · 송금 없음');

  r = await call('POST', `/api/teacher/classrooms/${cid}/role-checks`, { checks: st.map((s) => ({ studentId: s.id, status: 'done' })) }, T);
  ok(r.j.xpAwardedCount === st.length, '역할 체크 XP 지급');
  r = await call('POST', `/api/teacher/classrooms/${cid}/role-checks`, { checks: st.map((s) => ({ studentId: s.id, status: 'done' })) }, T);
  ok(r.j.xpAwardedCount === 0, '같은 날 XP 중복 방지');
  r = await call('POST', `/api/teacher/classrooms/${cid}/settle-salaries`, {}, T);
  ok(r.s === 200, '급여 정산', r.s);
  r = await call('POST', `/api/teacher/classrooms/${cid}/settle-salaries`, {}, T);
  ok(r.s === 409, '급여 중복 지급 방지', r.s);

  // --- 학생 기본 ---
  r = await call('POST', '/api/student/login', { classCode: 'with-3-2', studentId: st[0].id, pin: '0000' });
  ok(r.s === 401, '틀린 PIN 거절', r.s);
  const S1 = await login({ classCode: 'with-3-2', studentId: st[0].id, pin: '1234' });
  const S2 = await login({ classCode: 'with-3-2', studentId: st[1].id, pin: '1234' });
  ok(S1 && S2, '학생 로그인');
  const bal0 = (await call('GET', '/api/student/home', null, S1)).j.student.balance;
  r = await call('POST', '/api/student/diaries', { emotions: ['happy'], intensity: 2, content: '친구가 도와줘서 고마웠어요. 숙제는 어려웠어요' }, S1);
  ok(r.j.isNew && r.j.xpAwarded > 0, '감정일기 작성 → XP');
  ok((await call('GET', '/api/student/home', null, S1)).j.student.balance === bal0, '감정일기는 위드 지급 없음');

  // 은행 & 저축 거래 종류
  await call('PATCH', `/api/teacher/classrooms/${cid}/settings`, { enableBank: true }, T);
  r = await call('POST', '/api/student/savings', { type: 'deposit', amount: 30 }, S1);
  ok(r.s === 200, '은행 저축', r.s);
  let home = (await call('GET', '/api/student/home', null, S1)).j;
  ok(home.transactions[0].type === 'savings_in', '저축 입금이 "벌금"이 아니라 "저축 입금"으로 기록', home.transactions[0].type);
  r = await call('POST', '/api/student/savings', { type: 'deposit', amount: 999999 }, S1);
  ok(r.s === 400, '잔액 초과 저축 거절', r.s);

  // 상점: 이중 승인 방지
  r = await call('POST', '/api/student/purchases', { itemId: home.shopItems.find((i) => i.category !== 'avatar' && i.price <= home.student.balance).id }, S1);
  ok(r.s === 200 || r.s === 201, '상점 구매 요청', r.s);
  const pid = r.j.purchase.id;
  r = await call('POST', `/api/teacher/purchases/${pid}/process`, { action: 'approve' }, T);
  ok(r.s === 200, '구매 승인', r.s);
  const balAfter1 = (await call('GET', '/api/student/home', null, S1)).j.student.balance;
  r = await call('POST', `/api/teacher/purchases/${pid}/process`, { action: 'approve' }, T);
  ok(r.s === 409, '같은 구매 두 번 승인 방지', r.s);
  ok((await call('GET', '/api/student/home', null, S1)).j.student.balance === balAfter1, '두 번째 승인에 위드가 또 빠지지 않음');

  // --- 가게 4곳: 칭호샵 · 쿠폰샵 · 매점 · 꾸미기 ---
  home = (await call('GET', '/api/student/home', null, S1)).j;
  const cats = new Set(home.shopItems.map((i) => i.category));
  ok(['title', 'coupon', 'snack', 'avatar'].every((c) => cats.has(c)), '가게 4곳 모두 상품 있음', [...cats].join(','));
  await call('POST', `/api/teacher/classrooms/${cid}/manual-reward`, { studentIds: [st[0].id], moneyAmount: 500, reason: '가게 시험용' }, T);
  const titleItem = home.shopItems.find((i) => i.category === 'title');
  r = await call('POST', '/api/student/purchases', { itemId: titleItem.id }, S1);
  ok(r.s === 200 || r.s === 201, '칭호 구매 신청', r.s);
  r = await call('POST', '/api/student/purchases', { itemId: titleItem.id }, S1);
  ok(r.s === 409, '같은 칭호 승인 대기 중 중복 신청 방지', r.s);
  const tp = (await call('GET', `/api/teacher/classrooms/${cid}/dashboard`, null, T)).j.purchases.find((p) => p.itemId === titleItem.id && p.status === 'pending');
  await call('POST', `/api/teacher/purchases/${tp.id}/process`, { action: 'approve' }, T);
  home = (await call('GET', '/api/student/home', null, S1)).j;
  ok(home.student.selectedTitleLabel === titleItem.name, '칭호 승인 → 바로 달림', home.student.selectedTitleLabel);
  ok(home.student.unlockedTitles.some((t) => t.source === 'shop'), '산 칭호가 칭호 목록에 보임');
  r = await call('POST', '/api/student/purchases', { itemId: titleItem.id }, S1);
  ok(r.s === 409, '이미 가진 칭호 재구매 방지', r.s);
  await call('POST', '/api/student/avatar', { selectedTitleId: 'villager' }, S1);
  r = await call('POST', '/api/student/avatar', { selectedTitleId: `shop:${titleItem.id}` }, S1);
  ok(r.j.student.selectedTitleLabel === titleItem.name, '산 칭호를 다시 골라 달기');
  r = await call('POST', '/api/student/avatar', { selectedTitleId: 'hero' }, S1);
  ok(r.j.student.selectedTitleId !== 'hero', '레벨 안 된 칭호는 못 고름');
  const snack = home.shopItems.find((i) => i.category === 'snack');
  r = await call('POST', '/api/student/purchases', { itemId: snack.id }, S1);
  const sp = r.j.purchase.id;
  await call('POST', `/api/teacher/purchases/${sp}/process`, { action: 'approve' }, T);
  home = (await call('GET', '/api/student/home', null, S1)).j;
  ok(home.shopItems.find((i) => i.id === snack.id).stock === snack.stock - 1, '매점 승인 → 재고 1 감소');
  r = await call('POST', `/api/student/purchases/${sp}/use`, {}, S1);
  ok(r.s === 400, '학생은 매점 물건을 직접 사용 처리 못 함', r.s);
  r = await call('POST', `/api/teacher/purchases/${sp}/process`, { action: 'mark_used' }, T);
  ok(r.s === 200 && r.j.purchase.status === 'used', '선생님 매점 전달 완료', r.s);
  r = await call('POST', `/api/teacher/classrooms/${cid}/shop-items`, { name: '웃음 전도사', category: 'title', price: 90, stock: 99, icon: '😄' }, T);
  ok((r.s === 200 || r.s === 201) && r.j.item.category === 'title', '선생님 칭호 상품 추가', r.s);
  r = await call('POST', `/api/teacher/classrooms/${cid}/shop-items`, { name: '이상한 종류', category: 'hack' }, T);
  ok(r.j.item?.category === 'coupon', '알 수 없는 종류는 쿠폰으로', r.j.item?.category);

  // --- 권한 ---
  r = await call('GET', `/api/teacher/classrooms/${cid}/dashboard`, null, S1);
  ok(r.s === 401 || r.s === 403, '학생은 교사 화면 접근 불가', r.s);
  r = await call('POST', '/api/teacher/register', { username: `other${Date.now()}`, name: '다른 선생님', password: 'abcd' });
  const O = r.j.token;
  r = await call('POST', `/api/teacher/classrooms/${cid}/manual-reward`, { studentIds: [st[0].id], moneyAmount: 9999, reason: 'x' }, O);
  ok(r.s === 404, '다른 선생님은 우리 반에 위드 못 줌', r.s);
  r = await call('PATCH', `/api/teacher/students/${st[0].id}`, { balance: 99999 }, T);
  ok((await call('GET', '/api/student/home', null, S1)).j.student.balance !== 99999, '학생 정보 수정으로 잔액 조작 불가');
  r = await call('GET', '/api/board/with-3-2');
  ok(r.s === 200 && !JSON.stringify(r.j).includes('고마웠어요'), '전자칠판에 일기 내용 노출 안 됨');

  // --- 송금 기능은 v1.5에서 없앰 ---
  r = await call('POST', '/api/student/transfers', { toStudentId: st[1].id, amount: 10 }, S1);
  ok(r.s === 404, '친구 송금 API 없음', r.s);
  await call('PATCH', `/api/teacher/classrooms/${cid}/settings`, { enableTransfer: true, enableCredit: true }, T);
  r = await call('GET', `/api/teacher/classrooms/${cid}/dashboard`, null, T);
  ok(r.j.advanced.enableTransfer === undefined, '설정으로 송금을 다시 켤 수 없음');

  // --- Phase 3: 신용등급 ---
  home = (await call('GET', '/api/student/home', null, S1)).j;
  ok(home.credit && ['A', 'B', 'C', 'D'].includes(home.credit.grade), `신용등급 계산 (${home.credit?.grade}, ${home.credit?.score}점)`);
  r = await call('GET', `/api/teacher/classrooms/${cid}/dashboard`, null, T);
  ok(Object.keys(r.j.credits).length === 8, '선생님 화면에 반 전체 신용등급');
  const savBefore = home.student.savingsBalance;
  r = await call('POST', `/api/teacher/classrooms/${cid}/pay-interest`, {}, T);
  const savAfter = (await call('GET', '/api/student/home', null, S1)).j.student.savingsBalance;
  const expected = Math.max(1, Math.round((savBefore * (5 + home.credit.interestBonus)) / 100));
  ok(savAfter - savBefore === expected, `신용등급 이자 보너스 반영 (+${savAfter - savBefore}, 기대 +${expected})`);

  // --- Phase 3: 회고 카드 ---
  const month = new Date().toISOString().slice(0, 7);
  r = await call('GET', `/api/student/review?month=${month}`, null, S1);
  ok(r.s === 200 && r.j.diaryCount >= 1, '월간 회고 카드');
  ok(r.j.warmSentences.some((w) => w.text.includes('고마웠어요')), '회고 카드: 따뜻한 문장 찾기');
  ok(!r.j.warmSentences.some((w) => w.text.includes('어려웠어요')), '회고 카드: 힘든 문장은 따뜻한 문장에서 제외');

  // --- Phase 3: 학부모 리포트 ---
  r = await call('GET', `/api/teacher/students/${st[0].id}/report?month=${month}`, null, T);
  ok(r.s === 200 && r.j.reports.length === 1, '학생 1명 리포트');
  const reportText = JSON.stringify(r.j);
  ok(!reportText.includes('고마웠어요') && !reportText.includes('emotions') && !reportText.includes('happy'), '리포트에 감정일기 내용·감정 없음');
  r = await call('GET', `/api/teacher/students/${st[0].id}/report?month=${month}`, null, O);
  ok(r.s === 404, '다른 선생님은 리포트 못 봄', r.s);
  r = await call('GET', `/api/teacher/classrooms/${cid}/reports?month=${month}`, null, T);
  ok(r.j.reports?.length === 8, '반 전체 리포트');
  r = await call('GET', `/api/student/review?month=${month}`, null, T);
  ok(r.s === 401 || r.s === 403, '선생님 계정으로는 학생 회고 카드 API 불가', r.s);

  // --- Phase 3: 시즌 마무리 ---
  r = await call('POST', `/api/teacher/classrooms/${cid}/season/close`, { confirmText: '틀린 이름', resetMoney: true }, T);
  ok(r.s === 400, '학급 이름이 틀리면 시즌 마무리 거절', r.s);
  const xpBefore = (await call('GET', '/api/student/home', null, S1)).j.student.xp;
  r = await call('POST', `/api/teacher/classrooms/${cid}/season/close`, { confirmText: '3학년 2반 해바라기 마을', resetMoney: true, resetXp: false, nextSeasonName: '2학기' }, T);
  ok(r.s === 200 && r.j.season.students.length === 8, '시즌 마무리 & 명예의 전당 저장', r.s);
  home = (await call('GET', '/api/student/home', null, S1)).j;
  ok(home.student.balance === 0 && home.student.savingsBalance === 0, '위드 새로 시작');
  ok(home.student.xp === xpBefore, '레벨 유지 선택 시 XP 그대로');
  ok(home.seasonRecords.length === 1 && home.seasonRecords[0].xp === xpBefore, '학생: 지난 시즌 내 기록');
  ok(!JSON.stringify(home.seasonRecords).includes(st[1].name), '학생은 다른 친구의 시즌 기록을 못 봄');
  r = await call('GET', `/api/teacher/classrooms/${cid}/dashboard`, null, T);
  ok(r.j.advanced.seasonName === '2학기' && r.j.classroom.classFund === 0, '새 시즌 이름 & 공동 기금 초기화');

  // --- v1.3: 내가 직접 쓰는 감정 ---
  r = await call('POST', '/api/student/diaries', { emotions: ['custom:😤:억울해', 'custom:🦄:유니콘', { emoji: '😭', label: '<b>엉엉' }], intensity: 3, content: '' }, S2);
  ok(r.s === 200 || r.s === 201, '직접 쓴 감정으로 일기 저장', r.s);
  ok(JSON.stringify(r.j.diary?.emotions) === JSON.stringify(['custom:😤:억울해', 'custom:😭:b엉엉']), '목록에 없는 이모티콘·위험 글자는 걸러짐', JSON.stringify(r.j.diary?.emotions));
  r = await call('POST', '/api/student/diaries', { emotions: ['custom:🦄:유니콘', 'nope'], intensity: 3 }, S2);
  ok(r.s === 400, '쓸 수 없는 감정만 있으면 거절', r.s);
  r = await call('GET', `/api/teacher/classrooms/${cid}/dashboard`, null, T);
  ok((r.j.emotionDistribution?.counts?.['custom:😤:억울해'] || 0) >= 1, '선생님 감정 분포에 직접 쓴 감정 집계');

  // --- v1.3: 나의 STATUS · 우리반 친구들 · 명예의 전당 ---
  home = (await call('GET', '/api/student/home', null, S1)).j;
  ok(home.status && typeof home.status.roleDoneThisMonth === 'number', '나의 STATUS 정보');
  ok(Array.isArray(home.peers) && home.peers.length === 8, '우리반 친구들 8명');
  const peersText = JSON.stringify(home.peers);
  ok(!peersText.includes('balance') && !peersText.includes('savings') && !peersText.includes('diar') && !peersText.includes('passwordHash') && !peersText.includes('"pin"'), '친구 정보에 위드·일기·비밀번호 없음');
  ok(home.hallOfFame && !home.hallOfFame.settings, '학생은 명예의 전당 설정(제외 명단)을 못 봄');
  r = await call('PATCH', `/api/teacher/classrooms/${cid}/hall-of-fame`, { weekLabel: '12월 셋째 주', picks: [{ icon: '🌟', label: '칭찬왕', studentIds: [st[2].id, 'stu_fake'], note: '친구를 도왔어요' }], autoBoards: { level: true, role: true, streak: false, saver: false }, excludedStudentIds: [st[0].id] }, T);
  ok(r.s === 200 && r.j.hallOfFame.picks[0].studentIds.length === 1, '명예의 전당 저장 (없는 학생은 빠짐)', r.s);
  ok(!r.j.hallOfFame.boards.find((b) => b.id === 'level').winners.some((w) => w.id === st[0].id), '제외한 학생은 자동 순위에 없음');
  r = await call('PATCH', `/api/teacher/classrooms/${cid}/hall-of-fame`, { picks: [] }, O);
  ok(r.s === 404, '다른 선생님은 명예의 전당 못 바꿈', r.s);
  r = await call('PATCH', `/api/teacher/classrooms/${cid}/hall-of-fame`, { archive: true }, T);
  ok(r.j.hallOfFame.history.length === 1 && r.j.hallOfFame.picks[0].studentIds.length === 0, '이번 주 보관하고 새로 시작');
  home = (await call('GET', '/api/student/home', null, S2)).j;
  ok(home.hallOfFame.history[0].weekLabel === '12월 셋째 주', '학생: 지난 명예의 전당');

  // --- v1.3: 엑셀 명단 올리기 ---
  r = await call('GET', `/api/teacher/classrooms/${cid}/roster-template`, null, T);
  ok(r.j.studentRows?.length === 9 && r.j.roleRows?.[0]?.[0] === '역할', '지금 명단 양식');
  const importBody = {
    students: [
      { line: 2, number: '1', name: st[0].name + '수정', pin: '', role: '' },
      { line: 3, number: '20', name: '새친구', pin: '567', role: '엑셀 반장' },
      { line: 4, number: '21', name: '', pin: '' },
      { line: 5, number: '22', name: '틀린비번', pin: '12a4' },
    ],
    roles: [
      { line: 2, title: '엑셀 반장', icon: '📣', description: '아침 인사를 이끌어요', salary: '90', baseXp: '12', capacity: '1', members: '20번, 2번' },
      { line: 3, title: '엑셀 반장', salary: '10' },
      { line: 4, title: '이상한 급여', salary: '많이' },
    ],
  };
  r = await call('POST', `/api/teacher/classrooms/${cid}/import`, { ...importBody, dryRun: true }, T);
  const pl = r.j.plan;
  ok(pl && pl.counts.studentsAdd === 1 && pl.counts.studentsUpdate === 1 && pl.counts.studentsError === 2, '명단 미리 보기: 학생 추가1·수정1·오류2', JSON.stringify(pl?.counts));
  ok(pl.counts.rolesAdd === 1 && pl.counts.rolesError === 2, '명단 미리 보기: 역할 추가1·오류2(중복·숫자 아님)', JSON.stringify(pl?.counts));
  r = await call('GET', `/api/teacher/classrooms/${cid}/dashboard`, null, T);
  ok(r.j.students.length === 8, '미리 보기는 아무것도 바꾸지 않음');
  r = await call('POST', `/api/teacher/classrooms/${cid}/import`, importBody, O);
  ok(r.s === 404, '다른 선생님은 명단 못 올림', r.s);
  r = await call('POST', `/api/teacher/classrooms/${cid}/import`, importBody, T);
  ok(r.s === 200 && r.j.result.studentsAdd === 1, '명단 반영', r.s);
  r = await call('GET', `/api/teacher/classrooms/${cid}/dashboard`, null, T);
  const newKid = r.j.students.find((s) => s.number === 20);
  const role = r.j.roles.find((x) => x.title === '엑셀 반장');
  ok(newKid && newKid.name === '새친구' && r.j.students.find((s) => s.number === 1).name === st[0].name + '수정', '학생 추가·이름 수정 반영');
  ok(role && role.salary === 90 && role.capacity === 2 && newKid.roleId === role.id && r.j.students.find((s) => s.number === 2).roleId === role.id, '역할 추가·담당 학생 배정(인원 자동 늘림)');
  ok(Boolean(await login({ classCode: 'with-3-2', studentId: newKid.id, pin: '0567' })), '엑셀 비밀번호(567 → 0567)로 새 학생 로그인');

  // --- v1.4: 역할 도감 · 업무 유형 ---
  r = await call('GET', `/api/teacher/classrooms/${cid}/dashboard`, null, T);
  const shopRole = r.j.roles.find((x) => x.title === '매점 상인');
  ok(shopRole && shopRole.kind === 'merchant' && shopRole.tasks.length >= 2, '기본 역할에 상인(업무 유형·할 일 자동)');
  ok(r.j.roles.find((x) => x.title === '환경 미화원')?.tasks.length >= 2, '예전 역할도 도감 이름으로 할 일 채움');
  ok(r.j.roles.find((x) => x.title === '엑셀 반장')?.tasks.length === 1, '도감에 없는 역할은 기본 할 일 1개');
  r = await call('POST', `/api/teacher/classrooms/${cid}/roles`, { title: '저축 도우미', kind: 'banker', tasks: '저축 현황 보기\n\n이자 알리기' }, T);
  ok(r.j.role?.kind === 'banker' && r.j.role.tasks.length === 2, '역할 추가: 업무 유형·할 일 목록 저장', JSON.stringify(r.j));
  r = await call('PATCH', `/api/teacher/roles/${r.j.role.id}`, { kind: 'treasurer', tasks: ['기금 확인'] }, T);
  ok(r.s === 200 && r.j.role.kind === 'treasurer' && r.j.role.tasks.length === 1, '역할 고치기: 업무 유형 바꾸기', r.s);

  // 업무 보고
  const NK = await login({ classCode: 'with-3-2', studentId: newKid.id, pin: '0567' });
  home = (await call('GET', '/api/student/home', null, NK)).j;
  ok(home.work?.kind === 'basic' && home.work.role.tasks.length === 1, '학생: 내 업무 화면(기본)');
  r = await call('POST', '/api/student/work/report', { doneTasks: ['없는 일'] }, NK);
  ok(r.s === 400, '목록에 없는 일만 보고하면 거절', r.s);
  r = await call('POST', '/api/student/work/report', { doneTasks: home.work.role.tasks, note: '다 했어요' }, NK);
  ok(r.s === 200 && r.j.report.doneTasks.length === 1, '업무 보고', r.s);
  r = await call('POST', '/api/student/work/report', { doneTasks: ['오늘 맡은 일을 끝까지 했어요'] }, S1);
  ok(r.s === 409, '선생님이 이미 완료 체크한 날은 보고 안 받음', r.s);
  r = await call('GET', `/api/teacher/classrooms/${cid}/dashboard`, null, T);
  ok(r.j.roleReports.some((x) => x.studentId === newKid.id), '선생님 화면에 업무 보고 표시');

  // 상인 계산대
  const merchantStu = st.find((s) => s.roleId === shopRole.id);
  const M = await login({ classCode: 'with-3-2', studentId: merchantStu.id, pin: '1234' });
  home = (await call('GET', '/api/student/home', null, M)).j;
  ok(home.work?.kind === 'merchant' && home.work.merchant?.canApprove === true, '상인: 가게 계산대 화면');
  r = await call('POST', `/api/teacher/classrooms/${cid}/manual-reward`, { studentIds: [st[0].id, st[1].id, merchantStu.id], moneyAmount: 300, xpAmount: 0, reason: '시장 놀이 용돈' }, T);
  ok(r.s === 200, '선생님 수시 위드 지급(역할과 무관)', r.s);
  let buyer = (await call('GET', '/api/student/home', null, S2)).j;
  const mSnack = buyer.shopItems.find((i) => i.category === 'snack' && i.stock > 0 && i.price <= buyer.student.balance);
  r = await call('POST', '/api/student/purchases', { itemId: mSnack.id }, S2);
  const mSnackOrder = r.j.purchase.id;
  home = (await call('GET', '/api/student/home', null, M)).j;
  const seen = home.work.merchant.pending.find((p) => p.id === mSnackOrder);
  ok(seen && seen.canAfford === true && seen.balance === undefined, '상인: 주문 보임(친구 잔액 숫자는 안 보임)');
  r = await call('POST', `/api/student/work/purchases/${mSnackOrder}`, { action: 'approve' }, S2);
  ok(r.s === 403, '상인이 아닌 학생은 계산대 못 씀', r.s);
  r = await call('POST', `/api/student/work/purchases/${mSnackOrder}`, { action: 'approve' }, M);
  ok(r.s === 200 && r.j.purchase.status === 'approved' && r.j.purchase.processedBy?.studentId === merchantStu.id, '상인: 주문 승인', r.s);
  buyer = (await call('GET', '/api/student/home', null, S2)).j;
  ok(buyer.transactions[0].amount === -mSnack.price && buyer.transactions[0].reason.includes('상인'), '상인 승인 → 위드 차감·기록에 상인 표시');
  r = await call('POST', `/api/student/work/purchases/${mSnackOrder}`, { action: 'approve' }, M);
  ok(r.s === 409, '상인: 이중 승인 방지', r.s);
  r = await call('POST', `/api/student/work/purchases/${mSnackOrder}`, { action: 'deliver' }, M);
  ok(r.s === 200 && r.j.purchase.status === 'used', '상인: 물건 건네줌', r.s);
  home = (await call('GET', '/api/student/home', null, M)).j;
  const ownItem = home.shopItems.find((i) => i.category === 'snack' && i.stock > 0 && i.price <= home.student.balance);
  r = await call('POST', '/api/student/purchases', { itemId: ownItem.id }, M);
  r = await call('POST', `/api/student/work/purchases/${r.j.purchase.id}`, { action: 'approve' }, M);
  ok(r.s === 403, '상인: 내 주문은 내가 승인 못 함', r.s);
  const mTitleItem = buyer.shopItems.find((i) => i.category === 'title' && !(buyer.student.ownedTitles || []).some((t) => t.id === `shop:${i.id}`));
  r = await call('POST', '/api/student/purchases', { itemId: mTitleItem.id }, S2);
  r = await call('POST', `/api/student/work/purchases/${r.j.purchase.id}`, { action: 'approve' }, M);
  ok(r.s === 403, '상인: 칭호 주문은 선생님만', r.s);
  await call('PATCH', `/api/teacher/classrooms/${cid}/settings`, { merchantCanApprove: false }, T);
  r = await call('POST', '/api/student/purchases', { itemId: mSnack.id }, S1);
  r = await call('POST', `/api/student/work/purchases/${r.j.purchase.id}`, { action: 'approve' }, M);
  ok(r.s === 403, '선생님이 상인 승인을 끄면 승인 못 함', r.s);
  await call('PATCH', `/api/teacher/classrooms/${cid}/settings`, { merchantCanApprove: true }, T);

  // 학생 칭호 제안
  r = await call('POST', '/api/student/title-proposals', { label: '가', icon: '🧠' }, S2);
  ok(r.s === 400, '칭호 제안: 너무 짧은 이름 거절', r.s);
  r = await call('POST', '/api/student/title-proposals', { label: '수학 천재', icon: '🧠', reason: '수학이 좋아요' }, S2);
  ok(r.s === 200 || r.s === 201, '칭호 제안', r.s);
  const tpId = r.j.proposal.id;
  r = await call('POST', '/api/student/title-proposals', { label: '수학천재', icon: '🌟' }, S1);
  ok(r.s === 409, '칭호 제안: 같은 이름 중복 거절', r.s);
  r = await call('POST', '/api/student/title-proposals', { label: '새싹 주민' }, S1);
  ok(r.s === 409, '칭호 제안: 레벨 칭호와 같은 이름 거절', r.s);
  r = await call('GET', `/api/teacher/classrooms/${cid}/dashboard`, null, T);
  ok(r.j.summary.pendingTitleProposals === 1 && r.j.titleProposals[0].student.name, '선생님: 칭호 제안 목록');
  r = await call('POST', `/api/teacher/title-proposals/${tpId}/process`, { action: 'approve', price: 70 }, O);
  ok(r.s === 404, '다른 선생님은 칭호 제안 처리 못 함', r.s);
  r = await call('POST', `/api/teacher/title-proposals/${tpId}/process`, { action: 'approve', price: 70, giftToProposer: true }, T);
  ok(r.s === 200 && r.j.item?.category === 'title' && r.j.item.price === 70, '칭호 제안 승인 → 칭호샵 상품', r.s);
  const newTitleId = `shop:${r.j.item.id}`;
  r = await call('POST', `/api/teacher/title-proposals/${tpId}/process`, { action: 'approve' }, T);
  ok(r.s === 409, '칭호 제안 이중 처리 방지', r.s);
  buyer = (await call('GET', '/api/student/home', null, S2)).j;
  ok(buyer.student.ownedTitles.some((t) => t.id === newTitleId) && buyer.titleProposals[0].status === 'approved', '제안한 학생에게 칭호 선물');
  ok(buyer.shopItems.some((i) => i.name === '수학 천재' && i.category === 'title'), '친구들도 칭호샵에서 볼 수 있음');
  r = await call('POST', '/api/student/title-proposals', { label: '청소 요정', icon: '🌸' }, S1);
  const tp2 = r.j.proposal.id;
  r = await call('POST', `/api/student/title-proposals/${tp2}/cancel`, {}, S2);
  ok(r.s === 404, '다른 친구 제안은 취소 못 함', r.s);
  r = await call('POST', `/api/teacher/title-proposals/${tp2}/process`, { action: 'reject', teacherNote: '조금 더 생각해 봐요' }, T);
  ok(r.s === 200 && r.j.proposal.status === 'rejected', '칭호 제안 반려', r.s);
  r = await call('POST', '/api/student/title-proposals', { label: '달리기 왕', icon: '⚽' }, S1);
  r = await call('POST', `/api/student/title-proposals/${r.j.proposal.id}/cancel`, {}, S1);
  ok(r.s === 200 && r.j.proposal.status === 'cancelled', '내 칭호 제안 취소', r.s);
  await call('PATCH', `/api/teacher/classrooms/${cid}/settings`, { allowTitleProposals: false }, T);
  r = await call('POST', '/api/student/title-proposals', { label: '꺼진 제안' }, S1);
  ok(r.s === 403, '선생님이 칭호 제안을 끄면 거절', r.s);

  // --- v1.5: 꾸미기 가게 아이템 확장 (머리·얼굴·배경) ---
  home = (await call('GET', '/api/student/home', null, S1)).j;
  const avItems = home.shopItems.filter((i) => i.category === 'avatar');
  ok(avItems.length >= 70, `예전 학급 꾸미기 가게에도 새 아이템 채워짐 (${avItems.length}개)`);
  ok(['hat', 'face', 'bg'].every((sl) => avItems.some((i) => i.avatarSlot === sl)) && !avItems.some((i) => i.avatarSlot === 'pet'), '머리·얼굴·배경 아이템은 있고 펫은 없음');
  await call('POST', `/api/teacher/classrooms/${cid}/manual-reward`, { studentIds: [st[0].id], moneyAmount: 500, reason: '꾸미기 시험' }, T);
  const sun = avItems.find((i) => i.avatarItemId === 'sunglasses');
  r = await call('POST', '/api/student/purchases', { itemId: sun.id }, S1);
  ok(r.s === 200 || r.s === 201, '선글라스 구매 신청', r.s);
  await call('POST', `/api/teacher/purchases/${r.j.purchase.id}/process`, { action: 'approve' }, T);
  home = (await call('GET', '/api/student/home', null, S1)).j;
  ok(home.student.ownedAvatarItems.includes('sunglasses') && home.student.avatar.face === 'sunglasses', '승인하면 얼굴 장식 바로 착용');
  r = await call('POST', '/api/student/avatar', { hat: 'sunglasses' }, S1);
  ok(r.j.student.avatar.hat !== 'sunglasses', '얼굴 장식을 머리 칸에는 못 씀');
  r = await call('POST', '/api/student/avatar', { pet: 'dragon' }, S1);
  ok(!r.j.student.avatar.pet, '없앤 펫은 못 씀');
  r = await call('POST', '/api/student/avatar', { face: null }, S1);
  ok(r.j.student.avatar.face === null, '얼굴 장식 벗기');
  // --- v2.0: 그림 캐릭터 (머리·표정·옷·모자·신발을 위드로 구매) ---
  ok(['hair', 'eyes', 'top', 'bottom', 'shoes', 'hat'].every((sl) => avItems.some((i) => i.avatarSlot === sl)), '머리·표정·윗옷·아래옷·신발·모자가 가게에 있음');
  r = await call('POST', '/api/student/avatar', { skin: 'honey', hair: 'hair_secret', bottom: 'bottom_sk_navy', shoes: 'top_mint', eyes: '<b>' }, S1);
  const before = r.j.student.avatar;
  ok(before.skin === 'honey' && before.hair !== 'hair_secret' && before.bottom !== 'bottom_sk_navy' && before.shoes !== 'top_mint' && before.eyes !== '<b>', '피부는 무료, 안 산 머리·옷과 엉뚱한 값은 저장 안 됨');
  for (const id of ['hair_secret', 'bottom_sk_navy', 'hat_beret']) {
    r = await call('POST', '/api/student/purchases', { itemId: avItems.find((i) => i.avatarItemId === id).id }, S1);
    await call('POST', `/api/teacher/purchases/${r.j.purchase.id}/process`, { action: 'approve' }, T);
  }
  home = (await call('GET', '/api/student/home', null, S1)).j;
  const worn = home.student.avatar;
  ok(worn.hair === 'hair_secret' && worn.bottom === 'bottom_sk_navy' && worn.hat === 'hat_beret' && worn.top === before.top && worn.skin === 'honey', '사면 바로 착용되고 다른 칸은 그대로');
  r = await call('POST', '/api/student/avatar', { hair: null, top: null, bottom: null, shoes: null, bg: null }, S1);
  const base = r.j.student.avatar;
  ok(base.hair === 'hair_basic' && base.top === 'top_tee' && base.bottom === 'bottom_shorts' && base.shoes === null && base.bg === 'cream', '벗으면 기본 모습으로');

  const gold = avItems.find((i) => i.avatarItemId === 'gold');
  await call('DELETE', `/api/teacher/shop-items/${gold.id}`, null, T);
  r = await call('POST', `/api/teacher/classrooms/${cid}/shop-items`, { category: 'avatar', avatarItemId: 'sunglasses' }, T);
  ok(r.s === 409, '이미 진열된 꾸미기 아이템은 중복 진열 불가', r.s);
  r = await call('POST', `/api/teacher/classrooms/${cid}/shop-items`, { category: 'avatar', avatarItemId: 'laser_sword' }, T);
  ok(r.s === 400, '목록에 없는 꾸미기 아이템은 진열 불가', r.s);
  r = await call('POST', `/api/teacher/classrooms/${cid}/shop-items`, { category: 'avatar', avatarItemId: 'gold', price: 500 }, T);
  ok((r.s === 200 || r.s === 201) && r.j.item.price === 500 && r.j.item.avatarSlot === 'bg', '지운 꾸미기 아이템을 새 가격으로 다시 진열', r.s);

  // --- v1.5: 과제 · 위드 지급 담당(1인1역) · 감사 로그 ---
  r = await call('POST', `/api/teacher/classrooms/${cid}/assignments`, { title: '수학 익힘책 12쪽', description: '풀고 사진 대신 한 줄 소감', dueDate: '2099-01-01', rewardWid: 20, rewardXp: 5 }, T);
  ok(r.s === 201 || r.s === 200, '선생님 과제 만들기', r.s);
  const asg1 = r.j.assignment.id;
  r = await call('POST', `/api/teacher/classrooms/${cid}/assignments`, { title: '남의 반 과제' }, O);
  ok(r.s === 404, '다른 선생님은 우리 반 과제 못 만듦', r.s);
  r = await call('POST', `/api/teacher/classrooms/${cid}/assignments`, { title: '' }, T);
  ok(r.s === 400, '과제 이름 없으면 거절', r.s);
  home = (await call('GET', '/api/student/home', null, S1)).j;
  ok(home.assignments.some((x) => x.id === asg1 && x.my === null), '학생 화면에 과제 보임');
  r = await call('POST', `/api/student/assignments/${asg1}/submit`, { note: '다 풀었어요' }, S1);
  ok(r.s === 200 && r.j.submission.status === 'submitted', '학생 과제 제출', r.s);
  const sub1 = r.j.submission.id;
  // 위드 지급 담당 역할 만들기 → st[2]에게 맡기기
  r = await call('POST', `/api/teacher/classrooms/${cid}/roles`, { title: '과제 확인 관리자', kind: 'paymaster', salary: 30 }, T);
  const payRole = r.j.role.id;
  await call('PATCH', `/api/teacher/students/${st[2].id}`, { roleId: payRole }, T);
  const P = await login({ classCode: 'with-3-2', studentId: st[2].id, pin: '1234' });
  home = (await call('GET', '/api/student/home', null, P)).j;
  ok(home.work?.kind === 'paymaster' && home.work.paymaster?.queue.some((q) => q.id === sub1), '지급 담당: 확인할 과제 목록');
  // 지급 담당이 아닌 학생은 위드를 줄 수 없음
  r = await call('POST', '/api/student/work/grant', { studentIds: [st[3].id], amount: 5, reason: '도와줌' }, S2);
  ok(r.s === 403, '담당이 아닌 학생은 위드 지급 불가', r.s);
  r = await call('POST', '/api/student/work/assignments/review', { submissionId: sub1, action: 'approve' }, S2);
  ok(r.s === 403, '담당이 아닌 학생은 과제 확인 불가', r.s);
  const b0 = (await call('GET', '/api/student/home', null, S1)).j.student.balance;
  r = await call('POST', '/api/student/work/assignments/review', { submissionId: sub1, action: 'approve' }, P);
  ok(r.s === 200 && r.j.submission.status === 'approved', '지급 담당: 과제 완료 확인', r.s);
  ok((await call('GET', '/api/student/home', null, S1)).j.student.balance === b0 + 20, '과제 보상 위드 지급 (+20)');
  r = await call('POST', '/api/student/work/assignments/review', { submissionId: sub1, action: 'approve' }, P);
  ok(r.s === 409, '같은 과제 두 번 보상 방지', r.s);
  r = await call('POST', `/api/student/assignments/${asg1}/submit`, {}, P);
  const ownSub = r.j.submission.id;
  r = await call('POST', '/api/student/work/assignments/review', { submissionId: ownSub, action: 'approve' }, P);
  ok(r.s === 403, '지급 담당도 자기 과제는 확인 못 함', r.s);
  r = await call('POST', `/api/teacher/assignments/${asg1}/review`, { submissionId: ownSub, action: 'return', comment: '조금 더 써 봐요' }, T);
  ok(r.s === 200 && r.j.submissions[0].status === 'returned', '선생님 과제 돌려보내기', r.s);
  // 선생님: 제출 없이 여러 명 한꺼번에 완료 체크
  r = await call('POST', `/api/teacher/assignments/${asg1}/review`, { studentIds: [st[0].id, st[3].id, st[4].id], action: 'approve' }, T);
  ok(r.s === 200 && r.j.done === 2 && r.j.skipped === 1, '선생님 여러 명 완료 체크 (이미 완료는 건너뜀)', JSON.stringify(r.j).slice(0, 80));
  r = await call('POST', `/api/teacher/assignments/${asg1}/review`, { studentIds: [st[3].id], action: 'approve' }, O);
  ok(r.s === 404, '다른 선생님은 과제 확인 불가', r.s);
  // 지급 담당: 위드 주기 (한도)
  await call('PATCH', `/api/teacher/classrooms/${cid}/settings`, { paymasterMaxPerGrant: 10, paymasterDailyLimit: 25 }, T);
  r = await call('POST', '/api/student/work/grant', { studentIds: [st[3].id], amount: 11, reason: '청소 도움' }, P);
  ok(r.s === 400, '1회 한도 넘으면 거절', r.s);
  r = await call('POST', '/api/student/work/grant', { studentIds: [st[3].id], amount: 5, reason: '' }, P);
  ok(r.s === 400, '이유 없으면 거절', r.s);
  r = await call('POST', '/api/student/work/grant', { studentIds: [st[2].id], amount: 5, reason: '나' }, P);
  ok(r.s === 403, '지급 담당은 자기에게 못 줌', r.s);
  const b3 = (await call('GET', `/api/teacher/classrooms/${cid}/dashboard`, null, T)).j.students.find((x) => x.id === st[3].id).balance;
  r = await call('POST', '/api/student/work/grant', { studentIds: [st[3].id, st[4].id], amount: 10, reason: '청소 도움' }, P);
  ok(r.s === 200 && r.j.total === 20, '지급 담당: 친구 2명에게 위드 지급', r.s);
  ok((await call('GET', `/api/teacher/classrooms/${cid}/dashboard`, null, T)).j.students.find((x) => x.id === st[3].id).balance === b3 + 10, '받은 친구 +10');
  r = await call('POST', '/api/student/work/grant', { studentIds: [st[3].id], amount: 10, reason: '또 도움' }, P);
  ok(r.s === 400, '하루 한도 넘으면 거절', r.s);
  // 감사 로그
  r = await call('GET', `/api/teacher/classrooms/${cid}/audit?who=role`, null, T);
  ok(r.s === 200 && r.j.rows.length > 0 && r.j.rows.every((x) => x.byRoleStudent), '감사 로그: 1인1역 학생 기록만 보기', r.s);
  ok(r.j.rows.some((x) => x.kind === 'money' && x.actor.id === st[2].id && x.amount === 10), '감사 로그: 지급 담당이 준 위드 기록');
  ok(r.j.rows.some((x) => x.kind === 'action' && x.summary.includes('위드 지급')), '감사 로그: 지급 담당 행동 기록');
  ok(r.j.rows.some((x) => x.kind === 'money' && x.actor.id === merchantStu.id && x.amount < 0), '감사 로그: 상인이 판매(차감)한 기록');
  ok(r.j.roleSummaryToday.given >= 40, '감사 로그: 오늘 학생 담당자가 준 위드 합계', r.j.roleSummaryToday.given);
  r = await call('GET', `/api/teacher/classrooms/${cid}/audit?kind=action`, null, T);
  const acts = r.j.rows.map((x) => x.summary).join(' | ');
  ok(acts.includes('과제 만들기') && acts.includes('역할 배정') && acts.includes('지급 담당 1회 한도'), '감사 로그: 선생님 변경 기록(과제·역할·설정)', acts.slice(0, 120));
  ok(!r.j.rows.some((x) => /\d{4}/.test(x.summary) && x.summary.includes('비밀번호')), '감사 로그에 비밀번호 숫자 없음');
  r = await call('GET', `/api/teacher/classrooms/${cid}/audit`, null, O);
  ok(r.s === 404, '다른 선생님은 감사 로그 못 봄', r.s);
  r = await call('GET', `/api/teacher/classrooms/${cid}/audit`, null, S1);
  ok(r.s === 401 || r.s === 403, '학생은 감사 로그 못 봄', r.s);
  // 과제 마감·삭제
  r = await call('PATCH', `/api/teacher/assignments/${asg1}`, { status: 'closed' }, T);
  r = await call('POST', `/api/student/assignments/${asg1}/submit`, {}, S2);
  ok(r.s === 400, '마감된 과제는 제출 불가', r.s);
  r = await call('DELETE', `/api/teacher/assignments/${asg1}`, null, T);
  ok(r.s === 200 && !(await call('GET', `/api/teacher/classrooms/${cid}/dashboard`, null, T)).j.assignments.some((x) => x.id === asg1), '과제 삭제');

  // --- v1.6: 빠른 상벌금 프리셋 (SEL 역량) ---
  let dq = (await call('GET', `/api/teacher/classrooms/${cid}/dashboard`, null, T)).j;
  const defaultPresetCount = dq.quickPresets.length;
  ok(
    defaultPresetCount >= 25 &&
      ['aware', 'self', 'empathy', 'collab', 'responsibility', 'challenge'].every((t) => dq.quickPresets.some((p) => p.selTag === t && p.amount > 0)) &&
      dq.quickPresets.some((p) => p.amount < 0 && p.xp === 0),
    '기본 프리셋: SEL 6역량별 칭찬 + 약속(차감, XP 0)',
    defaultPresetCount
  );
  r = await call('PUT', `/api/teacher/classrooms/${cid}/quick-presets`, { presets: [{ label: '', amount: 5 }] }, T);
  ok(r.s === 400, '프리셋 이름 없으면 거절', r.s);
  r = await call('PUT', `/api/teacher/classrooms/${cid}/quick-presets`, { presets: Array.from({ length: 61 }, (_, i) => ({ label: `p${i}`, amount: 1 })) }, T);
  ok(r.s === 400, '프리셋 60개 넘으면 거절', r.s);
  r = await call('PUT', `/api/teacher/classrooms/${cid}/quick-presets`, { presets: [{ label: 'x', amount: 5 }] }, O);
  ok(r.s === 404, '다른 선생님은 우리 반 프리셋 못 바꿈', r.s);
  r = await call(
    'PUT',
    `/api/teacher/classrooms/${cid}/quick-presets`,
    {
      presets: [
        { label: '질문을 많이 했어요', selTag: 'aware', amount: 7, xp: 4 },
        { label: '떠들었어요', selTag: 'self', amount: -3, xp: 9 },
        { label: 'XP만 주기', selTag: 'bogus', amount: 0, xp: 5 },
      ],
    },
    T
  );
  ok(r.s === 200 && r.j.presets.length === 3 && r.j.presets[1].xp === 0 && r.j.presets[2].selTag === null, '프리셋 저장 (차감은 XP 0, 모르는 역량은 기타)', r.s);
  dq = (await call('GET', `/api/teacher/classrooms/${cid}/dashboard`, null, T)).j;
  ok(dq.quickPresets.length === 3 && dq.quickPresets[0].label === '질문을 많이 했어요', '저장한 프리셋이 대시보드에 보임');
  r = await call('PUT', `/api/teacher/classrooms/${cid}/quick-presets`, { reset: true }, T);
  ok(r.s === 200 && r.j.presets.length === defaultPresetCount, '기본 프리셋으로 되돌리기');
  const qStu = dq.students.find((s) => s.id === st[3].id);
  const qXpBefore = qStu.xp;
  r = await call('POST', `/api/teacher/classrooms/${cid}/manual-reward`, { studentIds: [st[3].id], moneyAmount: -3, xpAmount: 0, selTag: 'self', reason: '약속 시간에 늦었어요' }, T);
  dq = (await call('GET', `/api/teacher/classrooms/${cid}/dashboard`, null, T)).j;
  const qStu2 = dq.students.find((s) => s.id === st[3].id);
  ok(r.s === 200 && qStu2.balance === qStu.balance - 3 && qStu2.xp === qXpBefore, '차감: 위드만 빠지고 XP는 그대로', `${qStu.balance}->${qStu2.balance}`);
  r = await call('POST', `/api/teacher/classrooms/${cid}/manual-reward`, { studentIds: [st[3].id, st[4].id], moneyAmount: 10, xpAmount: 5, selTag: 'empathy', reason: '친구의 마음을 먼저 물어봤어요' }, T);
  ok(r.s === 200 && r.j.count === 2, '프리셋으로 여러 명 한꺼번에 보상');
  r = await call('GET', `/api/teacher/classrooms/${cid}/audit?kind=action`, null, T);
  ok(r.j.rows.some((x) => x.summary.includes('프리셋')), '감사 로그: 프리셋 수정 기록');

  // --- v1.6: 주급 정산 기준 ---
  r = await call('PATCH', `/api/teacher/classrooms/${cid}/settings`, { payDay: 3, payRule: 'tier', fullPayRate: 80, halfPayRate: 50, enableTax: false, payCycle: 'monthly' }, T);
  dq = (await call('GET', `/api/teacher/classrooms/${cid}/dashboard`, null, T)).j;
  ok(
    dq.payroll.payDayLabel === '수요일' && dq.payroll.payCycle === 'weekly' && dq.classroom.payCycle === 'weekly' && dq.settlementPreview.payday.label === '수요일',
    '급여일 요일 설정 · 늘 주급',
    JSON.stringify(dq.payroll)
  );
  await call('POST', `/api/teacher/classrooms/${cid}/settle-salaries`, { periodKey: 'T-W1' }, T); // 앞선 체크 정리
  r = await call('POST', `/api/teacher/classrooms/${cid}/roles`, { title: '주급 점검 역할', icon: '🧪', salary: 100, capacity: 5 }, T);
  const payRoleId = r.j.role.id;
  for (const s of st.slice(3, 8)) await call('PATCH', `/api/teacher/students/${s.id}`, { roleId: payRoleId }, T);
  const plan = { [st[3].id]: 'ddddm', [st[4].id]: 'dddmm', [st[5].id]: 'dmmmm', [st[6].id]: 'aaaaa' };
  const statusOf = { d: 'done', m: 'missed', a: 'absent' };
  const days = ['2026-01-05', '2026-01-06', '2026-01-07', '2026-01-08', '2026-01-09'];
  for (let i = 0; i < days.length; i++) {
    const checks = Object.entries(plan).map(([studentId, p]) => ({ studentId, status: statusOf[p[i]] }));
    await call('POST', `/api/teacher/classrooms/${cid}/role-checks`, { date: days[i], checks }, T);
  }
  let pv = (await call('GET', `/api/teacher/classrooms/${cid}/dashboard`, null, T)).j.settlementPreview;
  const it = (sid) => pv.items.find((x) => x.studentId === sid);
  ok(it(st[3].id).status === 'full' && it(st[3].id).ratePercent === 80 && it(st[3].id).net === 100, '수행률 80% → 전액', JSON.stringify(it(st[3].id)));
  ok(it(st[4].id).status === 'half' && it(st[4].id).net === 50, '수행률 60% → 절반', JSON.stringify(it(st[4].id)));
  ok(it(st[5].id).status === 'none' && it(st[5].id).net === 0, '수행률 20% → 이번 주 미지급');
  ok(it(st[6].id).status === 'allabsent' && it(st[6].id).net === 0 && it(st[6].id).absentCount === 5, '한 주 내내 결석 → 미지급(미수행 아님)');
  ok(it(st[7].id).status === 'nocheck' && it(st[7].id).net === 0 && pv.needCheckCount >= 1, '체크 기록 없음 → 지급 안 하고 알림');
  const balPay = (await call('GET', `/api/teacher/classrooms/${cid}/dashboard`, null, T)).j.students.find((s) => s.id === st[3].id).balance;
  r = await call('POST', `/api/teacher/classrooms/${cid}/settle-salaries`, { periodKey: 'T-W2' }, T);
  dq = (await call('GET', `/api/teacher/classrooms/${cid}/dashboard`, null, T)).j;
  ok(
    r.s === 200 && dq.students.find((s) => s.id === st[3].id).balance === balPay + 100 && dq.transactions.some((t) => t.studentId === st[3].id && t.type === 'salary' && t.reason.includes('수행률 80%')),
    '주급 입금 + 통장에 수행률 기록',
    r.s
  );
  await call('PATCH', `/api/teacher/classrooms/${cid}/settings`, { payRule: 'ratio' }, T);
  const days2 = ['2026-01-12', '2026-01-13', '2026-01-14', '2026-01-15', '2026-01-16'];
  for (let i = 0; i < days2.length; i++) {
    await call('POST', `/api/teacher/classrooms/${cid}/role-checks`, { date: days2[i], checks: [{ studentId: st[4].id, status: statusOf['dddmm'[i]] }] }, T);
  }
  pv = (await call('GET', `/api/teacher/classrooms/${cid}/dashboard`, null, T)).j.settlementPreview;
  ok(it(st[4].id).payPercent === 60 && it(st[4].id).net === 60 && pv.rules.includes('수행률만큼'), '비례 지급: 수행률 60% → 60%');
  r = await call('PATCH', `/api/teacher/classrooms/${cid}/settings`, { payRule: 'tier', fullPayRate: 60, halfPayRate: 90 }, T);
  dq = (await call('GET', `/api/teacher/classrooms/${cid}/dashboard`, null, T)).j;
  ok(dq.payroll.fullPayRate === 60 && dq.payroll.halfPayRate === 59, '절반 기준은 전액 기준보다 낮게 맞춰짐', JSON.stringify(dq.payroll));
  await call('PATCH', `/api/teacher/classrooms/${cid}/settings`, { fullPayRate: 80, halfPayRate: 50 }, T);
  r = await call('GET', `/api/teacher/classrooms/${cid}/audit?kind=action`, null, T);
  ok(r.j.rows.some((x) => x.summary.includes('급여 지급 방식')), '감사 로그: 주급 기준 변경 기록');

  // --- v1.5: 선생님이 학생 비밀번호 초기화 (1명 / 반 전체) ---
  r = await call('POST', `/api/teacher/students/${st[0].id}/reset-pin`, { pin: '4321' }, O);
  ok(r.s === 404, '다른 선생님은 우리 반 비밀번호 초기화 불가', r.s);
  // --- v1.7: 수행 체크 기록 · 일일수학 · 주기적 과제 ---
  const dashNow = async () => (await call('GET', `/api/teacher/classrooms/${cid}/dashboard`, null, T)).j;
  const homeOf = async (tok) => (await call('GET', '/api/student/home', null, tok)).j;
  let d7 = await dashNow();
  const y = new Date(`${d7.today}T12:00:00`);
  y.setDate(y.getDate() - 1);
  const yDate = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`;
  await call('POST', `/api/teacher/classrooms/${cid}/role-checks`, { date: yDate, checks: [{ studentId: st[0].id, status: 'absent' }] }, T);
  d7 = await dashNow();
  ok(d7.recentRoleChecks[yDate]?.[st[0].id] === 'absent', '수행 체크: 지난 날짜 기록을 다시 불러옴');

  const DM = `/api/teacher/classrooms/${cid}/daily-math`;
  ok(d7.dailyMath.settings.enabled === false && (await homeOf(S1)).dailyMath === null, '일일수학: 켜기 전에는 학생에게 안 보임');
  ok((await call('PATCH', DM, { enabled: true }, O)).s === 404, '일일수학: 다른 선생님은 설정 불가');
  ok([401, 403].includes((await call('POST', `${DM}/generate`, {}, S1)).s), '일일수학: 학생은 출제 불가');
  r = await call('PATCH', DM, { enabled: true, auto: false, grade: 4, unit: '4-big', count: 99, time: '00:00', rewardWid: 30, rewardXp: 5, weekdaysOnly: false }, T);
  ok(r.s === 200 && r.j.dailyMath.settings.count === 20 && r.j.dailyMath.set === null, '일일수학: 최대 20문제 · 자동을 끄면 저절로 안 나옴', JSON.stringify(r.j).slice(0, 80));
  r = await call('PATCH', DM, { unit: '6-ratio' }, T);
  ok(r.j.dailyMath.settings.unit === 'all', '일일수학: 다른 학년 단원은 받지 않음');
  await call('PATCH', DM, { auto: true, unit: '4-big', count: 3 }, T);
  d7 = await dashNow();
  ok(d7.dailyMath.set?.date === d7.today && d7.dailyMath.set.questions.length === 3, '일일수학: 정한 시각이 지나면 자동 출제');
  const firstSet = d7.dailyMath.set.id;
  ok((await dashNow()).dailyMath.set.id === firstSet, '일일수학: 같은 날 다시 만들지 않음');
  let hm = (await homeOf(S1)).dailyMath;
  ok(hm.questions.length === 3 && hm.questions.every((q) => !('a' in q) && !q.hint), '일일수학: 학생 화면에 정답·힌트를 보내지 않음');
  const qs7 = d7.dailyMath.set.questions;
  const m0 = (await homeOf(S1)).student.balance;
  ok((await call('POST', '/api/student/daily-math/submit', { answers: {} }, S1)).s === 400, '일일수학: 빈 답은 채점 안 함');
  r = await call('POST', '/api/student/daily-math/submit', { answers: { [qs7[0].id]: qs7[0].a, [qs7[1].id]: '틀린답' } }, S1);
  ok(r.s === 200 && r.j.checked === 2 && r.j.right === 1 && !r.j.finished, '일일수학: 일부만 채점', r.s);
  ok(r.j.dailyMath.questions[1].hint && !r.j.dailyMath.questions[2].hint, '일일수학: 틀린 문제만 힌트');
  r = await call('POST', '/api/student/daily-math/submit', { answers: { [qs7[1].id]: qs7[1].a, [qs7[2].id]: qs7[2].a } }, S1);
  ok(r.j.finished && r.j.rewarded && (await homeOf(S1)).student.balance === m0 + 30, '일일수학: 모두 맞히면 보상 +30');
  r = await call('POST', '/api/student/daily-math/submit', { answers: { [qs7[0].id]: qs7[0].a } }, S1);
  ok(r.s === 400 && (await homeOf(S1)).student.balance === m0 + 30, '일일수학: 다시 내도 보상 없음');
  const row7 = (await dashNow()).dailyMath.rows.find((x) => x.studentId === st[0].id);
  ok(row7.solved === 3 && row7.firstTry === 2 && row7.completedAt && row7.rewardWid === 30, '일일수학: 선생님 풀이 현황', JSON.stringify(row7));
  await call('POST', `${DM}/generate`, {}, T);
  d7 = await dashNow();
  ok(d7.dailyMath.set.id !== firstSet, '일일수학: 새 문제 뽑기');
  r = await call('POST', '/api/student/daily-math/submit', { setId: firstSet, answers: { x: '1' } }, S1);
  ok(r.s === 409, '일일수학: 바뀐 문제에 옛 답을 내면 알려 줌', r.s);
  r = await call('POST', '/api/student/daily-math/submit', { answers: Object.fromEntries(d7.dailyMath.set.questions.map((q) => [q.id, q.a])) }, S1);
  ok(r.j.finished && !r.j.rewarded && (await homeOf(S1)).student.balance === m0 + 30, '일일수학: 다시 뽑아도 보상은 하루 한 번');
  ok((await call('POST', `${DM}/questions`, { q: '문제만', a: '' }, T)).s === 400, '일일수학: 정답 없는 문제 거절');
  r = await call('POST', `${DM}/questions`, { q: '24명을 4명씩 모둠으로 나누면 몇 모둠인가요?', a: '6모둠', h: '24 ÷ 4' }, T);
  const own7 = r.j.dailyMath.set.questions.at(-1);
  ok(r.j.dailyMath.set.questions.length === 4 && own7.by === 'teacher', '일일수학: 직접 출제');
  const m2 = (await homeOf(S2)).student.balance;
  const three = d7.dailyMath.set.questions;
  r = await call('POST', '/api/student/daily-math/submit', { answers: Object.fromEntries(three.map((q) => [q.id, q.a])) }, S2);
  ok(!r.j.finished, '일일수학: 한 문제가 남으면 미완료');
  r = await call('DELETE', `${DM}/questions/${own7.id}`, null, T);
  ok(r.s === 200 && (await homeOf(S2)).student.balance === m2 + 30, '일일수학: 남은 문제를 지우면 완료 처리');
  ok((await call('DELETE', `${DM}/questions/none`, null, T)).s === 404, '일일수학: 없는 문제 삭제 404');

  const REC = `/api/teacher/classrooms/${cid}/recurring-tasks`;
  const dow = new Date(`${d7.today}T12:00:00`).getDay();
  ok((await call('POST', REC, { title: '요일 없음', days: [] }, T)).s === 400, '주기적 과제: 요일이 없으면 거절');
  ok((await call('POST', REC, { title: '남의 반', days: [1] }, O)).s === 404, '주기적 과제: 다른 선생님 불가');
  r = await call('POST', REC, { title: '내일 과제', days: [(dow + 1) % 7] }, T);
  const recB = r.j.task.id;
  r = await call('POST', REC, { title: '아침 독서', days: [dow], rewardWid: 7, rewardXp: 1 }, T);
  const recA = r.j.task.id;
  let inst = (await dashNow()).assignments.filter((x) => x.templateId);
  ok(inst.length === 1 && inst[0].templateId === recA && inst[0].dueDate === d7.today, '주기적 과제: 오늘 요일 것만 한 번 나옴', inst.length);
  ok((await homeOf(S1)).assignments.some((x) => x.id === inst[0].id && x.recurring), '주기적 과제: 학생 화면에 보임');
  const r0 = (await homeOf(S1)).student.balance;
  r = await call('POST', `/api/student/assignments/${inst[0].id}/submit`, {}, S1);
  await call('POST', `/api/teacher/assignments/${inst[0].id}/review`, { submissionId: r.j.submission.id, action: 'approve' }, T);
  ok((await homeOf(S1)).student.balance === r0 + 7, '주기적 과제: 제출 → 확인 → 보상');
  await call('PATCH', `/api/teacher/recurring-tasks/${recA}`, { title: '저녁 독서' }, T);
  ok((await dashNow()).assignments.find((x) => x.id === inst[0].id).title === '저녁 독서', '주기적 과제: 고치면 오늘 과제에도 반영');
  await call('PATCH', `/api/teacher/recurring-tasks/${recA}`, { active: false }, T);
  await call('PATCH', `/api/teacher/recurring-tasks/${recA}`, { active: true }, T);
  inst = (await dashNow()).assignments.filter((x) => x.templateId === recA);
  ok(inst.length === 1 && inst[0].status === 'closed', '주기적 과제: 쉬었다 다시 시작해도 같은 날 또 나오지 않음');
  await call('DELETE', `/api/teacher/recurring-tasks/${recB}`, null, T);
  ok(!(await dashNow()).recurringTasks.some((x) => x.id === recB), '주기적 과제: 삭제');
  const log7 = JSON.stringify((await call('GET', `/api/teacher/classrooms/${cid}/audit?kind=action`, null, T)).j.rows);
  ok(log7.includes('일일수학 설정') && log7.includes('주기적 과제 만들기'), '감사 로그: 일일수학·주기적 과제 기록');

  // --- v1.9: 마을 짓기 ---
  const VT = (a, body = {}, who = T) => call('POST', `/api/teacher/classrooms/${cid}/village/${a}`, body, who);
  const VS = (a, body, who) => call('POST', `/api/student/village/${a}`, body, who);
  const S3 = await login({ classCode: 'with-3-2', studentId: st[2].id, pin: '1234' });
  const S4 = await login({ classCode: 'with-3-2', studentId: st[3].id, pin: '1234' });
  const checkRole = (s, status, date) => call('POST', `/api/teacher/classrooms/${cid}/role-checks`, { date, checks: [{ studentId: s.id, status }] }, T);
  const write = (content, who) => call('POST', '/api/student/diaries', { emotions: ['happy'], intensity: 2, content }, who);
  let v1 = (await homeOf(S1)).village;
  ok(v1.bag.brick === 1 && v1.today.brick === 1, '마을: 역할을 여러 번 체크해도 벽돌은 하루 1개', JSON.stringify(v1.bag));
  ok(v1.bag.glass === 1, '마을: 이유를 쓴 일기 → 유리');
  ok(v1.today.wild === 2, '마을: 만능 재료는 하루 2개까지', v1.today.wild);
  ok(v1.current.name === '분수 광장' && !JSON.stringify(v1).includes('holds'), '마을: 첫 건물 · 보류 명단은 학생에게 안 보임');
  await checkRole(st[4], 'done');
  const bricksOf = async (i) => (await dashNow()).village.rows.find((x) => x.studentId === st[i].id).bag;
  const b4 = await bricksOf(4);
  await checkRole(st[4], 'missed');
  ok((await bricksOf(4)) === b4 - 1, '마을: 완료를 되돌리면 안 넣은 벽돌을 거둠');

  r = await write('그냥 재밌었어요 진짜로', S2);
  ok(r.s < 300 && r.j.glass.state === 'retry' && r.j.diary.content.includes('재밌었어요'), '유리: 단순한 답이면 일기는 저장하고 더 물어봄', JSON.stringify(r.j.glass));
  r = await write('짧은 글', S2);
  ok(r.j.glass.code === 'short', '유리: 10자보다 짧으면 못 받음');
  r = await write('짝꿍이 지우개를 빌려줘서 고마웠어요', S2);
  ok(r.j.glass.state === 'earned', '유리: 고쳐 쓰면 받음');
  ok((await write('짝꿍이 연필도 빌려줘서 고마웠어요', S2)).j.glass.state === 'already' && (await homeOf(S2)).village.bag.glass === 1, '유리: 하루 1개');
  await VT('hold', { studentId: st[2].id, hold: true });
  r = await write('체육 시간에 피구를 해서 신났어요', S3);
  ok(['held', 'already'].includes(r.j.glass.state), '유리 보류: 바로 주지 않음', r.j.glass.state);
  ok((await homeOf(S3)).village.bag.glass === 0 && (await homeOf(S3)).village.glassHeld, '유리 보류: 학생에게는 확인 중이라고만');
  await VT('hold', { studentId: st[2].id, hold: false });
  ok((await homeOf(S3)).village.bag.glass === 1, '유리 보류 해제: 모아 둔 유리를 줌');

  ok((await VS('praise', { toId: st[1].id, text: '착하고 좋아요 최고' }, S4)).s === 400, '친구 칭찬: 단순한 칭찬은 거절');
  ok((await VS('praise', { toId: st[3].id, text: '나는 오늘 숙제를 다 했어요' }, S4)).s === 400, '친구 칭찬: 나를 칭찬할 수 없음');
  r = await VS('praise', { toId: st[1].id, text: '넘어진 나를 보건실에 데려다줬어요' }, S4);
  ok(r.s === 200 && !(await homeOf(S2)).village.praise.received.length, '친구 칭찬: 선생님 확인 전에는 전달 안 됨', r.s);
  ok((await VS('praise', { toId: st[2].id, text: '무거운 책을 같이 들어 줬어요' }, S4)).s === 409, '친구 칭찬: 하루 한 번');
  const w4 = (await homeOf(S4)).village.today.wild;
  const prs = (await dashNow()).village.pendingPraises[0];
  await VT('praise', { praiseId: prs.id, action: 'approve' });
  ok((await homeOf(S2)).village.praise.received[0].text.includes('보건실') && (await homeOf(S4)).village.today.wild === Math.min(2, w4 + 1), '친구 칭찬: 확인하면 전달 + 만능 재료');
  ok((await VT('praise', { praiseId: prs.id, action: 'approve' })).s === 409, '친구 칭찬: 두 번 확인 방지');

  ok((await VT('complete')).s === 400, '준공식: 재료가 모자라면 못 엶');
  ok((await VT('settings', { need: 3 }, O)).s === 404 && (await call('POST', `/api/teacher/classrooms/${cid}/village/complete`, {}, S1)).s >= 401, '마을: 다른 선생님·학생은 바꿀 수 없음');
  await VT('settings', { need: 3 });
  const total1 = Object.values((await homeOf(S1)).village.bag).reduce((a, b) => a + b, 0);
  r = await VS('deposit', {}, S1);
  ok(r.j.count === total1 && (await homeOf(S1)).village.bag.brick === 0, '마을에 넣기', r.j.count);
  ok((await VS('deposit', {}, S1)).s === 400, '마을에 넣기: 빈 주머니면 안내');
  r = await VS('deposit', {}, S2);
  ok((await homeOf(S1)).village.current.ready, '마을: 재료가 다 모임');
  const board = JSON.stringify((await call('GET', '/api/board/with-3-2')).j);
  ok(board.includes('분수 광장') && !board.includes(st[0].id) && !board.includes('보건실'), '전자칠판: 마을은 보이고 개인 정보는 없음');
  const bg = (await homeOf(S1)).village.current;
  const left9 = bg.brick.extra + bg.glass.extra;
  ok((await VT('complete')).s === 200, '준공식');
  v1 = (await homeOf(S1)).village;
  ok(v1.buildings[0].builders.length === 2 && v1.buildings[0].builders[0].startsWith(st[0].name) && v1.vote.options.length === 4, '준공식: 참여한 친구 이름 · 다음 건물 투표 시작', JSON.stringify([v1.buildings[0].builders, st[0].name, v1.vote]));
  ok((await VS('deposit', {}, S3)).s === 400, '투표 중에는 재료를 간직');

  ok((await VT('vote-close')).s === 409, '투표: 표가 없으면 선생님이 골라야 함');
  await VS('vote', { type: 'park' }, S1);
  await VS('vote', { type: 'library' }, S1);
  await VS('vote', { type: 'library' }, S2);
  ok((await VS('vote', { type: 'clocktower' }, S2)).s === 400, '투표: 후보에 없는 건물 거절');
  v1 = (await homeOf(S2)).village;
  ok(v1.vote.voted === 2 && v1.myVote === 'library' && !JSON.stringify(v1.vote).includes('ballots') && !v1.tally, '투표: 바꿀 수 있고 다른 사람 표는 안 보임');
  ok(!JSON.stringify((await dashNow()).village).includes('ballots'), '투표: 선생님에게도 누가 골랐는지 안 보임');
  await VT('vote-close');
  v1 = (await homeOf(S1)).village;
  ok(v1.current.type === 'library' && v1.current.brick.have + v1.current.glass.have === left9, '투표 마감: 1등 건물을 짓고 남은 재료가 넘어옴');

  const done1 = v1.buildings[0].id;
  await call('POST', `/api/teacher/classrooms/${cid}/manual-reward`, { studentIds: [st[0].id], moneyAmount: 200, reason: '꾸미기 시험용' }, T);
  const money9 = (await homeOf(S1)).student.balance;
  const fund9 = (await dashNow()).classroom.classFund;
  await VS('decorate', { buildingId: done1, itemId: 'flower' }, S1);
  await VS('decorate', { buildingId: done1, itemId: 'bench' }, S1);
  await VS('decorate', { buildingId: done1, itemId: 'lamp' }, S1);
  ok((await homeOf(S1)).student.balance === money9 - 60 && (await dashNow()).classroom.classFund === fund9 + 60, '꾸미기: 쓴 위드가 공동 기금으로');
  ok((await VS('decorate', { buildingId: done1, itemId: 'flower' }, S1)).s === 400, '꾸미기: 건물마다 3개까지');
  ok((await VS('decorate', { buildingId: v1.current.id, itemId: 'flower' }, S1)).s === 400, '꾸미기: 짓는 중에는 안 됨');
  const tx9 = (await dashNow()).transactions.find((t) => t.type === 'village' && t.amount === -30);
  await call('POST', `/api/teacher/transactions/${tx9.id}/reverse`, {}, T);
  ok((await dashNow()).classroom.classFund === fund9 + 30 && (await homeOf(S1)).village.buildings[0].decor.lamp === 0, '꾸미기 거래 취소: 놓은 것과 기금도 되돌림');

  await VT('settings', { type: 'library', name: '꿈 도서관', perk: '만화책 읽는 날' });
  await VT('perk', { buildingId: done1, used: true });
  v1 = (await homeOf(S1)).village;
  ok(v1.current.name === '꿈 도서관' && v1.buildings[0].perkUsedAt, '건물 이름·혜택 고치기 · 혜택 사용');
  await VT('settings', { enabled: false });
  ok((await homeOf(S1)).village === null && (await VS('deposit', {}, S3)).s === 400, '마을 짓기 쉬기');
  await VT('settings', { enabled: true });
  const log9 = JSON.stringify((await call('GET', `/api/teacher/classrooms/${cid}/audit?kind=action`, null, T)).j.rows);
  ok(log9.includes('준공식 — 분수 광장') && log9.includes('유리 보류') && !log9.includes('보건실'), '감사 로그: 마을 기록 (칭찬 내용은 안 남김)');

  r = await call('POST', `/api/teacher/students/${st[0].id}/reset-pin`, { pin: '12a4' }, T);
  ok(r.s === 400, '4자리 숫자가 아니면 거절', r.s);
  r = await call('POST', `/api/teacher/students/${st[0].id}/reset-pin`, { pin: '4321' }, T);
  ok(r.s === 200 && r.j.pin === '4321', '학생 1명 비밀번호 초기화', r.s);
  r = await call('GET', '/api/student/home', null, S1);
  ok(r.s === 401, '초기화하면 그 학생이 로그인해 둔 화면은 로그아웃', r.s);
  ok((await call('GET', '/api/student/home', null, S2)).s === 200, '다른 학생 로그인은 그대로');
  r = await call('POST', '/api/student/login', { classCode: 'with-3-2', studentId: st[0].id, pin: '1234' });
  ok(r.s === 401, '예전 비밀번호로는 못 들어감', r.s);
  ok(Boolean(await login({ classCode: 'with-3-2', studentId: st[0].id, pin: '4321' })), '새 비밀번호로 로그인');
  r = await call('POST', `/api/teacher/students/${st[1].id}/reset-pin`, { random: true }, T);
  ok(r.s === 200 && /^\d{4}$/.test(r.j.pin), '무작위 비밀번호로 초기화', r.j.pin);
  ok(Boolean(await login({ classCode: 'with-3-2', studentId: st[1].id, pin: r.j.pin })), '무작위 비밀번호로 로그인');
  r = await call('POST', `/api/teacher/classrooms/${cid}/reset-pins`, { mode: 'random' }, O);
  ok(r.s === 404, '다른 선생님은 반 전체 초기화 불가', r.s);
  r = await call('POST', `/api/teacher/classrooms/${cid}/reset-pins`, { mode: 'random' }, T);
  const activeCount = (await call('GET', `/api/teacher/classrooms/${cid}/dashboard`, null, T)).j.students.filter((x) => x.status === 'active').length;
  ok(r.s === 200 && r.j.count === activeCount && r.j.results.every((x) => /^\d{4}$/.test(x.pin)), '반 전체 무작위 초기화', r.s);
  const pick = r.j.results[2];
  ok(Boolean(await login({ classCode: 'with-3-2', studentId: pick.studentId, pin: pick.pin })), '반 전체 초기화 후 새 번호로 로그인');
  r = await call('POST', `/api/teacher/classrooms/${cid}/reset-pins`, { mode: 'same', pin: '1234' }, T);
  ok(r.s === 200 && r.j.results.every((x) => x.pin === '1234'), '반 전체 같은 번호(1234)로 초기화', r.s);
  ok(Boolean(await login({ classCode: 'with-3-2', studentId: st[0].id, pin: '1234' })), '1234로 다시 로그인');
  r = await call('GET', `/api/teacher/classrooms/${cid}/audit?kind=action`, null, T);
  ok(r.j.rows.some((x) => x.summary.includes('비밀번호 초기화')) && !JSON.stringify(r.j).includes('4321'), '감사 로그: 비밀번호 초기화 기록 (번호는 안 남김)');

  console.log(`[${label}] 통과 ${pass} / 실패 ${failures.length}`);
  failures.forEach((f) => console.log(`   ❌ ${f}`));
  return failures.length;
}
