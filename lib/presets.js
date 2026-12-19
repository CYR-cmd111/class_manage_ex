'use strict';

// 학년군 프리셋 · SEL 태그 · 뱃지 · 칭호 · 상점 기본 아이템의 "원본"은
// public/js/localPresets.js 한 곳에만 있습니다.
// 서버(Node)와 브라우저 단독 모드가 같은 규칙을 쓰도록, 여기서는 그 파일을 그대로 불러옵니다.
// → 규칙을 바꾸려면 public/js/localPresets.js만 고치면 됩니다.

const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 22 || (major === 22 && minor < 12)) {
  console.error(`\n❌ Node.js ${process.versions.node} 버전은 너무 오래되었어요. 22.12 이상(권장: 최신 LTS)을 설치해 주세요.\n   https://nodejs.org\n`);
  process.exit(1);
}

module.exports = require('../public/js/localPresets.js');
