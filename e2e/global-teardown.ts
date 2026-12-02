import { execFileSync } from 'node:child_process'
import path from 'node:path'

/**
 * Ao fim da suíte, apaga os usuários de teste (e2e.*@ladob.test) para não
 * sujar os dados de demonstração. Desligue com E2E_KEEP_DATA=1.
 */
export default function globalTeardown() {
  if (process.env.E2E_KEEP_DATA === '1') return

  const root = path.resolve(import.meta.dirname, '..')
  const compose = (...args: string[]) =>
    execFileSync('docker', ['compose', 'exec', '-T', ...args], { cwd: root, encoding: 'utf8' })

  try {
    const out = compose('ms-estante', 'php', 'artisan', 'e2e:limpar')
    const ids = out.match(/ids=([\d,]+)/)?.[1]

    // seguidores e recomendações desses usuários no ms-social
    if (ids) {
      const sql =
        `DELETE FROM follows WHERE follower_id IN (${ids}) OR followed_id IN (${ids}); ` +
        `DELETE FROM weekly_recommendations WHERE user_id IN (${ids});`
      compose('postgres', 'sh', '-c', `psql -q -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "${sql}"`)
    }
    console.log(`[e2e] limpeza: ${out.split('\n')[0]?.trim()}`)
  } catch (err) {
    console.warn('[e2e] não consegui limpar os dados de teste:', (err as Error).message)
  }
}
