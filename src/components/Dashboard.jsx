import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useWallet } from '../contexts/WalletContext';
import { useNetwork } from '../contexts/NetworkContext';
import { useCurrentAccount } from '@mysten/dapp-kit';
import { appKit } from '../config/appkit';
import { fetchTokens } from '../lib/api';

const Dashboard = () => {
  const navigate = useNavigate();
  const { network } = useNetwork();

  // EVM Wallet
  const { account: evmAccount, chainId, chainName, isConnected: isEvmConnected, shortAddress: evmShortAddress } = useWallet();
  const open = () => appKit.open();

  // SUI Wallet
  const suiAccount = useCurrentAccount();
  const isSuiConnected = !!suiAccount;
  const suiShortAddress = suiAccount ? `${suiAccount.address.slice(0, 6)}...${suiAccount.address.slice(-4)}` : '';

  // Active Context
  const account = network === 'EVM' ? evmAccount : suiAccount?.address;
  const isConnected = network === 'EVM' ? isEvmConnected : isSuiConnected;
  const shortAddress = network === 'EVM' ? evmShortAddress : suiShortAddress;
  const activeChainName = network === 'EVM' ? (chainName || 'Not Connected') : 'Sui Network';
  const activeChainId = network === 'EVM' ? (chainId || '--') : '101';

  const [tokens, setTokens] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copiedToken, setCopiedToken] = useState(null);
  const [copiedWallet, setCopiedWallet] = useState(false);

  const handleCopy = (text, type, id = null) => {
    navigator.clipboard.writeText(text);
    if (type === 'wallet') {
      setCopiedWallet(true);
      setTimeout(() => setCopiedWallet(false), 1000);
    } else if (type === 'token') {
      setCopiedToken(id);
      setTimeout(() => setCopiedToken(null), 1000);
    }
  };

  useEffect(() => {
    if (!account) {
      setTokens([]);
      return;
    }
    setLoading(true);
    setError('');
    fetchTokens(account)
      .then(data => {
        // Filter out tokens that don't belong to the active network
        const filtered = data.filter(t => network === 'EVM' ? t.chain_id !== 101 : t.chain_id === 101);
        setTokens(filtered);
      })
      .catch(err => setError(err.message || 'Failed to fetch tokens'))
      .finally(() => setLoading(false));
  }, [account, network]);

  const uniqueChains = [...new Set(tokens.map((t) => t.chain_id))];
  const totalSupply = tokens.reduce((sum, t) => sum + Number(t.total_supply || 0), 0);

  const recentTokens = [...tokens].slice(0, 5);

  const getGradient = (symbol) => {
    const gradients = [
      'from-blue-600 to-indigo-600', 'from-pink-600 to-rose-600', 'from-yellow-500 to-amber-600',
      'from-green-500 to-emerald-600', 'from-purple-500 to-violet-600', 'from-cyan-500 to-blue-600',
    ];
    let hash = 0;
    for (let i = 0; i < (symbol || '').length; i++) hash = symbol.charCodeAt(i) + ((hash << 5) - hash);
    return gradients[Math.abs(hash) % gradients.length];
  };

  const formatSupply = (num) => {
    if (num >= 1e9) return (num / 1e9).toFixed(2) + 'B';
    if (num >= 1e6) return (num / 1e6).toFixed(2) + 'M';
    if (num >= 1e3) return (num / 1e3).toFixed(2) + 'K';
    return num.toLocaleString();
  };

  if (!isConnected) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-8">
        <div className="text-center">
          <div className="w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6">
            <span className="material-symbols-outlined text-primary text-5xl">rocket_launch</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-gray-900 dark:text-white mb-3">Welcome to TokenForge</h1>
          <p className="text-lg text-gray-500 dark:text-text-muted max-w-lg mx-auto">
            Create, deploy, and manage ERC20 tokens on any EVM chain. Connect your wallet to get started.
          </p>
        </div>
        <div className="flex flex-col items-center gap-4">
          <button
            onClick={() => open()}
            className="flex items-center gap-2 px-8 py-3 bg-primary hover:bg-primary-hover text-white rounded-lg font-bold text-lg transition-all shadow-lg shadow-primary/25 hover:shadow-primary/40"
          >
            <span className="material-symbols-outlined">account_balance_wallet</span>
            Connect Wallet
          </button>
          <p className="text-sm text-gray-400 dark:text-text-muted">Supports 500+ wallets via WalletConnect</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h2 className="text-4xl md:text-5xl font-bold tracking-tight text-gray-900 dark:text-white">Dashboard</h2>
          <p className="text-lg text-gray-600 dark:text-text-muted">Overview of your deployed tokens and activity.</p>
          {error && (
            <div className="p-4 bg-red-100 text-red-700 rounded-lg mt-4 border border-red-200">
              <p className="font-bold">Error loading tokens:</p>
              <p>{error}</p>
              <p className="text-xs mt-1">Account: {account}</p>
            </div>
          )}
        </div>
        <Link to="/deploy"
          className="flex items-center gap-2 bg-primary hover:bg-primary-hover text-white px-6 py-3 rounded-lg font-bold text-sm transition-all shadow-lg shadow-primary/25 self-start md:self-auto">
          <span className="material-symbols-outlined text-[20px]">add</span>
          Create Token
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-[#1a1122] border border-gray-200 dark:border-border-dark rounded-xl p-6 relative overflow-hidden group">
          <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <span className="material-symbols-outlined text-6xl text-primary">token</span>
          </div>
          <p className="text-slate-400 text-sm font-medium mb-1">Total Tokens Deployed</p>
          <p className="text-3xl font-bold text-gray-900 dark:text-white">{loading ? '...' : tokens.length}</p>
          <div className="mt-4 flex items-center gap-2 text-xs text-gray-400 dark:text-slate-500">
            <span className="material-symbols-outlined text-sm">deployed_code</span>
            <span>Across all networks</span>
          </div>
        </div>

        <div className="bg-white dark:bg-[#1a1122] border border-gray-200 dark:border-border-dark rounded-xl p-6 relative overflow-hidden group">
          <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <span className="material-symbols-outlined text-6xl text-blue-500">hub</span>
          </div>
          <p className="text-slate-400 text-sm font-medium mb-1">Active Networks</p>
          <p className="text-3xl font-bold text-gray-900 dark:text-white">{loading ? '...' : uniqueChains.length}</p>
          <div className="mt-4 flex items-center gap-2 text-xs text-gray-400 dark:text-slate-500">
            <span>{uniqueChains.length > 0 ? uniqueChains.map(c => {
              const names = { 1: 'Ethereum', 56: 'BSC', 137: 'Polygon', 42161: 'Arbitrum', 10: 'Optimism', 8453: 'Base' };
              return names[c] || `Chain ${c}`;
            }).join(', ') : 'No networks yet'}</span>
          </div>
        </div>

        <div className="bg-white dark:bg-[#1a1122] border border-gray-200 dark:border-border-dark rounded-xl p-6 relative overflow-hidden group">
          <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <span className="material-symbols-outlined text-6xl text-yellow-500">account_balance_wallet</span>
          </div>
          <p className="text-slate-400 text-sm font-medium mb-1">Total Supply Minted</p>
          <p className="text-3xl font-bold text-gray-900 dark:text-white">{loading ? '...' : formatSupply(totalSupply)}</p>
          <div className="mt-4 w-full bg-gray-200 dark:bg-surface-dark rounded-full h-1.5 overflow-hidden">
            <div className="bg-gradient-to-r from-primary to-pink-500 h-full rounded-full transition-all duration-500" style={{ width: tokens.length > 0 ? '70%' : '0%' }}></div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="bg-white dark:bg-[#1a1122] border border-gray-200 dark:border-border-dark rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 dark:border-border-dark">
            <h3 className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">add_circle</span>
              Quick Actions
            </h3>
          </div>
          <div className="p-4 space-y-3">
            <Link to="/deploy"
              className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-white/5 transition-colors group">
              <div className="p-2 rounded-lg bg-primary/10 text-primary">
                <span className="material-symbols-outlined text-[20px]">add_circle</span>
              </div>
              <div>
                <p className="text-sm font-bold text-gray-900 dark:text-white group-hover:text-primary transition-colors">Create New Token</p>
                <p className="text-xs text-gray-500 dark:text-text-muted">Deploy an ERC20 contract</p>
              </div>
            </Link>
            <Link to="/tokens"
              className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-white/5 transition-colors group">
              <div className="p-2 rounded-lg bg-blue-500/10 text-blue-500">
                <span className="material-symbols-outlined text-[20px]">list</span>
              </div>
              <div>
                <p className="text-sm font-bold text-gray-900 dark:text-white group-hover:text-blue-500 transition-colors">View All Tokens</p>
                <p className="text-xs text-gray-500 dark:text-text-muted">Manage your inventory</p>
              </div>
            </Link>
          </div>
        </div>

        <div className="bg-white dark:bg-[#1a1122] border border-gray-200 dark:border-border-dark rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 dark:border-border-dark">
            <h3 className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <span className="material-symbols-outlined text-blue-500 text-[20px]">account_balance_wallet</span>
              Wallet Info
            </h3>
          </div>
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-500 dark:text-gray-400">Address</span>
              <div className="flex items-center gap-2">
                <span className="text-sm font-mono font-bold text-gray-900 dark:text-white">{shortAddress}</span>
                <button
                  onClick={() => handleCopy(account, 'wallet')}
                  className="text-gray-400 hover:text-primary transition-colors flex items-center"
                  title="Copy Address"
                >
                  <span className="material-symbols-outlined text-[16px]">
                    {copiedWallet ? 'check' : 'content_copy'}
                  </span>
                </button>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-500 dark:text-gray-400">Network</span>
              <span className="text-sm font-bold text-gray-900 dark:text-white">{activeChainName}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-500 dark:text-gray-400">Chain ID</span>
              <span className="text-sm font-bold text-gray-900 dark:text-white">{activeChainId}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-500 dark:text-gray-400">Tokens</span>
              <span className="text-sm font-bold text-gray-900 dark:text-white">{tokens.length}</span>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-primary/10 to-blue-500/10 border border-primary/20 dark:border-primary/30 rounded-xl p-8 flex flex-col justify-center">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 rounded-lg bg-primary/20 text-primary">
              <span className="material-symbols-outlined text-[24px]">info</span>
            </div>
            <h3 className="font-bold text-lg text-gray-900 dark:text-white">Supported Networks</h3>
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
            Deploy tokens on Ethereum, BSC, Polygon, Arbitrum, Optimism, Avalanche, Base and more EVM-compatible chains.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            {['ETH', 'BSC', 'POLYGON', 'ARB', 'OP', 'BASE'].map(n => (
              <span key={n} className="px-2 py-1 rounded-md bg-white/50 dark:bg-black/20 text-[10px] font-black tracking-wider text-gray-500 dark:text-gray-400 border border-black/5 dark:border-white/5">
                {n}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-[#1a1122] border border-gray-200 dark:border-border-dark rounded-xl overflow-hidden shadow-xl shadow-black/5 dark:shadow-black/20">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-border-dark">
          <h3 className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[20px]">token</span>
            Recent Tokens
          </h3>
          <Link to="/tokens" className="text-xs text-primary font-bold hover:underline">View All</Link>
        </div>

        {loading ? (
          <div className="p-12 text-center">
            <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
            <p className="text-sm text-gray-500 dark:text-text-muted">Loading tokens...</p>
          </div>
        ) : recentTokens.length === 0 ? (
          <div className="p-12 text-center">
            <span className="material-symbols-outlined text-5xl text-gray-300 dark:text-gray-600 mb-3 block">token</span>
            <h4 className="text-base font-bold text-gray-900 dark:text-white mb-1">No tokens yet</h4>
            <p className="text-sm text-gray-500 dark:text-text-muted mb-4">Deploy your first token to see it here.</p>
            <Link to="/deploy" className="text-sm text-primary font-bold hover:underline">Create Token</Link>
          </div>
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-border-dark">
            {recentTokens.map((token) => (
              <div key={`${token.token_address}-${token.chain_id}`}
                className="flex items-center justify-between px-6 py-4 hover:bg-gray-50 dark:hover:bg-white/[0.02] transition-colors cursor-pointer group"
                onClick={() => navigate(`/manage/${token.token_address}?chainId=${token.chain_id}`)}>
                <div className="flex items-center gap-4">
                  <div className={`w-12 h-12 rounded-full bg-gradient-to-br ${getGradient(token.token_symbol)} flex items-center justify-center text-white font-black text-sm shadow-inner border border-white/10 group-hover:scale-110 transition-transform`}>
                    {token.token_symbol.slice(0, 4)}
                  </div>
                  <div>
                    <div className="font-bold text-gray-900 dark:text-white text-base">{token.token_name}</div>
                    <div className="flex items-center gap-2">
                      <div className="text-sm text-slate-500 font-medium">{token.token_symbol}</div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCopy(token.token_address, 'token', token.token_address);
                        }}
                        className="text-gray-400 hover:text-primary transition-colors"
                        title="Copy Address"
                      >
                        <span className="material-symbols-outlined text-[16px]">
                          {copiedToken === token.token_address ? 'check' : 'content_copy'}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-8">
                  <div className="hidden sm:flex flex-col items-end">
                    <span className="text-xs text-slate-400 uppercase tracking-widest font-bold mb-1">Total Supply</span>
                    <span className="font-mono text-sm font-bold text-gray-900 dark:text-slate-300">
                      {Number(token.total_supply).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex flex-col items-end min-w-[120px]">
                    <span className="text-xs text-slate-400 uppercase tracking-widest font-bold mb-1">Network</span>
                    <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-black bg-primary/10 text-primary border border-primary/20">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse"></span>
                      {token.chain_name || `Chain ${token.chain_id}`}
                    </span>
                  </div>
                  <span className="material-symbols-outlined text-gray-400 group-hover:text-primary group-hover:translate-x-1 transition-all">
                    arrow_forward
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
