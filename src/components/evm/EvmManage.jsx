import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { useWallet } from '../../contexts/WalletContext';
import { updateTokenOwner, fetchTokenByAddress } from '../../lib/api';
import {
    getTokenInfo, getBalance, transferTokens, approveTokens,
    transferFromTokens, burnTokens, mintTokens, transferOwnership,
    pauseToken, unpauseToken,
} from '../../lib/contracts';

const EvmManage = () => {
    const { tokenAddress } = useParams();
    const [searchParams] = useSearchParams();
    const { account, chainId, chainName, signer, provider, isConnected, shortAddress } = useWallet();

    const [tokenInfo, setTokenInfo] = useState(null);
    const [balance, setBalance] = useState('0');
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('transfer');
    const [txStatus, setTxStatus] = useState('');
    const [txError, setTxError] = useState('');
    const [copied, setCopied] = useState(false);

    const handleCopy = (text) => {
        navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1000);
    };

    const [transferTo, setTransferTo] = useState('');
    const [transferAmount, setTransferAmount] = useState('');
    const [approveSpender, setApproveSpender] = useState('');
    const [approveAmount, setApproveAmount] = useState('');
    const [approveUnlimited, setApproveUnlimited] = useState(false);
    const [transferFromAddr, setTransferFromAddr] = useState('');
    const [transferFromTo, setTransferFromTo] = useState('');
    const [transferFromAmount, setTransferFromAmount] = useState('');
    const [burnAmount, setBurnAmount] = useState('');
    const [mintTo, setMintTo] = useState('');
    const [mintAmount, setMintAmount] = useState('');
    const [newOwner, setNewOwner] = useState('');

    const loadTokenData = useCallback(async () => {
        if (!provider || !tokenAddress) return;
        setLoading(true);
        try {
            const info = await getTokenInfo(tokenAddress, provider);
            setTokenInfo(info);
            if (account) {
                const bal = await getBalance(tokenAddress, account, provider);
                setBalance(bal);
            }
        } catch (err) {
            console.error('Error loading token:', err);
        } finally {
            setLoading(false);
        }
    }, [provider, tokenAddress, account]);

    useEffect(() => {
        loadTokenData();
    }, [loadTokenData]);

    const executeTx = async (action) => {
        setTxStatus('pending');
        setTxError('');
        try {
            await action();
            setTxStatus('success');
            await loadTokenData();
            setTimeout(() => setTxStatus(''), 3000);
        } catch (err) {
            console.error('Transaction failed:', err);
            setTxError(err.reason || err.message || 'Transaction failed');
            setTxStatus('error');
        }
    };

    const handleTransfer = () => executeTx(async () => {
        await transferTokens(tokenAddress, signer, transferTo, transferAmount);
        setTransferTo(''); setTransferAmount('');
    });

    const handleApprove = () => executeTx(async () => {
        const amount = approveUnlimited ? 'unlimited' : approveAmount;
        await approveTokens(tokenAddress, signer, approveSpender, amount);
        setApproveSpender(''); setApproveAmount(''); setApproveUnlimited(false);
    });

    const handleTransferFrom = () => executeTx(async () => {
        await transferFromTokens(tokenAddress, signer, transferFromAddr, transferFromTo, transferFromAmount);
        setTransferFromAddr(''); setTransferFromTo(''); setTransferFromAmount('');
    });

    const handleBurn = () => executeTx(async () => {
        await burnTokens(tokenAddress, signer, burnAmount);
        setBurnAmount('');
    });

    const handleMint = () => executeTx(async () => {
        await mintTokens(tokenAddress, signer, mintTo, mintAmount);
        setMintTo(''); setMintAmount('');
    });

    const handleTransferOwnership = () => executeTx(async () => {
        await transferOwnership(tokenAddress, signer, newOwner);
        try { await updateTokenOwner(tokenAddress, newOwner, chainId); } catch { }
        setNewOwner('');
    });

    const handlePause = () => executeTx(() => pauseToken(tokenAddress, signer));
    const handleUnpause = () => executeTx(() => unpauseToken(tokenAddress, signer));

    const isOwner = tokenInfo && account && tokenInfo.owner.toLowerCase() === account.toLowerCase();
    const inputClass = "w-full bg-gray-50 dark:bg-[#1a1122] border border-gray-300 dark:border-[#362348] rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all font-mono text-gray-900 dark:text-white";

    const tabs = [
        { id: 'transfer', label: 'Transfer' },
        { id: 'approve', label: 'Approve' },
        { id: 'transferFrom', label: 'Transfer From' },
        { id: 'mintburn', label: 'Mint / Burn' },
    ];

    if (!isConnected) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6">
                <span className="material-symbols-outlined text-6xl text-gray-300 dark:text-gray-600">account_balance_wallet</span>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">Connect Your Wallet</h3>
                <p className="text-gray-500 mb-4">Connect your wallet to manage this token.</p>
                <appkit-button size="md" />
            </div>
        );
    }

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-8">
            {txStatus && (
                <div className={`p-4 rounded-lg flex items-center gap-3 ${txStatus === 'pending' ? 'bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800' :
                    txStatus === 'success' ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800' :
                        'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800'
                    }`}>
                    {txStatus === 'pending' && <div className="w-5 h-5 border-2 border-yellow-500 border-t-transparent rounded-full animate-spin"></div>}
                    {txStatus === 'success' && <span className="material-symbols-outlined text-green-500">check_circle</span>}
                    {txStatus === 'error' && <span className="material-symbols-outlined text-red-500">error</span>}
                    <span className={`text-sm font-medium ${txStatus === 'pending' ? 'text-yellow-700 dark:text-yellow-400' :
                        txStatus === 'success' ? 'text-green-700 dark:text-green-400' :
                            'text-red-700 dark:text-red-400'
                        }`}>
                        {txStatus === 'pending' ? 'Transaction pending... Please confirm in your wallet.' :
                            txStatus === 'success' ? 'Transaction successful!' :
                                `Transaction failed: ${txError}`}
                    </span>
                </div>
            )}

            {tokenInfo && (
                <>
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                        <div className="flex flex-col gap-1">
                            <div className="flex items-center gap-3 flex-wrap">
                                <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white">{tokenInfo.name} ({tokenInfo.symbol})</h1>
                                {tokenInfo.paused ? (
                                    <span className="px-2 py-0.5 rounded text-xs font-bold bg-red-500/10 text-red-500 border border-red-500/20">Paused</span>
                                ) : (
                                    <span className="px-2 py-0.5 rounded text-xs font-bold bg-green-500/10 text-green-500 border border-green-500/20">Active</span>
                                )}
                                <span className="px-2 py-0.5 rounded text-xs font-bold bg-primary/10 text-primary border border-primary/20">ERC20</span>
                            </div>
                            <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 text-sm flex-wrap">
                                <span className="material-symbols-outlined text-[16px]">deployed_code</span>
                                <span>Contract:</span>
                                <span className="font-mono text-gray-700 dark:text-gray-300">{tokenAddress.slice(0, 8)}...{tokenAddress.slice(-6)}</span>
                                <button onClick={() => handleCopy(tokenAddress)} className="hover:text-primary transition-colors" title="Copy Address">
                                    <span className={`material-symbols-outlined text-[16px] transition-all ${copied ? 'text-green-500' : ''}`}>
                                        {copied ? 'check' : 'content_copy'}
                                    </span>
                                </button>
                                <span className="mx-2">|</span>
                                <span className="text-primary font-medium">{chainName}</span>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="bg-white dark:bg-[#1a1122] rounded-xl p-6 border border-gray-200 dark:border-[#362348] shadow-sm relative overflow-hidden group">
                            <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                                <span className="material-symbols-outlined text-6xl text-primary">pie_chart</span>
                            </div>
                            <p className="text-gray-500 dark:text-gray-400 text-sm font-medium mb-1">Total Supply</p>
                            <p className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">{Number(tokenInfo.totalSupply).toLocaleString()} {tokenInfo.symbol}</p>
                        </div>
                        <div className="bg-white dark:bg-[#1a1122] rounded-xl p-6 border border-primary/30 dark:border-primary/40 shadow-sm relative overflow-hidden">
                            <div className="absolute right-0 top-0 p-4 opacity-10">
                                <span className="material-symbols-outlined text-6xl text-primary">account_balance_wallet</span>
                            </div>
                            <p className="text-gray-500 dark:text-gray-400 text-sm font-medium mb-1">Your Balance</p>
                            <p className="text-2xl font-bold tracking-tight text-primary">{Number(balance).toLocaleString()} {tokenInfo.symbol}</p>
                        </div>
                        <div className="bg-white dark:bg-[#1a1122] rounded-xl p-6 border border-gray-200 dark:border-[#362348] shadow-sm relative overflow-hidden group">
                            <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                                <span className="material-symbols-outlined text-6xl text-primary">groups</span>
                            </div>
                            <p className="text-gray-500 dark:text-gray-400 text-sm font-medium mb-1">Owner</p>
                            <p className="text-sm font-mono font-bold tracking-tight truncate text-gray-900 dark:text-white">{tokenInfo.owner.slice(0, 10)}...{tokenInfo.owner.slice(-8)}</p>
                            {isOwner && <span className="text-xs text-primary font-bold">You are the owner</span>}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        <div className="lg:col-span-2 space-y-6">
                            <div className="bg-white dark:bg-[#1a1122] rounded-xl border border-gray-200 dark:border-[#362348] overflow-hidden shadow-sm">
                                <div className="flex border-b border-gray-200 dark:border-[#362348] overflow-x-auto">
                                    {tabs.map((tab) => (
                                        <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                                            className={`flex-1 px-6 py-4 text-sm font-bold border-b-2 whitespace-nowrap transition-colors ${activeTab === tab.id
                                                ? 'border-primary text-primary bg-primary/5'
                                                : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-white/[0.02]'
                                                }`}>{tab.label}</button>
                                    ))}
                                </div>
                                <div className="p-6 md:p-8">
                                    {activeTab === 'transfer' && (
                                        <div>
                                            <h3 className="text-lg font-bold mb-4 text-gray-900 dark:text-white">Send Tokens</h3>
                                            <div className="space-y-6">
                                                <div className="space-y-2">
                                                    <label className="text-sm font-medium text-gray-600 dark:text-gray-300">Recipient Address</label>
                                                    <input className={inputClass} placeholder="0x..." value={transferTo} onChange={(e) => setTransferTo(e.target.value)} />
                                                </div>
                                                <div className="space-y-2">
                                                    <label className="text-sm font-medium text-gray-600 dark:text-gray-300">Amount</label>
                                                    <input className={inputClass} placeholder="0.0" type="number" value={transferAmount} onChange={(e) => setTransferAmount(e.target.value)} />
                                                    <p className="text-xs text-gray-500 text-right">Balance: {Number(balance).toLocaleString()} {tokenInfo.symbol}</p>
                                                </div>
                                                <button onClick={handleTransfer} disabled={!transferTo || !transferAmount || txStatus === 'pending'}
                                                    className="w-full bg-primary hover:bg-primary/90 text-white font-bold py-3 px-4 rounded-lg shadow-lg shadow-primary/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50">
                                                    <span className="material-symbols-outlined">send</span> Send Transaction
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                    {activeTab === 'approve' && (
                                        <div>
                                            <h3 className="text-lg font-bold mb-4 text-gray-900 dark:text-white">Approve Allowance</h3>
                                            <div className="space-y-6">
                                                <div className="space-y-2">
                                                    <label className="text-sm font-medium text-gray-600 dark:text-gray-300">Spender Address</label>
                                                    <input className={inputClass} placeholder="0x..." value={approveSpender} onChange={(e) => setApproveSpender(e.target.value)} />
                                                </div>
                                                <div className="space-y-2">
                                                    <label className="text-sm font-medium text-gray-600 dark:text-gray-300">Amount</label>
                                                    <input className={inputClass} placeholder="0.0" type="number" value={approveAmount} onChange={(e) => setApproveAmount(e.target.value)} disabled={approveUnlimited} />
                                                    <label className="flex items-center gap-2 mt-2 cursor-pointer">
                                                        <input type="checkbox" checked={approveUnlimited} onChange={(e) => setApproveUnlimited(e.target.checked)} className="accent-primary" />
                                                        <span className="text-sm text-gray-600 dark:text-gray-300">Unlimited approval</span>
                                                    </label>
                                                </div>
                                                <button onClick={handleApprove} disabled={!approveSpender || (!approveAmount && !approveUnlimited) || txStatus === 'pending'}
                                                    className="w-full bg-primary hover:bg-primary/90 text-white font-bold py-3 px-4 rounded-lg shadow-lg shadow-primary/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50">
                                                    <span className="material-symbols-outlined">check_circle</span> Approve
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                    {activeTab === 'transferFrom' && (
                                        <div>
                                            <h3 className="text-lg font-bold mb-4 text-gray-900 dark:text-white">Transfer From</h3>
                                            <div className="space-y-6">
                                                <div className="space-y-2">
                                                    <label className="text-sm font-medium text-gray-600 dark:text-gray-300">From Address</label>
                                                    <input className={inputClass} placeholder="0x..." value={transferFromAddr} onChange={(e) => setTransferFromAddr(e.target.value)} />
                                                </div>
                                                <div className="space-y-2">
                                                    <label className="text-sm font-medium text-gray-600 dark:text-gray-300">To Address</label>
                                                    <input className={inputClass} placeholder="0x..." value={transferFromTo} onChange={(e) => setTransferFromTo(e.target.value)} />
                                                </div>
                                                <div className="space-y-2">
                                                    <label className="text-sm font-medium text-gray-600 dark:text-gray-300">Amount</label>
                                                    <input className={inputClass} placeholder="0.0" type="number" value={transferFromAmount} onChange={(e) => setTransferFromAmount(e.target.value)} />
                                                </div>
                                                <button onClick={handleTransferFrom} disabled={!transferFromAddr || !transferFromTo || !transferFromAmount || txStatus === 'pending'}
                                                    className="w-full bg-primary hover:bg-primary/90 text-white font-bold py-3 px-4 rounded-lg shadow-lg shadow-primary/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50">
                                                    <span className="material-symbols-outlined">swap_horiz</span> Transfer From
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                    {activeTab === 'mintburn' && (
                                        <div className="space-y-8">
                                            {tokenInfo.burnEnabled && (
                                                <div>
                                                    <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-gray-900 dark:text-white">
                                                        <span className="material-symbols-outlined text-red-500">local_fire_department</span> Burn Tokens
                                                    </h3>
                                                    <div className="space-y-4">
                                                        <div className="space-y-2">
                                                            <label className="text-sm font-medium text-gray-600 dark:text-gray-300">Amount to Burn</label>
                                                            <input className={inputClass} placeholder="0.0" type="number" value={burnAmount} onChange={(e) => setBurnAmount(e.target.value)} />
                                                        </div>
                                                        <button onClick={handleBurn} disabled={!burnAmount || txStatus === 'pending'}
                                                            className="w-full bg-red-500 hover:bg-red-600 text-white font-bold py-3 px-4 rounded-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50">
                                                            <span className="material-symbols-outlined">local_fire_department</span> Burn
                                                        </button>
                                                    </div>
                                                </div>
                                            )}
                                            {tokenInfo.mintEnabled && isOwner && (
                                                <div>
                                                    <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-gray-900 dark:text-white">
                                                        <span className="material-symbols-outlined text-green-500">add_circle</span> Mint Tokens
                                                    </h3>
                                                    <div className="space-y-4">
                                                        <div className="space-y-2">
                                                            <label className="text-sm font-medium text-gray-600 dark:text-gray-300">Recipient</label>
                                                            <input className={inputClass} placeholder="0x..." value={mintTo} onChange={(e) => setMintTo(e.target.value)} />
                                                        </div>
                                                        <div className="space-y-2">
                                                            <label className="text-sm font-medium text-gray-600 dark:text-gray-300">Amount to Mint</label>
                                                            <input className={inputClass} placeholder="0.0" type="number" value={mintAmount} onChange={(e) => setMintAmount(e.target.value)} />
                                                        </div>
                                                        <button onClick={handleMint} disabled={!mintTo || !mintAmount || txStatus === 'pending'}
                                                            className="w-full bg-green-500 hover:bg-green-600 text-white font-bold py-3 px-4 rounded-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50">
                                                            <span className="material-symbols-outlined">add_circle</span> Mint
                                                        </button>
                                                    </div>
                                                </div>
                                            )}
                                            {!tokenInfo.burnEnabled && !tokenInfo.mintEnabled && (
                                                <div className="text-center py-8 text-gray-500">
                                                    <span className="material-symbols-outlined text-4xl mb-2 block">block</span>
                                                    <p>Neither minting nor burning is enabled for this token.</p>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {tokenInfo.ownershipTransferEnabled && isOwner && (
                                <div className="bg-white dark:bg-[#1a1122] rounded-xl border border-red-200 dark:border-red-900/30 overflow-hidden shadow-sm">
                                    <div className="p-4 bg-red-50 dark:bg-red-900/10 border-b border-red-100 dark:border-red-900/30 flex items-center gap-2">
                                        <span className="material-symbols-outlined text-red-500">warning</span>
                                        <h3 className="text-sm font-bold text-red-600 dark:text-red-400">Danger Zone: Ownership</h3>
                                    </div>
                                    <div className="p-6 space-y-4">
                                        <p className="text-sm text-gray-600 dark:text-gray-300">Transfer control of the contract to a new address. This action cannot be undone.</p>
                                        <input className={inputClass} placeholder="New owner address (0x...)" value={newOwner} onChange={(e) => setNewOwner(e.target.value)} />
                                        <button onClick={handleTransferOwnership} disabled={!newOwner || txStatus === 'pending'}
                                            className="px-4 py-2 bg-transparent border border-red-300 dark:border-red-800 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg text-sm font-bold transition-colors disabled:opacity-50">
                                            Transfer Ownership
                                        </button>
                                    </div>
                                </div>
                            )}

                            {tokenInfo.pausableEnabled && isOwner && (
                                <div className="bg-white dark:bg-[#1a1122] rounded-xl border border-amber-200 dark:border-amber-900/30 overflow-hidden shadow-sm">
                                    <div className="p-4 bg-amber-50 dark:bg-amber-900/10 border-b border-amber-100 dark:border-amber-900/30 flex items-center gap-2">
                                        <span className="material-symbols-outlined text-amber-500">pause_circle</span>
                                        <h3 className="text-sm font-bold text-amber-600 dark:text-amber-400">Pause Control</h3>
                                    </div>
                                    <div className="p-6 flex items-center justify-between">
                                        <div>
                                            <p className="text-sm text-gray-600 dark:text-gray-300 font-medium">
                                                Token is currently: <span className={`font-bold ${tokenInfo.paused ? 'text-red-500' : 'text-green-500'}`}>{tokenInfo.paused ? 'PAUSED' : 'ACTIVE'}</span>
                                            </p>
                                        </div>
                                        {tokenInfo.paused ? (
                                            <button onClick={handleUnpause} disabled={txStatus === 'pending'}
                                                className="px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg text-sm font-bold transition-colors disabled:opacity-50">
                                                Unpause
                                            </button>
                                        ) : (
                                            <button onClick={handlePause} disabled={txStatus === 'pending'}
                                                className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-sm font-bold transition-colors disabled:opacity-50">
                                                Pause
                                            </button>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="space-y-6">
                            <div className="bg-white dark:bg-[#1a1122] rounded-xl border border-gray-200 dark:border-[#362348] shadow-sm">
                                <div className="p-4 border-b border-gray-200 dark:border-[#362348]">
                                    <h3 className="font-bold text-sm text-gray-900 dark:text-white">Token Features</h3>
                                </div>
                                <div className="p-4 space-y-3">
                                    {[
                                        { label: 'Burnable', enabled: tokenInfo.burnEnabled, icon: 'local_fire_department', color: 'text-red-500' },
                                        { label: 'Mintable', enabled: tokenInfo.mintEnabled, icon: 'add_circle', color: 'text-green-500' },
                                        { label: 'Ownable', enabled: tokenInfo.ownershipTransferEnabled, icon: 'admin_panel_settings', color: 'text-blue-500' },
                                        { label: 'Pausable', enabled: tokenInfo.pausableEnabled, icon: 'pause_circle', color: 'text-amber-500' },
                                    ].map((f) => (
                                        <div key={f.label} className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <span className={`material-symbols-outlined text-[18px] ${f.enabled ? f.color : 'text-gray-400'}`}>{f.icon}</span>
                                                <span className="text-sm text-gray-700 dark:text-gray-300">{f.label}</span>
                                            </div>
                                            <span className={`text-xs font-bold ${f.enabled ? 'text-green-500' : 'text-gray-400'}`}>{f.enabled ? 'ON' : 'OFF'}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="bg-white dark:bg-[#1a1122] rounded-xl border border-gray-200 dark:border-[#362348] shadow-sm">
                                <div className="p-4 border-b border-gray-200 dark:border-[#362348]">
                                    <h3 className="font-bold text-sm text-gray-900 dark:text-white">Contract Info</h3>
                                </div>
                                <div className="p-4 space-y-3">
                                    <div>
                                        <p className="text-xs text-gray-500 mb-1">Address</p>
                                        <p className="text-xs font-mono text-gray-900 dark:text-white break-all">{tokenAddress}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-gray-500 mb-1">Network</p>
                                        <p className="text-sm font-bold text-gray-900 dark:text-white">{chainName}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-gray-500 mb-1">Decimals</p>
                                        <p className="text-sm font-bold text-gray-900 dark:text-white">{tokenInfo.decimals}</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export default EvmManage;
