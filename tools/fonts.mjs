import {copyFile, mkdir} from 'node:fs/promises'
const files = [
  ['@fontsource-variable/fraunces','fraunces-latin-full-normal','fraunces'],
  ['@fontsource-variable/dm-sans','dm-sans-latin-wght-normal','sans'],
  ['@fontsource/ibm-plex-mono', 'ibm-plex-mono-latin-600-normal','mono']
]
await mkdir('docs/fonts', {recursive:true})
for (const [module, source, name] of files) {
  await copyFile('node_modules/'+module+'/files/'+source+'.woff2', 'docs/fonts/'+name+'.woff2')
  await copyFile('node_modules/'+module+'/LICENSE', 'docs/fonts/'+name+'-OFL.txt')
}
