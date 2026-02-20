-- Indexes for faster token fetching and filtering
-- 1. Case-insensitive index on wallet_address to speed up fetching tokens for a specific user
CREATE INDEX IF NOT EXISTS idx_tokens_wallet_address_lower ON tokens (LOWER(wallet_address));

-- 2. Case-insensitive index on token_address to speed up looking up a specific token
CREATE INDEX IF NOT EXISTS idx_tokens_token_address_lower ON tokens (LOWER(token_address));

-- 3. Index on chain_id to speed up filtering by network
CREATE INDEX IF NOT EXISTS idx_tokens_chain_id ON tokens (chain_id);

-- 4. Index on created_at DESC to speed up fetching recent tokens (for the Recent Tokens list)
CREATE INDEX IF NOT EXISTS idx_tokens_created_at_desc ON tokens (created_at DESC);

-- 5. Optional composite index for common dashboard queries (wallet + created_at)
CREATE INDEX IF NOT EXISTS idx_tokens_wallet_lower_created_at ON tokens (LOWER(wallet_address), created_at DESC);
