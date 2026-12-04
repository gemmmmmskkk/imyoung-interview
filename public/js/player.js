// 내 캐릭터: 클릭·키보드 이동, 켜고 끄는 동작(loop·pose), 서버로 위치 보내기
import { makeAvatar } from './avatar.js';

const SPEED = 2.8;
const ARRIVE = 0.15;
const angleDelta = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

export function createPlayer({ world, place, color, name, labels }) {
  const actions = new Map(place.actions.map((a) => [a.id, a]));
  const me = {
    id: null,
    x: place.spawn.x + (Math.random() - 0.5) * 1.2,
    z: place.spawn.z + (Math.random() - 0.5) * 1.0,
    yaw: Math.PI + (place.spawn.yaw ?? 0), pose: 'stand',
    target: null,
    mode: null, modeAt: 0,
    avatar: makeAvatar({ ...place.avatar, robe: color }),
    label: labels.add(name, 'me'),
    color,
    get name() { return this.label.textContent; },
    set name(v) { this.label.textContent = v; },
  };
  world.scene.add(me.avatar.root);

  let onModeChange = () => {};

  function stopWalking() { me.target = null; world.marker.visible = false; }

  function setMode(id, t) {
    me.mode = id;
    const a = actions.get(id);
    me.modeAt = t - (a?.every ?? 0) + 0.5;
    onModeChange(id);
  }

  return {
    me,
    actions,
    onModeChange(fn) { onModeChange = fn; },
    walkTo(x, z) {
      [x, z] = world.resolve(x, z);
      me.target = { x, z };
      world.marker.position.set(x, world.heightAt(x, z) + 0.03, z);
      world.marker.visible = true;
    },
    trigger(id, t) {
      const a = actions.get(id);
      if (!a) return null;
      stopWalking();

      if (id === 'leave' && world.built.getExitFor) {
        const exitPos = world.built.getExitFor(me.x, me.z);
        if (exitPos) {
          if (me.mode) setMode(null, t);
          me.x = exitPos.x;
          me.z = exitPos.z;
          me.yaw = exitPos.yaw;
          me.pose = 'stand';
        }
        return null;
      }

      if (a.type === 'gesture') {
        // 면접실에서 '목례하기' 실행 시 지정된 목례 위치(의자 옆 표식)로 자동 이동 후 목례
        if (id === 'hello' && world.built.getBowPosFor) {
          const bowPos = world.built.getBowPosFor(me.x, me.z);
          if (bowPos) {
            if (me.mode) setMode(null, t);
            me.x = bowPos.x;
            me.z = bowPos.z;
            me.yaw = bowPos.yaw;
            me.pose = 'stand';
          }
        }
        me.avatar.gesture(t);
        return a;
      }

      const nextMode = me.mode === a.id ? null : a.id;
      if (nextMode === 'sit' && world.built.getSeatFor) {
        const seat = world.built.getSeatFor(me.x, me.z);
        if (seat) {
          me.x = seat.x;
          me.z = seat.z;
          me.yaw = seat.yaw;
        }
      }
      setMode(nextMode, t);
      return null;
    },
    update(t, dt, axis, camYaw, canMove) {
      let mx = 0, mz = 0, fired = null;
      const [ix, iz] = axis;
      if (canMove && (ix || iz)) {
        const c = Math.cos(camYaw), s = Math.sin(camYaw);
        mx = ix * c + iz * s; mz = -ix * s + iz * c;
        stopWalking();
      } else if (me.target) {
        mx = me.target.x - me.x; mz = me.target.z - me.z;
        if (Math.hypot(mx, mz) < ARRIVE) { stopWalking(); mx = mz = 0; }
      }
      const len = Math.hypot(mx, mz);
      if (len > 0) {
        if (me.mode) setMode(null, t);
        const step = Math.min(len, SPEED * dt);
        [me.x, me.z] = world.resolve(me.x + (mx / len) * step, me.z + (mz / len) * step);
        me.yaw += angleDelta(me.yaw, Math.atan2(mx, mz)) * Math.min(1, dt * 10);
        me.pose = 'walk';
      } else {
        const a = actions.get(me.mode);
        me.pose = a?.pose ?? 'stand';
        if (a?.every && t - me.modeAt >= a.every) {
          me.modeAt = t;
          if (a.bow) me.avatar.bow(t);
          fired = a;
        }
      }
      const root = me.avatar.root;
      root.position.set(me.x, world.heightAt(me.x, me.z), me.z);
      root.rotation.y = me.yaw;
      me.avatar.animate(t, dt, me.pose);
      labels.place(me.label, root);
      return fired;
    },
  };
}
