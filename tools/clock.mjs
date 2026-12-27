// A recording clock. Advance the actual page loop at a controlled pace so
// offline movie capture and fast browser tests share the same physics ticks.
// These hooks never read, write or replace simulation state.
export function installClock() {
  let time=0, next=0
  const queue=new Map()
  performance.now=()=>time
  window.requestAnimationFrame=cb=>{queue.set(++next,cb);return next}
  window.cancelAnimationFrame=id=>queue.delete(id)
  window.advance=ticks=>{
    while(ticks>0){
      const step=Math.min(10,ticks)
      ticks-=step
      time+=step*(1000/120)+0.000001
      const list=Array.from(queue.values())
      queue.clear()
      for(const cb of list)cb(time)
    }
  }
}
