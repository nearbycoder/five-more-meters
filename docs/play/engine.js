import { DOUBLES, FIELDS, FX } from './layout.js'
export { FX }

export async function loadCore() {
  const response = await fetch(new URL('./blade.wasm', import.meta.url))
  if (!response.ok) throw new Error('Unable to load the spring')
  return WebAssembly.compile(await response.arrayBuffer())
}

// All state belongs to the Blood module. Expose read-only scalar accessors
// and views of the node arrays without marshaling every point every frame.
export class Engine {
  constructor(module, mode = 0) {
    const e = new WebAssembly.Instance(module).exports
    e.__wasm_call_ctors?.()
    if (e.tape_bytes() !== DOUBLES * 8) throw Error('Mixed game versions. Please refresh.')
    this.core = e
    this.ptr = e.blood_alloc(e.tape_bytes(), 16)
    if (!this.ptr) throw Error('The spring needs a little more space')
    this.data = new Float64Array(e.memory.buffer, this.ptr, DOUBLES)
    for (const [key, [at, n]] of Object.entries(FIELDS)) {
      if (n === 1) Object.defineProperty(this, key, {get: () => this.data[at]})
      else this[key] = this.data.subarray(at, at + n)
    }
    this.reset(mode)
  }
  reset(mode = 0) {
    this.core.tape_init(this.ptr, mode)
    this.stage = Array.from({length: 11}, (_, id) => {
      const [x, end, y] = [0, 1, 2].map(axis => this.core.tape_stage(this.ptr, id, axis))
      return {x, end, y, w: end - x}
    })
  }
  step(tilt, feed = false, brake = false) {
    return this.core.tape_step(this.ptr, Number.isFinite(tilt) ? tilt : 0, feed ? 1 : 0, brake ? 1 : 0)
  }
  save() {
    return Array.from(this.data.subarray(0, FIELDS.y[0]))
  }
  restore(values) {
    if (!Array.isArray(values) || values.length !== FIELDS.y[0] ||
      values.some(v => !Number.isFinite(v) || Math.abs(v) > 1e9)) return false
    const [t, mode, goal, length, speed, reach] = values
    if (!Number.isInteger(t) || t < 0 || ![0,1].includes(mode) || goal !== (mode ? 472.5 : 480) ||
        length < 0 || length > 500 || reach < 0 || reach > length + 0.01 ||
        Math.abs(speed) > 500 || values[FIELDS.won[0]] !== 0 ||
        values[FIELDS.supports[0]] < 0 || values[FIELDS.supports[0]] > 63 ||
        values.slice(FIELDS.signals[0]).some(v => Math.abs(v) > 2.11)) return false
    this.reset(mode)
    this.data.set(values)
    return true
  }
}
