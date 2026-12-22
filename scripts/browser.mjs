import {fixture} from './fixture.mjs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
for(const publicMode of [false,true]){
  const test=await fixture(publicMode)
  try {
    const run=spawn('python3',['scripts/check-browser.py'],{
      stdio:'inherit',
      env:{...process.env,PUBLIC_MODE:publicMode?'1':'0',FIXTURE_URL:test.base,FIXTURE_RECOVERY:test.recovery.token,FIXTURE_EMAIL:test.email,FIXTURE_PASSWORD:test.password}
    })
    const [code]=await once(run,'exit')
    if(code!==0){ process.exitCode=code??1; break }
  } finally { test.close() }
}
