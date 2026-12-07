
const { Pool } = require('pg');


const pool = new Pool({ connectionString: process.env.DATABASE_URL });


async function main() {
  try {

    const result = await pool.query('SELECT COUNT(*) AS total FROM games');
    console.log('✅ Підключення працює! Ігор у базі:', result.rows[0].total);

    const top = await pool.query(
      'SELECT title, rating FROM games ORDER BY rating DESC LIMIT $1',
      [3]
    );
    console.log('🏆 Топ-3 ігор:');
    console.table(top.rows);
  } catch (err) {
    console.error('❌ Помилка підключення:', err.message);
  } finally {
    await pool.end();
  }
}

main();