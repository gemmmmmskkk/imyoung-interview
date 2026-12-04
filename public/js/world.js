// 렌더러·조명·카메라를 만들고 장소를 짓는다.
import * as THREE from 'three';
import { createDaylight } from './world/daylight.js';
import { createResolver } from './world/collision.js';
import { createControls } from './world/controls.js';

export { nightAmount } from './world/daylight.js';

const DAYLIGHT_MS = 60_000;
const angleDelta = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

export function createWorld(canvas, place, { time = null } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 400);
  scene.background = new THREE.Color(place.sky.day.top);
  scene.fog = new THREE.Fog(place.sky.day.fog, 40, 170);

  const hemi = new THREE.HemisphereLight(place.sky.day.top, place.sky.day.ground, 1.2);
  const sun = new THREE.DirectionalLight('#fff3dc', 2.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 140 });
  sun.shadow.bias = -0.0005;
  scene.add(hemi, sun, sun.target);

  const built = place.build({ THREE, scene });

  // 복도 3인칭 시점 기본값 (거리 10.5m, 위에서 내려다보는 각도 0.45)
  const cam = { yaw: place.spawn.yaw ?? 0, pitch: 0.45, dist: 10.5, target: new THREE.Vector3() };
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), want = new THREE.Vector3();
  let onGroundClick = () => {};
  createControls(canvas, cam, (cx, cy) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(built.ground, false)[0];
    if (hit) onGroundClick(hit.point);
  });

  const marker = new THREE.Mesh(new THREE.RingGeometry(0.25, 0.34, 32), new THREE.MeshBasicMaterial({ color: '#fff6d8', transparent: true, opacity: 0.8, depthWrite: false }));
  marker.rotation.x = -Math.PI / 2;
  marker.visible = false;
  scene.add(marker);

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < h ? 62 : 50;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  const daylight = createDaylight({ scene, renderer, hemi, sun, sky: place.sky, glows: built.glows, forced: time });
  let night = daylight();
  setInterval(() => { night = daylight(); }, DAYLIGHT_MS);

  const resolve = createResolver(place.bounds, built.colliders);
  const heightAt = built.heightAt ?? (() => 0);

  let lastZone = 'hall';

  function follow(pos, dt) {
    const zone = built.getZone ? built.getZone(pos.x, pos.z) : 'hall';
    const roomView = built.ROOM_VIEWS?.[zone];
    const k = 1 - Math.exp(-dt * 6);

    if (roomView) {
      want.set(...roomView.target);
      cam.target.lerp(want, k);
      cam.yaw += angleDelta(cam.yaw, roomView.yaw) * k;
      cam.pitch += (roomView.pitch - cam.pitch) * k;
      cam.dist += (roomView.dist - cam.dist) * k;
    } else {
      // 복도 3인칭 시점 유지 (캐릭터 등 뒤 위쪽에서 넓게 조망)
      if (lastZone !== 'hall') {
        cam.dist = 10.5;
        cam.pitch = 0.45;
        cam.yaw = 0;
      }
      want.set(pos.x, pos.y + 1.2, pos.z);
      cam.target.lerp(want, 1 - Math.exp(-dt * 8));
    }
    lastZone = zone;

    const cp = Math.cos(cam.pitch);
    camera.position.set(
      cam.target.x + Math.sin(cam.yaw) * cp * cam.dist,
      cam.target.y + Math.sin(cam.pitch) * cam.dist,
      cam.target.z + Math.cos(cam.yaw) * cp * cam.dist,
    );
    camera.lookAt(cam.target);
    sun.position.set(pos.x + 30, 50, pos.z + 25);
    sun.target.position.set(pos.x, 0, pos.z);
  }

  return {
    THREE, scene, camera, renderer, cam, marker, built,
    get night() { return night; },
    resolve, heightAt, follow,
    onGroundClick(fn) { onGroundClick = fn; },
    render(t, dt) { built.tick?.(t, dt, night); renderer.render(scene, camera); },
  };
}
