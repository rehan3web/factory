import 'dotenv/config';
import pg from 'pg';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const { Pool } = pg;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function runMigration() {
    console.log('Starting database optimization migration...');

    if (!process.env.DATABASE_URL) {
        console.error('DATABASE_URL environment variable is not set!');
        process.exit(1);
    }

    const pool = new Pool({
        connectionString: process.env.DATABASE_URL,
    });

    try {
        const sqlPath = path.join(__dirname, 'add_indexes.sql');
        const sql = fs.readFileSync(sqlPath, 'utf8');

        console.log('Executing SQL commands...');
        await pool.query(sql);

        console.log('SUCCESS: Database indexes successfully applied.');
    } catch (err) {
        console.error('ERROR during migration:', err);
        process.exit(1);
    } finally {
        await pool.end();
    }
}

runMigration();
