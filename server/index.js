import 'dotenv/config';
import express from 'express';
import pg from 'pg';
import cors from 'cors';

const { Pool } = pg;

const app = express();
app.use(cors());
app.use(express.json());

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const initDb = async () => {
  try {
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_tokens_wallet_address_lower ON tokens (LOWER(wallet_address));
      CREATE INDEX IF NOT EXISTS idx_tokens_token_address_lower ON tokens (LOWER(token_address));
      CREATE INDEX IF NOT EXISTS idx_tokens_chain_id ON tokens (chain_id);
      CREATE INDEX IF NOT EXISTS idx_tokens_created_at_desc ON tokens (created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_tokens_wallet_lower_created_at ON tokens (LOWER(wallet_address), created_at DESC);
    `);
    console.log('Database optimization: Indexes successfully applied/verified.');
  } catch (error) {
    console.error('Error creating database indexes:', error);
  }
};

initDb();

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.get('/api/tokens', async (req, res) => {
  try {
    const { wallet, chainId } = req.query;
    let query = 'SELECT * FROM tokens';
    const params = [];
    const conditions = [];

    if (wallet) {
      conditions.push(`LOWER(wallet_address) = LOWER($${params.length + 1})`);
      params.push(wallet);
    }
    if (chainId) {
      conditions.push(`chain_id = $${params.length + 1}`);
      params.push(parseInt(chainId));
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }

    query += ' ORDER BY created_at DESC';

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching tokens:', error);
    res.status(500).json({ error: 'Failed to fetch tokens' });
  }
});

app.get('/api/tokens/:address', async (req, res) => {
  try {
    const { address } = req.params;
    const { chainId } = req.query;

    let query = 'SELECT * FROM tokens WHERE LOWER(token_address) = LOWER($1)';
    const params = [address];

    if (chainId) {
      query += ' AND chain_id = $2';
      params.push(parseInt(chainId));
    }

    const result = await pool.query(query, params);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Token not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching token:', error);
    res.status(500).json({ error: 'Failed to fetch token' });
  }
});

app.post('/api/tokens', async (req, res) => {
  try {
    const {
      walletAddress,
      tokenAddress,
      tokenName,
      tokenSymbol,
      totalSupply,
      chainId,
      chainName,
      ownerAddress,
      burnEnabled,
      mintEnabled,
      ownershipTransferEnabled,
      pausableEnabled,
      txHash
    } = req.body;

    if (!walletAddress || !tokenAddress || !tokenName || !tokenSymbol || !totalSupply || !chainId) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const result = await pool.query(
      `INSERT INTO tokens (
        wallet_address, token_address, token_name, token_symbol,
        total_supply, chain_id, chain_name, owner_address,
        burn_enabled, mint_enabled, ownership_transfer_enabled,
        pausable_enabled, tx_hash
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      ON CONFLICT (token_address, chain_id) DO UPDATE SET
        owner_address = EXCLUDED.owner_address,
        updated_at = NOW()
      RETURNING *`,
      [
        walletAddress, tokenAddress, tokenName, tokenSymbol,
        totalSupply, chainId, chainName || 'Unknown',
        ownerAddress || walletAddress,
        burnEnabled || false, mintEnabled || false,
        ownershipTransferEnabled || false, pausableEnabled || false,
        txHash
      ]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error creating token:', error);
    res.status(500).json({ error: 'Failed to save token' });
  }
});

app.patch('/api/tokens/:address/owner', async (req, res) => {
  try {
    const { address } = req.params;
    const { newOwner, chainId } = req.body;

    if (!newOwner || !chainId) {
      return res.status(400).json({ error: 'Missing newOwner or chainId' });
    }

    const result = await pool.query(
      `UPDATE tokens SET owner_address = $1, updated_at = NOW()
       WHERE LOWER(token_address) = LOWER($2) AND chain_id = $3
       RETURNING *`,
      [newOwner, address, chainId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Token not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating owner:', error);
    res.status(500).json({ error: 'Failed to update owner' });
  }
});

app.get('/api/factory/:chainId', async (req, res) => {
  try {
    const { chainId } = req.params;
    const result = await pool.query(
      'SELECT * FROM factories WHERE chain_id = $1',
      [parseInt(chainId)]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'No factory on this chain' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching factory:', error);
    res.status(500).json({ error: 'Failed to fetch factory' });
  }
});

app.post('/api/factory', async (req, res) => {
  try {
    const { chainId, factoryAddress, deployerAddress } = req.body;
    if (!chainId || !factoryAddress || !deployerAddress) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    const result = await pool.query(
      `INSERT INTO factories (chain_id, factory_address, deployer_address)
       VALUES ($1, $2, $3)
       ON CONFLICT (chain_id) DO UPDATE SET
         factory_address = EXCLUDED.factory_address,
         deployer_address = EXCLUDED.deployer_address
       RETURNING *`,
      [parseInt(chainId), factoryAddress, deployerAddress]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error saving factory:', error);
    res.status(500).json({ error: 'Failed to save factory' });
  }
});

import { compileSuiContract } from './sui.js';

app.post('/api/sui/compile', async (req, res) => {
  try {
    const compiledData = await compileSuiContract(req.body);
    res.json(compiledData);
  } catch (error) {
    console.error('Error compiling SUI contract:', error);
    res.status(500).json({ error: error.message || 'Compilation failed' });
  }
});

const PORT = process.env.API_PORT || 3001;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Backend API running on port ${PORT}`);
});
