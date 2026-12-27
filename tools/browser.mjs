import {chromium,webkit,firefox} from 'playwright'
import {existsSync} from 'node:fs'
export async function browser(engine='chromium') {
  if(engine==='webkit')return webkit.launch({headless:true})
  if(engine==='firefox')return firefox.launch({executablePath:process.env.FIREFOX_BIN,headless:true})
  if(engine!=='chromium')throw new Error('Unsupported browser '+engine)
  const configured = process.env.CHROME_BIN
  const useChrome = !configured && !existsSync(chromium.executablePath()) &&
    existsSync('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
  return chromium.launch({executablePath: configured || (useChrome ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome': undefined), headless:true})
}
