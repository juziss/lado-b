import pg from 'pg';
import { config } from './config.js';

// BIGINT (int8) como number e DATE como string 'YYYY-MM-DD' (sem conversão de fuso).
pg.types.setTypeParser(20, (v) => Number(v));
pg.types.setTypeParser(1082, (v) => v);

export const pool = new pg.Pool({ connectionString: config.databaseUrl, max: 10 });

/**
 * Migrations versionadas e simples: cada uma roda uma única vez,
 * registrada na tabela schema_migrations.
 */
const migrations: { id: string; sql: string }[] = [
  {
    id: '001_follows',
    sql: `
      CREATE TABLE follows (
        follower_id BIGINT      NOT NULL,
        followed_id BIGINT      NOT NULL,
        created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
        PRIMARY KEY (follower_id, followed_id),
        CONSTRAINT follows_not_self CHECK (follower_id <> followed_id)
      );
      CREATE INDEX follows_followed_idx ON follows (followed_id);
    `,
  },
  {
    id: '002_weekly_recommendations',
    sql: `
      CREATE TABLE weekly_recommendations (
        id              BIGSERIAL   PRIMARY KEY,
        user_id         BIGINT      NOT NULL,
        deezer_album_id BIGINT      NOT NULL,
        title           TEXT        NOT NULL,
        artist          TEXT        NOT NULL,
        cover_url       TEXT,
        note            TEXT,
        week_start      DATE        NOT NULL,
        created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT one_recommendation_per_week UNIQUE (user_id, week_start)
      );
      CREATE INDEX weekly_recommendations_week_idx ON weekly_recommendations (week_start);
    `,
  },
];

export async function migrate(): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id         TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);

  const { rows } = await pool.query<{ id: string }>('SELECT id FROM schema_migrations');
  const applied = new Set(rows.map((r) => r.id));

  for (const migration of migrations) {
    if (applied.has(migration.id)) continue;

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(migration.sql);
      await client.query('INSERT INTO schema_migrations (id) VALUES ($1)', [migration.id]);
      await client.query('COMMIT');
      console.log(`[ms-social] migration aplicada: ${migration.id}`);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }
}
