// 임용 면접 시뮬레이션: 오른쪽(면접 대기실) -> 가운데(구상실 10분) -> 왼쪽(면접실 오른쪽 벽 타이머 + 지정 위치 목례 채점)
import { kit } from './kit.js';

export default {
  id: 'school',
  title: '임용 면접장',
  tagline: '오른쪽 대기실에서 시작해 구상실(10분)을 거쳐 왼쪽 면접실로 이동합니다',
  sky: {
    day: { top: '#b8d4e8', fog: '#dce6ee', ground: '#cfd4d8' },
    night: { top: '#131b2b', fog: '#1c2536', ground: '#1e2229' },
  },
  spawn: { x: 16.5, z: 9.0, yaw: 0 },
  // 복도 외벽 안쪽으로 이동 범위 엄격 제한 (벽 통과 및 겹침 방지)
  bounds: { minX: -22.2, maxX: 22.2, minZ: -14.8, maxZ: 13.6 },
  avatar: {
    skin: '#eac096',
    sash: null,
    hair: '#221e1d',
    robes: ['#1c2434', '#22252a', '#2b3240', '#181c24', '#2f3542'],
  },
  names: {
    a: ['침착한', '당당한', '성실한', '차분한', '준비된'],
    b: ['예비교사', '수험생', '면접자', '선생님'],
  },
  ambient: 'wind',
  actions: [
    { id: 'hello', label: '목례하기', icon: '🙇', key: '1', type: 'gesture', sound: 'bell' },
    { id: 'sit', label: '자리에 앉기', icon: '🪑', key: '2', type: 'loop', pose: 'sit', every: 10 },
    { id: 'leave', label: '공간 나가기', icon: '🚪', key: '3', type: 'gesture' },
  ],
  residents: [
    { name: '관리번호 3번', x: 13.5, z: -2.04, yaw: Math.PI, pose: 'sit', look: { robe: '#1c2434', hair: '#221e1d' } },
    { name: '관리번호 8번', x: 19.5, z: -2.04, yaw: Math.PI, pose: 'sit', look: { robe: '#2b3240', hair: '#332924' } },
    { name: '관리번호 12번', x: 13.5, z: -5.04, yaw: Math.PI, pose: 'sit', look: { robe: '#181c24', hair: '#1d1b1a' } },
    { id: 'proctor', name: '구상실 감독관', x: -6.8, z: -12.6, yaw: 0.4, pose: 'sit', look: { robe: '#22252a', hair: '#3a3a3c' } },
    { name: '평가 면접관', x: -18.7, z: -12.2, yaw: 0, pose: 'sit', look: { robe: '#2d3748', hair: '#221e1d' } },
    { name: '수석 면접관', x: -16.5, z: -12.2, yaw: 0, pose: 'sit', look: { robe: '#1a202c', hair: '#3a3a3c' } },
    { name: '교육청 장학관', x: -14.3, z: -12.2, yaw: 0, pose: 'sit', look: { robe: '#1c2434', hair: '#4a4a4d' } },
    { id: 'sub_proctor', name: '면접실 보조감독관', x: -11.3, z: -7.5, yaw: -Math.PI / 2, pose: 'sit', look: { robe: '#2b3240', hair: '#221e1d' } },
  ],

  build({ THREE, scene }) {
    const k = kit(scene);
    const colliders = [], glows = [];
    const WALL = '#f0eee9', MOLDING = '#8b6f4e', WOOD_FLOOR = '#b88b5a';

    const ground = k.ground(160, '#d8dadf');
    const waitFloor = k.box(12.6, 0.03, 18, WOOD_FLOOR, 16.5, 0, -6, { shadow: false });
    const prepFloor = k.box(19.6, 0.03, 18, WOOD_FLOOR, 0, 0, -6, { shadow: false });
    const intvFloor = k.box(12.6, 0.03, 18, WOOD_FLOOR, -16.5, 0, -6, { shadow: false });

    // 북쪽 뒤벽 & 좌우 외벽
    k.box(46.6, 3.8, 0.4, WALL, 0, 0, -15.5);
    k.box(0.4, 3.8, 30.4, WALL, -23, 0, -0.5);
    k.box(0.4, 3.8, 30.4, WALL, 23, 0, -0.5);

    // 복도 남쪽 외벽 (3인칭 카메라 시야를 가리지 않도록 1.15m 높이의 복도 난간 벽 + 목재 손잡이로 구성)
    k.box(46.6, 1.15, 0.4, WALL, 0, 0, 14.3);
    k.box(46.6, 0.08, 0.46, MOLDING, 0, 1.15, 14.3);

    // 교실 사이 칸막이 벽
    k.box(0.35, 3.8, 18.4, WALL, -10, 0, -6);
    k.box(0.35, 3.8, 18.4, WALL, 10, 0, -6);

    // 복도 쪽 교실 전면 벽
    const frontWalls = [
      [-23, -17.8], [-15.2, -1.3], [1.3, 15.2], [17.8, 23],
    ];
    for (const [x0, x1] of frontWalls) {
      k.box(x1 - x0, 3.8, 0.35, WALL, (x0 + x1) / 2, 0, 3);
      colliders.push({ box: [x0 - 0.25, 2.65, x1 + 0.25, 3.35] });
    }
    for (const [cx, label] of [[-16.5, '면접실'], [0, '구상실 (10분)'], [16.5, '면접 대기실']]) {
      k.box(2.6, 1.1, 0.35, WALL, cx, 2.7, 3);
      k.sign(label, { w: 2.3, h: 0.55, bg: '#1e3a5f', fg: '#ffffff', font: 'bold 130px sans-serif', x: cx, y: 3.1, z: 3.22 });
    }

    // 모든 외벽 및 칸막이 벽 충돌체 여유 있게 등록 (캐릭터가 벽에 겹치거나 통과하지 않음)
    colliders.push(
      { box: [-24, -16.5, 24, -15.0] },
      { box: [-24, 13.9, 24, 15.5] },
      { box: [-24, -16.5, -22.5, 15.5] },
      { box: [22.5, -16.5, 24, 15.5] },
      { box: [-10.45, -15.5, -9.55, 3.35] },
      { box: [9.55, -15.5, 10.45, 3.35] },
    );

    function addDeskSet(x, z, ry = 0) {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.rotation.y = ry;
      k.box(0.85, 0.04, 0.58, '#c8b69e', 0, 0.72, 0, { parent: g });
      for (const lx of [-0.36, 0.36]) for (const lz of [-0.22, 0.22]) {
        k.box(0.04, 0.72, 0.04, '#b8bec4', lx, 0, lz, { parent: g });
      }
      k.box(0.44, 0.04, 0.42, '#9ab865', 0, 0.42, 0.46, { parent: g });
      k.box(0.44, 0.34, 0.04, '#9ab865', 0, 0.46, 0.66, { parent: g });
      for (const lx of [-0.18, 0.18]) for (const lz of [0.28, 0.63]) {
        k.box(0.035, 0.42, 0.035, '#b8bec4', lx, 0, lz, { parent: g });
      }
      scene.add(g);
    }

    function addWindow(x, z, ry = 0) {
      const g = new THREE.Group();
      g.position.set(x, 1.1, z);
      g.rotation.y = ry;
      k.box(2.6, 1.8, 0.08, '#9ec9e8', 0, 0, 0, { parent: g, shadow: false });
      k.box(2.7, 0.08, 0.14, '#7a828a', 0, 0, 0, { parent: g });
      k.box(2.7, 0.08, 0.14, '#7a828a', 0, 1.8, 0, { parent: g });
      k.box(0.08, 1.8, 0.14, '#7a828a', 0, 0, 0, { parent: g });
      scene.add(g);
    }

    // [오른쪽 방: 면접 대기실]
    k.box(8.8, 0.85, 0.55, '#e6e8ec', 16.5, 0, -14.9);
    k.box(7.8, 1.5, 0.08, '#f7f9fa', 16.5, 1.15, -15.22);
    k.box(2.8, 1.35, 0.1, '#1e242b', 16.5, 1.22, -15.16);
    k.sign('대한민국', { w: 1.1, h: 0.65, bg: '#ffffff', fg: '#1a202c', font: 'bold 130px sans-serif', x: 16.5, y: 3.15, z: -15.2 });
    k.box(1.5, 0.95, 0.75, '#e2e5e9', 13.0, 0, -13.4);
    colliders.push({ box: [12.2, -13.8, 13.8, -13.0] });

    for (const rowZ of [-8.5, -5.5, -2.5]) {
      for (const colX of [13.5, 16.5, 19.5]) {
        addDeskSet(colX, rowZ, 0);
      }
    }
    for (const wz of [-10, -5, 0]) addWindow(22.75, wz, -Math.PI / 2);

    // [가운데 방: 구상실]
    k.box(7.4, 1.8, 0.1, '#244736', 0, 1.1, -15.2);
    k.box(7.6, 0.1, 0.18, MOLDING, 0, 1.05, -15.16);
    addDeskSet(0, -6.5, 0);
    addDeskSet(-6.8, -12.0, Math.PI);

    const timerCanvas = document.createElement('canvas');
    timerCanvas.width = 1024;
    timerCanvas.height = 384;
    const tg = timerCanvas.getContext('2d');
    const timerTex = new THREE.CanvasTexture(timerCanvas);
    timerTex.colorSpace = THREE.SRGBColorSpace;
    k.add(
      new THREE.PlaneGeometry(5.2, 1.55),
      new THREE.MeshStandardMaterial({ map: timerTex, roughness: 0.8 }),
      0, 2.0, -15.12,
      { shadow: false }
    );

    let lastPrepSec = -1;
    function drawPrepTimer(secLeft, active) {
      const s = Math.max(0, Math.ceil(secLeft));
      if (s === lastPrepSec) return;
      lastPrepSec = s;
      const mm = String(Math.floor(s / 60)).padStart(2, '0');
      const ss = String(s % 60).padStart(2, '0');
      tg.fillStyle = '#244736';
      tg.fillRect(0, 0, 1024, 384);
      tg.strokeStyle = '#d8bf7f';
      tg.lineWidth = 8;
      tg.strokeRect(16, 16, 992, 352);

      tg.fillStyle = '#e2e8f0';
      tg.font = 'bold 42px sans-serif';
      tg.textAlign = 'center';
      const titleText = s === 0
        ? '구상 시간 종료! 왼쪽 면접실로 이동하세요'
        : active
          ? '구상 진행 중 (남은 시간)'
          : '자리에 앉으면 10분 타이머가 시작됩니다';
      tg.fillText(titleText, 512, 95);
      tg.fillStyle = s <= 60 ? '#ff6b6b' : '#ffe066';
      tg.font = 'bold 175px monospace';
      tg.fillText(mm + ':' + ss, 512, 275);
      timerTex.needsUpdate = true;
    }
    drawPrepTimer(600, false);

    // [왼쪽 방: 면접실]
    for (const mx of [-18.7, -16.5, -14.3]) {
      k.box(2.1, 0.05, 0.75, '#cfd4da', mx, 0.72, -11.4);
      for (const lx of [-0.95, 0.95]) for (const lz of [-0.3, 0.3]) {
        k.box(0.05, 0.72, 0.05, '#9aa1a9', mx + lx, 0, -11.4 + lz);
      }
      k.box(0.32, 0.015, 0.42, '#ffffff', mx - 0.35, 0.77, -11.35, { shadow: false });
      k.box(0.42, 0.02, 0.3, '#333840', mx + 0.3, 0.77, -11.35);
      k.box(0.42, 0.28, 0.02, '#333840', mx + 0.3, 0.78, -11.2, { rx: -0.25 });
    }
    colliders.push({ box: [-19.8, -11.85, -13.2, -10.95] });

    // 지원자(나) 단독 의자 1개 + 오른쪽 옆 바닥 흰색 목례 지정 위치 표식
    const candX = -16.5, candZ = -7.2;
    k.box(0.48, 0.05, 0.46, '#9ab865', candX, 0.44, candZ);
    k.box(0.48, 0.38, 0.05, '#9ab865', candX, 0.48, candZ + 0.22);
    for (const lx of [-0.2, 0.2]) for (const lz of [-0.18, 0.2]) {
      k.box(0.04, 0.44, 0.04, '#b8bec4', candX + lx, 0, candZ + lz);
    }
    // 의자 옆 바닥 흰색 동그란 목례 표식 (x = -15.3, z = -7.2)
    k.cyl(0.42, 0.02, '#ffffff', -15.3, 0.02, -7.2, { shadow: false });

    // 보조감독관 책상 & 오른쪽 벽 대형 타이머
    k.box(0.8, 0.05, 1.4, '#cfd4da', -12.0, 0.72, -7.5);
    for (const lx of [-0.32, 0.32]) for (const lz of [-0.6, 0.6]) {
      k.box(0.04, 0.72, 0.04, '#9aa1a9', -12.0 + lx, 0, -7.5 + lz);
    }
    colliders.push({ box: [-12.45, -8.25, -10.9, -6.75] });

    k.box(0.12, 1.75, 5.5, '#1e242b', -10.24, 1.55, -7.5);
    const intvTimerCanvas = document.createElement('canvas');
    intvTimerCanvas.width = 1024;
    intvTimerCanvas.height = 384;
    const itg = intvTimerCanvas.getContext('2d');
    const intvTimerTex = new THREE.CanvasTexture(intvTimerCanvas);
    intvTimerTex.colorSpace = THREE.SRGBColorSpace;
    k.add(
      new THREE.PlaneGeometry(5.2, 1.55),
      new THREE.MeshStandardMaterial({ map: intvTimerTex, roughness: 0.6 }),
      -10.32, 2.42, -7.5,
      { ry: -Math.PI / 2, shadow: false }
    );

    let lastIntvSec = -1;
    function drawIntvTimer(secLeft, active) {
      const s = Math.max(0, Math.ceil(secLeft));
      if (s === lastIntvSec) return;
      lastIntvSec = s;
      const mm = String(Math.floor(s / 60)).padStart(2, '0');
      const ss = String(s % 60).padStart(2, '0');
      itg.fillStyle = '#111827';
      itg.fillRect(0, 0, 1024, 384);
      itg.strokeStyle = '#60a5fa';
      itg.lineWidth = 10;
      itg.strokeRect(16, 16, 992, 352);

      itg.fillStyle = '#93c5fd';
      itg.font = 'bold 44px sans-serif';
      itg.textAlign = 'center';
      const intvLabel = s === 0
        ? '면접 종료! 목례 후 퇴실하세요'
        : active
          ? '면접 진행 중 (남은 시간)'
          : '자리에 앉으면 10분 타이머가 시작됩니다';
      itg.fillText(intvLabel, 512, 95);

      itg.fillStyle = s <= 60 ? '#f87171' : '#34d399';
      itg.font = 'bold 180px monospace';
      itg.fillText(mm + ':' + ss, 512, 275);intvTimerTex.needsUpdate = true;
}
drawIntvTimer(600, false);
for (const wz of [-10, -4]) addWindow(-22.75, wz, Math.PI / 2);
k.box(1.2, 1.3, 3.6, '#d9b98e', -11.0, 0, -13.0);
const roomLights = [];
for (const lx of [-16.5, 0, 16.5]) {
for (const lz of [-9, -1, 8]) {
k.box(1.4, 0.06, 0.35, '#ffffff', lx, 3.74, lz, { shadow: false });
}
const pl = new THREE.PointLight('#fff9ed', 12, 26, 1.4);
pl.position.set(lx, 3.4, -6);
scene.add(pl);
roomLights.push(pl);
}
function getZone(x, z) {
if (z < 4.2 && x > 10.2) return 'wait';
if (z < 4.2 && x >= -9.8 && x <= 9.8) return 'prep';
if (z < 4.2 && x < -10.2) return 'interview';
return 'hall';
}
const ROOM_VIEWS = {
wait: { target: [16.5, 1.2, -7.2], yaw: 0.38, pitch: 0.28, dist: 12.5 },
prep: { target: [0, 1.3, -8.5], yaw: 0, pitch: 0.24, dist: 12.0 },
interview: { target: [-15.2, 1.3, -8.8], yaw: -0.58, pitch: 0.24, dist: 11.2 },
};
function getSeatFor(x, z) {
const zone = getZone(x, z);
if (zone === 'wait') return { x: 16.5, z: -2.04, yaw: Math.PI };
if (zone === 'prep') return { x: 0, z: -6.04, yaw: Math.PI };
if (zone === 'interview') return { x: -16.5, z: -7.2, yaw: Math.PI };
return null;
}
// 면접실 안에서 '목례하기' 클릭 시 자동으로 이동할 의자 옆 흰 표식 좌표
function getBowPosFor(x, z) {
if (getZone(x, z) === 'interview') {
return { x: -15.3, z: -7.2, yaw: Math.PI };
}
return null;
}
function getExitFor(x, z) {
const zone = getZone(x, z);
if (zone === 'wait') return { x: 16.5, z: 5.6, yaw: 0 };
if (zone === 'prep') return { x: 0, z: 5.6, yaw: 0 };
if (zone === 'interview') return { x: -16.5, z: 5.6, yaw: 0 };
return null;
}
let prepRemaining = 600;
let prepDone = false;
let intvRemaining = 600;
let intvStarted = false;
let intvDone = false;
let entryBowScored = false;
let exitBowScored = false;
let totalScore = 0;
return {
ground: [ground, waitFloor, prepFloor, intvFloor],
colliders,
glows,
getZone,
ROOM_VIEWS,
getSeatFor,
getBowPosFor,
getExitFor,
heightAt() { return 0; },
onAction(id, { me, hud }) {
if (id === 'hello' && getZone(me.x, me.z) === 'interview') {
if (!entryBowScored) {
entryBowScored = true;
totalScore += 5;
hud.toast('지정 위치 목례 완료! (+5점 / 현재 점수: ' + totalScore + '점)');
} else if (intvStarted && !exitBowScored) {
exitBowScored = true;
totalScore += 5;
hud.toast('퇴실 목례 완료! (+5점 / 총점: ' + totalScore + '점 만점)');
} else if (exitBowScored) {
hud.toast('이미 입장·퇴실 목례 점수(' + totalScore + '점)를 모두 획득했습니다.');
} else {
hud.toast('자리에 앉아 면접을 진행한 뒤 퇴실 목례를 하면 +5점이 추가됩니다.');
}
}
},
updateSession({ me, crowd, hud }, dt) {
const zone = getZone(me.x, me.z);
if (zone === 'prep' && me.pose === 'sit' && prepRemaining > 0) {
prepRemaining = Math.max(0, prepRemaining - dt);
drawPrepTimer(prepRemaining, true);
if (prepRemaining === 0 && !prepDone) {
prepDone = true;
crowd.say && crowd.say('proctor', '면접실로 이동하세요.');
hud.toast('구상실 감독관: 면접실로 이동하세요.');
}
}
if (zone === 'interview' && me.pose === 'sit' && intvRemaining > 0) {
if (!intvStarted) {
intvStarted = true;
hud.toast('면접실 보조감독관이 10분 타이머를 시작했습니다.');
}
intvRemaining = Math.max(0, intvRemaining - dt);
drawIntvTimer(intvRemaining, true);
if (intvRemaining === 0 && !intvDone) {
intvDone = true;
crowd.say && crowd.say('sub_proctor', '면접 종료! 목례 후 퇴실하세요.');
hud.toast('면접 시간이 종료되었습니다. 목례하기(1번)를 누른 후 퇴실하세요!');
}
}
},
tick(t, dt, night) {
for (const pl of roomLights) pl.intensity = 10 + night * 18;
},
};
},
};
