// Deterministic performances. Only inputs cross the boundary, once per tick.
// Each path runs in a fresh, unmodified copy of the shipping WASM.
import {Engine, FX} from '../docs/play/engine.js'
export function take(module, name, frame = () => {}) {
  const engine = new Engine(module, name === 'gust' ? 1 : 0)
  let events = []
  const play = (tilt, ticks, feed = true, brake = false, until = () => false) => {
    for (let i = 0; i < ticks && !engine.won && !until(engine); i++) {
      const aim = typeof tilt === 'function' ? tilt(engine) : tilt
      const bits = engine.step(aim, feed, brake)
      if (bits) events.push([engine.time, bits, engine.reach])
      frame(engine, bits, {aim, feed, brake})
    }
  }
  const to = (tilt, target, limit = 800) => play(tilt, limit, true, false, s => s.reach >= target)
  const lock = (tilt, ticks) => play(tilt, ticks, false, true)
  const reel = (tilt, condition) => play(tilt, 500, false, false, condition)
  const cross = () => {
    to(0.8, 150)
    play(s => Math.max(0.535, 0.8 - (s.time - 555) * 0.002), 155)
    to(0.535, 225)
    to(1, 334, 650)
    play(s => Math.max(0.54, s.pitch - 0.035), 74)
    to(0.54, 370, 195)
    to(1, engine.goal + 11, 650)
  }

  switch (name) {
    case 'still': play(0, 515); break
    case 'fold':
      play(0, 650, true, false, s => s.runs > 0)
      break
    case 'rescued':
      play(0, 550, true, false, s => s.whip)
      play(0, 3, false)
      lock(1, 130)
      play(1, 135)
      break
    case 'silent':
    case 'gust':
      cross()
      lock(-0.5, 260)
      break
    case 'thread':
      to(0, 87)
      play(-0.35, 75)
      to(0.4, 245)
      to(1, 335, 700)
      to(0.47, 371)
      play(1, 780, true, false, s => s.length === 500)
      lock(1, 95)
      lock(-0.43, 250)
      break
    case 'miss':
    case 'drawer':
      cross()
      lock(0.52, 200)
      if (name === 'miss') reel(0.52, s => s.length === 0)
      else {
        reel(0, s => s.reach < 187)
        lock(-0.5, 140)
        play(0.4, 125)
        play(1, 95)
      }
      break
    default: throw Error('No such take')
  }
  return {engine, events, flags: events.reduce((a, [,bits])=>a|bits, 0), FX}
}
