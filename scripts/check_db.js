import 'dotenv/config';
import pg from 'pg';

const { Pool } = pg;

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
});

async function checkDatabase() {
    try {
        console.log('Checking database...');

        const tokens = await pool.query('SELECT * FROM tokens');
        console.log(`Found ${tokens.rows.length} tokens:`);
        console.log(tokens.rows);

        const factories = await pool.query('SELECT * FROM factories');
        console.log(`Found ${factories.rows.length} factories:`);
        console.log(factories.rows);

    } catch (error) {
        console.error('Error checking database:', error);
    } finally {
        await pool.end();
    }
}

checkDatabase();
