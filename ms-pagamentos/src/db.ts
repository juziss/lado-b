import pg from 'pg';
import { config } from './config.js';

// BIGINT como number e NUMERIC (valores em reais) como number.
pg.types.setTypeParser(20, (v) => Number(v));
pg.types.setTypeParser(1700, (v) => Number(v));

export const pool = new pg.Pool({
  connectionString: config.databaseUrl,
  max: config.databasePoolMax,
  ssl: config.databaseSsl ? { rejectUnauthorized: false } : undefined,
});

/**
 * Banco por serviço: as tabelas do ms-pagamentos ficam no schema "pagamentos".
 * Pode ser o mesmo servidor Postgres do ms-social (local ou Supabase), mas nenhum
 * serviço lê as tabelas do outro. Schemas fora de "public" não são expostos pela
 * API REST automática do Supabase.
 */
const migrations: { id: string; sql: string }[] = [
  {
    id: '001_clientes',
    sql: `
      CREATE TABLE pagamentos.clientes (
        user_id           BIGINT      PRIMARY KEY,
        asaas_customer_id TEXT        NOT NULL UNIQUE,
        cpf_cnpj          TEXT        NOT NULL,
        created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
      );
    `,
  },
  {
    id: '002_doacoes',
    sql: `
      CREATE TABLE pagamentos.doacoes (
        id                 BIGSERIAL     PRIMARY KEY,
        user_id            BIGINT        NOT NULL,
        asaas_payment_id   TEXT          NOT NULL UNIQUE,
        valor              NUMERIC(10,2) NOT NULL CHECK (valor > 0),
        mensagem           TEXT,
        status             TEXT          NOT NULL,
        invoice_url        TEXT,
        pix_payload        TEXT,
        pix_qrcode_base64  TEXT,
        pix_expira_em      TEXT,
        pago_em            TIMESTAMPTZ,
        created_at         TIMESTAMPTZ   NOT NULL DEFAULT now(),
        updated_at         TIMESTAMPTZ   NOT NULL DEFAULT now()
      );
      CREATE INDEX doacoes_user_idx ON pagamentos.doacoes (user_id, created_at DESC);
    `,
  },
  {
    // Cada evento do Asaas tem um id (evt_...). Guardar evita processar o mesmo duas vezes
    // (o Asaas entrega "pelo menos uma vez" e reenvia em caso de falha).
    id: '003_webhook_eventos',
    sql: `
      CREATE TABLE pagamentos.webhook_eventos (
        id               TEXT        PRIMARY KEY,
        evento           TEXT        NOT NULL,
        asaas_payment_id TEXT,
        payload          JSONB       NOT NULL,
        recebido_em      TIMESTAMPTZ NOT NULL DEFAULT now()
      );
    `,
  },
  {
    id: '004_forma_pagamento',
    sql: `
      ALTER TABLE pagamentos.doacoes
        ADD COLUMN forma_pagamento TEXT NOT NULL DEFAULT 'PIX'
        CHECK (forma_pagamento IN ('PIX', 'CREDIT_CARD'));
    `,
  },
];

export async function migrate(): Promise<void> {
  await pool.query('CREATE SCHEMA IF NOT EXISTS pagamentos');
  await pool.query(`
    CREATE TABLE IF NOT EXISTS pagamentos.schema_migrations (
      id         TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);

  const { rows } = await pool.query<{ id: string }>('SELECT id FROM pagamentos.schema_migrations');
  const applied = new Set(rows.map((r) => r.id));

  for (const migration of migrations) {
    if (applied.has(migration.id)) continue;

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(migration.sql);
      await client.query('INSERT INTO pagamentos.schema_migrations (id) VALUES ($1)', [migration.id]);
      await client.query('COMMIT');
      console.log(`[ms-pagamentos] migration aplicada: ${migration.id}`);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }
}
