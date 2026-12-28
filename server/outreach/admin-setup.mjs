// For the verified SpeakOut owner to run offline in a private terminal.
import {randomBytes, createHash} from 'node:crypto'
if(!process.stdout.isTTY || !process.stdin.isTTY || process.env.CI)throw Error('Run in a private, interactive terminal only.')
const key=randomBytes(32).toString('hex')
console.log('Save this private administrator key in the organisation password manager. Never send it in a message or paste it into GitHub.')
console.log(key)
console.log('Only the following SHA-256 digest goes into the dedicated mindcheck-outreach Worker secret OUTREACH_ADMIN_DIGEST.')
console.log(createHash('sha256').update(key).digest('hex'))
