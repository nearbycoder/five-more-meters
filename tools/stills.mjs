import {browser} from './browser.mjs'
import {serve} from './serve.mjs'
import {player,keyArt} from './footage.mjs'
import {writeFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'

const {url,server}=await serve()
const chrome=await browser()
await mkdir('docs/media',{recursive:true})
try{
  const {p,cue,status}=await player(chrome,url)
  for(const [name,w,h] of [['cover',1600,900],['social',1200,630]]){
    await writeFile('docs/media/'+name+'.jpg',await keyArt(p,w,h))
  }
  for(const [name,tick,title,shot] of [
    ['book',397,'The nightstand','nightstand'],
    ['win',1040,'The laundry gap','laundry'],
    ['win',1919,'The red button','clock'],
    ['fold',448,'The nightstand','crease'],
  ]){
    await cue(name,tick)
    const scene=await status()
    console.log(shot,scene.join(' · '))
    assert.equal(scene[0],'play')
    assert.equal(scene[1],title)
    await p.screenshot({path:'docs/media/'+shot+'.jpg',type:'jpeg',quality:93})
  }
}finally{await chrome.close();server.close()}
