import {fixture} from './fixture.mjs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
const test=await fixture()
try {
  const run=spawn('python3',['scripts/check-browser.py'],{
    stdio:'inherit',
    env:{...process.env,FIXTURE_URL:test.base,FIXTURE_EMAIL:test.email,FIXTURE_PASSWORD:test.password}
  })
  const [code]=await once(run,'exit')
  process.exitCode=code??1
} finally { test.close() }
