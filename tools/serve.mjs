import {createServer} from 'node:http'
import {readFile, stat} from 'node:fs/promises'
import {resolve,extname} from 'node:path'
import {fileURLToPath, pathToFileURL} from 'node:url'

export function serve(port=0, root=fileURLToPath(new URL('../docs/',import.meta.url))) {
  root = resolve(root)
  const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.mp4':'video/mp4','.wasm':'application/wasm','.mp3':'audio/mpeg','.json':'application/json','.vtt':'text/vtt','.woff2':'font/woff2','.jpg':'image/jpeg','.png':'image/png','.webmanifest':'application/manifest+json'}
  const server = createServer(async (req,res)=>{
    try {
      const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/five-more-meters(?=\/)/,'')
      let file=resolve(root,'.'+path)
      if (!file.startsWith(root+'/')&&file!==root) throw Error('Bad path')
      if((await stat(file)).isDirectory()){
        if(!path.endsWith('/')){res.writeHead(302,{Location:path+'/'});return res.end()}
        file+='/index.html'
      }
      let data=await readFile(file)
      res.setHeader('Content-Type',mime[extname(file)]||'text/plain')
      res.setHeader('Access-Control-Allow-Origin','*')
      res.setHeader('Accept-Ranges','bytes')
      const range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/)
      if(range){
        const start=+range[1],end=Math.min(data.length-1,range[2]?+range[2]:Infinity)
        if(start>end) return res.writeHead(416).end()
        res.statusCode=206
        res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+data.length)
        data=data.subarray(start,end+1)
      }
      res.setHeader('Content-Length',data.length)
      res.end(req.method==='HEAD'?null:data)
    } catch {res.writeHead(404);res.end('Not found')}
  })
  return new Promise(resolve=>server.listen(port,'127.0.0.1',()=>resolve({server,url:'http://127.0.0.1:'+server.address().port+'/five-more-meters/'})))
}
if (import.meta.url===pathToFileURL(process.argv[1]).href) {
  const {url}=await serve(Number(process.env.PORT||4880))
  console.log('Five More Meters at '+url)
}
