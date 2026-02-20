import 'dotenv/config';
import pg from 'pg';

const { Pool } = pg;

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
});

async function setupDatabase() {
    try {
        console.log('Creating tables...');

        // Create tokens table
        await pool.query(`
      CREATE TABLE IF NOT EXISTS tokens (
        id SERIAL PRIMARY KEY,
        wallet_address TEXT NOT NULL,
        token_address TEXT NOT NULL,
        token_name TEXT NOT NULL,
        token_symbol TEXT NOT NULL,
        total_supply TEXT NOT NULL,
        chain_id INTEGER NOT NULL,
        chain_name TEXT NOT NULL,
        owner_address TEXT,
        burn_enabled BOOLEAN DEFAULT FALSE,
        mint_enabled BOOLEAN DEFAULT FALSE,
        ownership_transfer_enabled BOOLEAN DEFAULT FALSE,
        pausable_enabled BOOLEAN DEFAULT FALSE,
        tx_hash TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(token_address, chain_id)
      );
    `);
        console.log('Created tokens table');

        // Create factories table
        await pool.query(`
      CREATE TABLE IF NOT EXISTS factories (
        id SERIAL PRIMARY KEY,
        chain_id INTEGER NOT NULL UNIQUE,
        factory_address TEXT NOT NULL,
        deployer_address TEXT NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);
        console.log('Created factories table');

        console.log('Database setup completed successfully');
    } catch (error) {
        console.error('Error setting up database:', error);
    } finally {
        await pool.end();
    }
}

setupDatabase();
