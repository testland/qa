import pg from 'pg';

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

export async function findById(id) {
  const { rows } = await pool.query('select * from invoices where id = $1', [id]);
  return rows[0] ?? null;
}

export async function update(id, fields) {
  await pool.query('update invoices set pdf_url = $2 where id = $1', [id, fields.pdfUrl]);
}
