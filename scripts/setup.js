import 'dotenv/config';
import pg from 'pg';

const { Pool } = pg;

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
});

async function setupDatabase() {
    try {
        console.log('🚀 Starting complete database setup...');

        // 1. Create tokens table
        console.log('📝 Creating tokens table...');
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
        console.log('✅ Created tokens table');

        // 2. Create factories table
        console.log('📝 Creating factories table...');
        await pool.query(`
            CREATE TABLE IF NOT EXISTS factories (
                id SERIAL PRIMARY KEY,
                chain_id INTEGER NOT NULL UNIQUE,
                factory_address TEXT NOT NULL,
                deployer_address TEXT NOT NULL,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
            );
        `);
        console.log('✅ Created factories table');

        // 3. Create indexes for ultra-fast performance
        console.log('⚡ Creating database indexes for performance...');
        await pool.query(`
            -- Case-insensitive index on wallet_address
            CREATE INDEX IF NOT EXISTS idx_tokens_wallet_address_lower ON tokens (LOWER(wallet_address));

            -- Case-insensitive index on token_address
            CREATE INDEX IF NOT EXISTS idx_tokens_token_address_lower ON tokens (LOWER(token_address));

            -- Index on chain_id
            CREATE INDEX IF NOT EXISTS idx_tokens_chain_id ON tokens (chain_id);

            -- Index on created_at DESC for recent tokens
            CREATE INDEX IF NOT EXISTS idx_tokens_created_at_desc ON tokens (created_at DESC);

            -- Composite index for dashboard queries
            CREATE INDEX IF NOT EXISTS idx_tokens_wallet_lower_created_at ON tokens (LOWER(wallet_address), created_at DESC);
        `);
        console.log('✅ Created database indexes');

        console.log('🎉 Database setup and optimization successfully completed!');
    } catch (error) {
        console.error('❌ Error during database setup:', error);
        process.exit(1);
    } finally {
        await pool.end();
    }
}

setupDatabase();
