import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useWallet } from '../contexts/WalletContext';
import { useNetwork } from '../contexts/NetworkContext';
import { useCurrentAccount } from '@mysten/dapp-kit';
import { fetchTokens } from '../lib/api';

const Token = () => {
  const navigate = useNavigate();
  const { network } = useNetwork();

  // EVM Wallet
  const { account: evmAccount, chainId, chainName, isConnected: isEvmConnected, shortAddress: evmShortAddress } = useWallet();

  // SUI Wallet
  const suiAccount = useCurrentAccount();
  const isSuiConnected = !!suiAccount;
  const suiShortAddress = suiAccount ? `${suiAccount.address.slice(0, 6)}...${suiAccount.address.slice(-4)}` : '';

  // Active Context
  const account = network === 'EVM' ? evmAccount : suiAccount?.address;
  const isConnected = network === 'EVM' ? isEvmConnected : isSuiConnected;
  const shortAddress = network === 'EVM' ? evmShortAddress : suiShortAddress;

  const [tokens, setTokens] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [filterChain, setFilterChain] = useState('all');
  const [copiedToken, setCopiedToken] = useState(null);

  const handleCopy = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedToken(id);
    setTimeout(() => setCopiedToken(null), 1000);
  };

  useEffect(() => {
    if (!account) {
      setTokens([]);
      return;
    }
    setLoading(true);
    fetchTokens(account, filterChain === 'all' ? undefined : filterChain)
      .then(data => {
        // Filter out tokens that don't belong to the active network
        const filtered = data.filter(t => network === 'EVM' ? t.chain_id !== 101 : t.chain_id === 101);
        setTokens(filtered);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [account, filterChain, network]);

  const filtered = tokens.filter((t) => {
    if (!search) return true;
    const s = search.toLowerCase();
    return t.token_name.toLowerCase().includes(s) || t.token_symbol.toLowerCase().includes(s) || t.token_address.toLowerCase().includes(s);
  });

  const uniqueChains = [...new Set(tokens.map((t) => t.chain_id))];

  const getGradient = (symbol) => {
    const gradients = [
      'from-blue-600 to-indigo-600', 'from-pink-600 to-rose-600', 'from-yellow-500 to-amber-600',
      'from-green-500 to-emerald-600', 'from-purple-500 to-violet-600', 'from-cyan-500 to-blue-600',
    ];
    let hash = 0;
    for (let i = 0; i < symbol.length; i++) hash = symbol.charCodeAt(i) + ((hash << 5) - hash);
    return gradients[Math.abs(hash) % gradients.length];
  };

  if (!isConnected) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6">
        <span className="material-symbols-outlined text-6xl text-gray-300 dark:text-gray-600">account_balance_wallet</span>
        <h3 className="text-xl font-bold text-gray-900 dark:text-white">Connect Your Wallet</h3>
        <p className="text-gray-500 dark:text-text-muted">Connect your wallet to view your deployed tokens.</p>
        <appkit-button size="md" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h2 className="text-4xl md:text-5xl font-bold tracking-tight text-gray-900 dark:text-white">My Token Inventory</h2>
          <p className="text-lg text-gray-600 dark:text-text-muted">Manage your deployed assets across all networks</p>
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
          <p className="text-3xl font-bold text-gray-900 dark:text-white">{tokens.length}</p>
        </div>
        <div className="bg-white dark:bg-[#1a1122] border border-gray-200 dark:border-border-dark rounded-xl p-6 relative overflow-hidden group">
          <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <span className="material-symbols-outlined text-6xl text-blue-500">hub</span>
          </div>
          <p className="text-slate-400 text-sm font-medium mb-1">Active Networks</p>
          <p className="text-3xl font-bold text-gray-900 dark:text-white">{uniqueChains.length}</p>
        </div>
        <div className="bg-white dark:bg-[#1a1122] border border-gray-200 dark:border-border-dark rounded-xl p-6 relative overflow-hidden group">
          <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <span className="material-symbols-outlined text-6xl text-yellow-500">account_balance_wallet</span>
          </div>
          <p className="text-slate-400 text-sm font-medium mb-1">Connected Wallet</p>
          <p className="text-lg font-bold text-gray-900 dark:text-white font-mono">{shortAddress || 'Not Connected'}</p>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-96 group">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-primary transition-colors">
            <span className="material-symbols-outlined">search</span>
          </span>
          <input
            className="w-full bg-white dark:bg-[#1a1122] border border-gray-200 dark:border-border-dark rounded-lg py-3 pl-10 pr-4 text-gray-900 dark:text-white placeholder-slate-500 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
            placeholder="Search by name or address..." type="text" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="flex gap-3 w-full md:w-auto overflow-x-auto pb-2 md:pb-0">
          <button onClick={() => setFilterChain('all')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap ${filterChain === 'all' ? 'bg-primary/20 text-primary border border-primary/30' : 'bg-gray-100 dark:bg-surface-dark border border-gray-200 dark:border-border-dark text-gray-600 dark:text-gray-400'
              }`}>
            All Tokens
          </button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-20">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-500 dark:text-text-muted">Loading tokens...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20">
          <span className="material-symbols-outlined text-6xl text-gray-300 dark:text-gray-600 mb-4 block">token</span>
          <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">No Tokens Found</h3>
          <p className="text-gray-500 dark:text-text-muted mb-6">{search ? 'No tokens match your search.' : 'You haven\'t deployed any tokens yet.'}</p>
          <Link to="/deploy" className="px-6 py-3 bg-primary hover:bg-primary-hover text-white rounded-lg font-bold transition-all inline-block">
            Create Your First Token
          </Link>
        </div>
      ) : (
        <div className="bg-white dark:bg-[#1a1122] border border-gray-200 dark:border-border-dark rounded-xl overflow-hidden shadow-xl shadow-black/5 dark:shadow-black/20">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 dark:bg-surface-dark border-b border-gray-200 dark:border-border-dark text-xs uppercase tracking-wider text-slate-400 font-semibold">
                  <th className="px-6 py-4">Asset Name</th>
                  <th className="px-6 py-4">Network</th>
                  <th className="px-6 py-4">Address</th>
                  <th className="px-6 py-4 text-right">Total Supply</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-border-dark">
                {filtered.map((token) => (
                  <tr key={`${token.token_address}-${token.chain_id}`} className="group hover:bg-gray-50 dark:hover:bg-white/[0.02] transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${getGradient(token.token_symbol)} flex items-center justify-center text-white font-bold text-xs shadow-inner border border-white/10`}>
                          {token.token_symbol.slice(0, 4)}
                        </div>
                        <div>
                          <div className="font-bold text-gray-900 dark:text-white text-base">{token.token_name}</div>
                          <div className="text-xs text-slate-500">{token.token_symbol}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-purple-500/10 text-purple-600 dark:text-purple-300 border border-purple-500/20">
                        <span className="w-1.5 h-1.5 rounded-full bg-purple-400"></span>
                        {token.chain_name || `Chain ${token.chain_id}`}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-slate-400 group-hover:text-gray-900 dark:group-hover:text-white transition-colors cursor-pointer"
                        onClick={() => handleCopy(token.token_address, token.token_address)} title="Copy Address">
                        <span className="font-mono text-sm">{token.token_address.slice(0, 6)}...{token.token_address.slice(-4)}</span>
                        <span className={`material-symbols-outlined text-sm transition-opacity ${copiedToken === token.token_address ? 'opacity-100 text-green-500' : 'opacity-0 group-hover:opacity-100 text-primary'}`}>
                          {copiedToken === token.token_address ? 'check' : 'content_copy'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right text-gray-700 dark:text-slate-300 font-mono">
                      {Number(token.total_supply).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button onClick={() => navigate(`/manage/${token.token_address}?chainId=${token.chain_id}`)}
                        className="text-sm font-medium text-slate-400 hover:text-primary transition-colors px-3 py-1.5 hover:bg-primary/10 rounded-lg">
                        Manage
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default Token;
