import { stripVTControlCharacters } from 'node:util'
import { childEnvironment } from './engine.mjs'
import { readCli } from './sdk/harness/agent-account.mjs'

export function parseKiroUsage(text) {
  const quota = { windows: [], dashboardUrl: 'https://app.kiro.dev/account/usage' }
  for (const line of stripVTControlCharacters(text).split(/\r?\n/)) {
    const plan = /^\s*Plan:\s*([^\n|]{1,64})\s*$/.exec(line)
    if (plan) quota.plan = plan[1].trim()
    const match = /([\d,]+(?:\.\d+)?)\s*(?:of|\/)\s*([\d,]+(?:\.\d+)?)\s*(?:credits?\s+used|covered in plan|used)\b/i.exec(line)
    if (!match) continue
    const used = Number(match[1].replaceAll(',', ''))
    const limit = Number(match[2].replaceAll(',', ''))
    if (!(limit > 0) || !Number.isFinite(used)) continue
    const label = /bonus/i.test(line) ? 'Bonus credits' : /expires in/i.test(line) ? 'Credit pack' : 'Plan credits'
    quota.windows.push({ id: 'credits-' + quota.windows.length, label, usedPercent: Math.min(100, used / limit * 100), displayText: used + ' / ' + limit })
  }
  return quota
}

export async function kiroQuota(engine, signal) {
  const output = await readCli(engine, ['chat', '--agent-engine=v3', '--no-interactive', '/usage'], childEnvironment(), signal).catch(() => '')
  signal.throwIfAborted()
  return parseKiroUsage(output)
}
