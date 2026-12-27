import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import {Engine, FX} from '../docs/play/engine.js'
import {take} from './takes.mjs'
const bytes = await readFile(new URL('../docs/play/blade.wasm', import.meta.url))
const module = await WebAssembly.compile(bytes)

test('The Blood module exports the full host ABI and runs without host hooks', () => {
  assert.deepEqual(WebAssembly.Module.imports(module), [])
  for (const fn of ['tape_bytes', 'tape_stage', 'tape_bend', 'tape_step', 'tape_init', 'blood_alloc']) {
    assert(WebAssembly.Module.exports(module).some(e => e.name === fn))
  }
  const s = new Engine(module)
  assert.equal(s.stage[10].x, 480)
  assert.equal(s.stage[2].x, 87.5)
  assert.equal(s.stage[7].y, 13.5)
  assert.equal(s.core.tape_bytes(), s.data.byteLength)
  assert(s.core.tape_bytes() > 6000)
  s.core.tape_step(s.ptr, 0.5, 1, 0)
  assert.equal(s.time, 1)
  assert(s.length > 0)
})

test('Silent and headwind wins, via controller inputs alone', () => {
  for (const name of ['silent','gust']) {
    const {engine:s, flags} = take(module,name)
    assert(s.won && s.quiet && s.pressure === 1)
    assert.equal(s.touched, 0)
    assert.equal(s.bells, 0)
    assert(flags & FX.CUFF)
    assert(flags & FX.CLICK)
    assert.equal(s.goal, name === 'gust' ? 472.5 : 480)
    const before = s.save()
    assert.equal(s.step(0, false, false), 0)
    assert.deepEqual(s.save(), before)
  }
})

test('The deep handle route runs out of steel until the loop is lifted', () => {
  let deficit = 0
  const {engine:s, flags} = take(module,'thread',(s,bits)=>{
    if (bits & FX.STOP) deficit = s.goal - s.reach
  })
  assert(deficit > 5)
  assert(flags & FX.UNLOOP)
  assert(s.won && s.touched && s.bells > 0)
})

test('The measurements on the pause screen account for every centimeter',()=>{
  for (const id of ['thread','silent','fold','drawer','miss','gust']) {
    take(module,id,(s,bits)=>{
      const bends=s.bends()
      assert(bends.every(n=>n>=-0.00001))
      assert(Math.abs(bends.reduce((a,n)=>a+n,s.reach)-s.length)<0.00001)
      if(id==='thread' && bits&FX.STOP)assert(bends[0]>20)
      if(bits&FX.BUCKLE)assert(bends[3]>10||s.strain>=1)
    })
  }
})

test('A fixed case angle alone cannot clear the bedroom',()=>{
  for(const mode of [0,1]){
    for(let a=-40;a<=100;a++){
      const s=new Engine(module,mode)
      for(let frame=0;frame<2150&&!s.runs;frame++)s.step(a/100,true,false)
      assert(s.farthest<s.goal)
    }
  }
})

test('The false snooze is followed by a full return and a mug strike', () => {
  const {engine:s, events} = take(module,'miss')
  const index = flag => events.findIndex(([,bits]) => bits & flag)
  assert(index(FX.MUTED) >= 0 && index(FX.MISSED) > index(FX.MUTED))
  assert(index(FX.MUG) > index(FX.MISSED))
  assert(index(FX.LOST) > index(FX.MUG))
  assert.equal(s.length,0)
  assert(!s.won && !s.quiet && s.runs === 1)
  assert(s.lost_cm > 480)
})

test('A brake during fast recoil can bite the drawer, then vault', () => {
  const {engine:s, flags} = take(module,'drawer')
  assert(flags & FX.SAVED)
  assert(flags & FX.DRAWER)
  assert(flags & FX.VAULT)
  assert(s.reach > 235 && s.runs === 0)
})

test('A leveling window precedes a fold, and the brake can save it', () => {
  const {engine:s, events} = take(module,'fold')
  const at = flag => events.find(([,bits]) => bits & flag)[0]
  assert(at(FX.MUG) < at(FX.WARN))
  assert(at(FX.WARN) + 30 < at(FX.BUCKLE))
  assert(at(FX.BUCKLE) < at(FX.SPRING))
  assert(at(FX.SPRING) < at(FX.LOST))
  assert.equal(s.runs,1)
  const {engine:r, flags} = take(module,'rescued')
  assert(flags & FX.SAVED)
  assert(r.reach > 105 && !r.folded && !r.runs)
})

test('Save and restore keep the traveling bend and fan phase deterministic', () => {
  const a = new Engine(module)
  const b = new Engine(module)
  assert.equal(b.restore([]),false)
  for (let i=0; i<1050; i++) a.step(i<600?0.8:i<836?0.47:1,true,false)
  const snapshot = JSON.parse(JSON.stringify(a.save()))
  assert.equal(b.restore(snapshot),true)
  for (let i=0; i<800; i++) {
    const tilt = Math.sin(i*0.04)
    assert.equal(a.step(tilt,true,i%150<12),b.step(tilt,true,i%150<12))
    assert.deepEqual(a.save(),b.save())
  }
  snapshot[0] = Number.NaN
  assert.equal(b.restore(snapshot),false)
})

test('Randomized controls never stretch the steel, leave the mesh or trap', () => {
  let seed=372
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let n=0;n<36;n++){
    const s = new Engine(module,n%2)
    let aim=0, feed=true, brake=false
    for(let tick=0;tick<2200;tick++) {
      if(tick%71===0){ aim=rand()*1.6-0.62; feed=rand()>0.15; brake=rand()<0.18 }
      s.step(aim,feed,brake)
      assert(s.length >= 0 && s.length <= 500 && s.reach <= s.length+0.00001 && s.reach>=0)
      assert(Math.abs(s.tip) < 100)
      assert(s.pressure>=0 && s.pressure<=1 && s.slack>=0)
      assert(s.reach < s.y.length*2.5)
    }
  }
})
