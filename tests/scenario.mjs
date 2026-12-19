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
  ok(r.j.advanced && r.j.advanced.enableTransfer === false, '중학년 기본값: 송금 꺼짐');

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

  // --- Phase 3: 송금 ---
  r = await call('POST', '/api/student/transfers', { toStudentId: st[1].id, amount: 10 }, S1);
  ok(r.s === 400, '송금 꺼진 반에서는 송금 불가', r.s);
  await call('PATCH', `/api/teacher/classrooms/${cid}/settings`, { enableTransfer: true, transferNeedsApproval: true, transferDailyLimit: 50, enableCredit: true }, T);
  const b1 = (await call('GET', '/api/student/home', null, S1)).j.student.balance;
  const b2 = (await call('GET', '/api/student/home', null, S2)).j.student.balance;
  r = await call('POST', '/api/student/transfers', { toStudentId: st[0].id, amount: 5 }, S1);
  ok(r.s === 400, '나에게 송금 불가', r.s);
  r = await call('POST', '/api/student/transfers', { toStudentId: st[1].id, amount: 30, memo: '연필 고마워' }, S1);
  ok((r.s === 200 || r.s === 201) && r.j.transfer.status === 'pending', '송금 신청 (승인 대기)', r.s);
  const trf1 = r.j.transfer.id;
  ok((await call('GET', '/api/student/home', null, S1)).j.student.balance === b1, '승인 전에는 위드가 안 빠짐');
  r = await call('POST', '/api/student/transfers', { toStudentId: st[1].id, amount: 30 }, S1);
  ok(r.s === 400, '하루 송금 한도 초과 거절', r.s);
  r = await call('POST', `/api/teacher/transfers/${trf1}/process`, { action: 'approve' }, O);
  ok(r.s === 404, '다른 선생님은 송금 승인 불가', r.s);
  r = await call('POST', `/api/teacher/transfers/${trf1}/process`, { action: 'approve' }, T);
  ok(r.s === 200 && r.j.transfer.status === 'completed', '선생님 송금 승인', r.s);
  ok((await call('GET', '/api/student/home', null, S1)).j.student.balance === b1 - 30, '보낸 학생 -30');
  ok((await call('GET', '/api/student/home', null, S2)).j.student.balance === b2 + 30, '받은 학생 +30');
  r = await call('POST', `/api/teacher/transfers/${trf1}/process`, { action: 'approve' }, T);
  ok(r.s === 409, '같은 송금 두 번 승인 방지', r.s);
  r = await call('POST', '/api/student/transfers', { toStudentId: st[0].id, amount: 5 }, S2);
  const trf2 = r.j.transfer.id;
  r = await call('POST', `/api/student/transfers/${trf2}/cancel`, {}, S1);
  ok(r.s === 404, '다른 학생의 송금은 취소 불가', r.s);
  r = await call('POST', `/api/student/transfers/${trf2}/cancel`, {}, S2);
  ok(r.s === 200 && r.j.transfer.status === 'canceled', '내 송금 신청 취소', r.s);

  // --- Phase 3: 신용등급 ---
  home = (await call('GET', '/api/student/home', null, S1)).j;
  ok(home.credit && ['A', 'B', 'C', 'D'].includes(home.credit.grade), `신용등급 계산 (${home.credit?.grade}, ${home.credit?.score}점)`);
  ok(home.classmates.length === 7 && !home.classmates.some((c) => c.id === st[0].id), '송금용 친구 목록 (나 제외)');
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
  r = await call('POST', '/api/student/transfers', { toStudentId: st[0].id, amount: 5 }, S2);
  const pendingTrf = r.j.transfer.id;
  r = await call('POST', `/api/teacher/classrooms/${cid}/season/close`, { confirmText: '3학년 2반 해바라기 마을', resetMoney: true, resetXp: false, nextSeasonName: '2학기' }, T);
  ok(r.s === 200 && r.j.season.students.length === 8, '시즌 마무리 & 명예의 전당 저장', r.s);
  home = (await call('GET', '/api/student/home', null, S1)).j;
  ok(home.student.balance === 0 && home.student.savingsBalance === 0, '위드 새로 시작');
  ok(home.student.xp === xpBefore, '레벨 유지 선택 시 XP 그대로');
  ok(home.seasonRecords.length === 1 && home.seasonRecords[0].xp === xpBefore, '학생: 지난 시즌 내 기록');
  ok(!JSON.stringify(home.seasonRecords).includes(st[1].name), '학생은 다른 친구의 시즌 기록을 못 봄');
  r = await call('GET', `/api/teacher/classrooms/${cid}/dashboard`, null, T);
  ok(r.j.transfers.find((t) => t.id === pendingTrf)?.status === 'rejected', '시즌 마무리 시 대기 송금 반려');
  ok(r.j.advanced.seasonName === '2학기' && r.j.classroom.classFund === 0, '새 시즌 이름 & 공동 기금 초기화');

  console.log(`[${label}] 통과 ${pass} / 실패 ${failures.length}`);
  failures.forEach((f) => console.log(`   ❌ ${f}`));
  return failures.length;
}
