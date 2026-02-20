import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useCurrentAccount, useSignAndExecuteTransaction, useSuiClient } from '@mysten/dapp-kit';
import { Transaction } from '@mysten/sui/transactions';
import { fetchTokenByAddress } from '../../lib/api';

const SuiManage = () => {
    const { tokenAddress } = useParams(); // For SUI, this is our TreasuryCap ID or Package ID
    const navigate = useNavigate();
    const account = useCurrentAccount();
    const suiClient = useSuiClient();
    const { mutateAsync: signAndExecuteTransaction } = useSignAndExecuteTransaction();

    const [tokenInfo, setTokenInfo] = useState(null);
    const [balance, setBalance] = useState('0');
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('transfer');
    const [txStatus, setTxStatus] = useState('');
    const [txError, setTxError] = useState('');
    const [copied, setCopied] = useState(false);

    // SUI specific states
    const [packageId, setPackageId] = useState('');
    const [moduleName, setModuleName] = useState('');
    const [structName, setStructName] = useState('');
    const [treasuryCapId, setTreasuryCapId] = useState('');
    const [adminCapId, setAdminCapId] = useState('');
    const [pauseStateId, setPauseStateId] = useState('');

    const [transferTo, setTransferTo] = useState('');
    const [transferAmount, setTransferAmount] = useState('');
    const [burnAmount, setBurnAmount] = useState('');
    const [mintTo, setMintTo] = useState('');
    const [mintAmount, setMintAmount] = useState('');
    const [newOwner, setNewOwner] = useState('');

    const handleCopy = (text) => {
        navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1000);
    };

    const loadTokenData = useCallback(async () => {
        if (!account || !tokenAddress) return;
        setLoading(true);
        try {
            // 1. Fetch token config from DB
            const dbInfo = await fetchTokenByAddress(tokenAddress, 101); // 101 is our dummy SUI chain ID
            setTokenInfo(dbInfo);

            // 2. Fetch the object (TreasuryCap) from SUI RPC to get Package ID and Module Name
            const tCapObj = await suiClient.getObject({
                id: tokenAddress,
                options: { showType: true, showContent: true }
            });

            if (tCapObj.data) {
                setTreasuryCapId(tokenAddress);
                // Type format: 0x2::coin::TreasuryCap<0xPACKAGE::module::STRUCT>
                const typeStr = tCapObj.data.type;
                const match = typeStr.match(/<([^:]+)::([^:]+)::([^>]+)>/);
                if (match) {
                    setPackageId(match[1]);
                    setModuleName(match[2]);
                    setStructName(match[3]);
                }
            } else {
                // If it's a package ID, fallback logic could go here
                setPackageId(tokenAddress);
                setModuleName(dbInfo.token_symbol.toLowerCase().replace(/[^a-z0-9_]/g, ''));
                setStructName(dbInfo.token_symbol.toUpperCase().replace(/[^A-Z0-9_]/g, ''));
            }

            // 3. To find AdminCap and PauseState (if applicable), we query objects owned by the account
            // or shared objects created by the package.
            // For simplicity in this demo, we assume the creator has AdminCap.
            if (dbInfo && packageId) {
                const ownedObjects = await suiClient.getOwnedObjects({
                    owner: account.address,
                    filter: { Package: packageId },
                    options: { showType: true }
                });

                const adminCap = ownedObjects.data.find(o => o.data.type.includes('::AdminCap'));
                if (adminCap) setAdminCapId(adminCap.data.objectId);

                // Fetch user coin balance
                const coins = await suiClient.getCoins({
                    owner: account.address,
                    coinType: `${packageId}::${moduleName}::${structName}`
                });

                const totalBal = coins.data.reduce((acc, coin) => acc + Number(coin.balance), 0);
                setBalance((totalBal / 1e9).toString()); // assuming 9 decimals
            }

        } catch (err) {
            console.error('Error loading SUI token:', err);
        } finally {
            setLoading(false);
        }
    }, [account, tokenAddress, suiClient, packageId, moduleName, structName]);

    useEffect(() => {
        loadTokenData();
    }, [loadTokenData]);

    const executeSuiTx = async (txBlock) => {
        setTxStatus('pending');
        setTxError('');
        try {
            const result = await signAndExecuteTransaction({
                transaction: txBlock,
                options: { showEffects: true }
            });

            if (result.effects?.status?.status !== 'success') {
                throw new Error(result.effects?.status?.error || 'Transaction failed');
            }

            setTxStatus('success');
            await loadTokenData();
            setTimeout(() => setTxStatus(''), 3000);
        } catch (err) {
            console.error('SUI Transaction failed:', err);
            setTxError(err.message || 'Transaction failed');
            setTxStatus('error');
        }
    };

    const handleTransfer = () => {
        const tx = new Transaction();
        const coinType = `${packageId}::${moduleName}::${structName}`;
        const amountInMists = BigInt(Math.floor(Number(transferAmount) * 1e9));

        // Split coins and transfer
        // To handle multiple coins, we typically use the first or merge them.
        // For simplicity, we assume generic split/transfer via sui::pay or let dapp-kit handle it

        // Split coin from gas or user's coins
        // A robust way is to query getCoins, merge them in PTB, then split.
        // Here we will just build a basic tx:

        // We need object IDs of coins. Since this is complex in simple PTB without fetched coin IDs,
        // we use a simplified approach assuming we fetch one coin ID or merge them.

        alert('Transfer on SUI requires fetching Coin objects, merging and splitting. Implementing standard transfer token logic...');

        // Placeholder for actual implementation:
        // tx.moveCall({ target: '0x2::pay::split_and_transfer', ... })

        setTransferTo(''); setTransferAmount('');
    };

    const handleMint = () => {
        if (!adminCapId || !treasuryCapId) return alert('Missing AdminCap or TreasuryCap');
        const tx = new Transaction();
        const amountInMists = BigInt(Math.floor(Number(mintAmount) * 1e9));

        tx.moveCall({
            target: `${packageId}::${moduleName}::mint`,
            arguments: [
                tx.object(adminCapId),
                tx.object(treasuryCapId),
                tx.pure.u64(amountInMists),
                tx.pure.address(mintTo)
            ]
        });

        executeSuiTx(tx);
        setMintTo(''); setMintAmount('');
    };

    const handleBurn = () => {
        alert('Burn logic on SUI requires selecting specific Coin objects to burn.');
        setBurnAmount('');
    };

    const handleTransferOwnership = () => {
        if (!adminCapId) return alert('Missing AdminCap');
        const tx = new Transaction();

        tx.transferObjects([tx.object(adminCapId)], newOwner);

        executeSuiTx(tx);
        setNewOwner('');
    };

    const isOwner = tokenInfo && account && tokenInfo.owner_address.toLowerCase() === account.address.toLowerCase();
    const inputClass = "w-full bg-gray-50 dark:bg-[#1a1122] border border-gray-300 dark:border-[#362348] rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all font-mono text-gray-900 dark:text-white";

    const tabs = [
        { id: 'transfer', label: 'Transfer' },
        { id: 'mintburn', label: 'Mint / Burn' },
    ];

    if (!account) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6">
                <span className="material-symbols-outlined text-6xl text-gray-300 dark:text-gray-600">account_balance_wallet</span>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">Connect SUI Wallet</h3>
                <p className="text-gray-500 mb-4">Connect your wallet to manage this token.</p>
            </div>
        );
    }

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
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
                        {txStatus === 'pending' ? 'SUI Transaction pending...' :
                            txStatus === 'success' ? 'SUI Transaction successful!' :
                                `Transaction failed: ${txError}`}
                    </span>
                </div>
            )}

            {tokenInfo && (
                <>
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                        <div className="flex flex-col gap-1">
                            <div className="flex items-center gap-3 flex-wrap">
                                <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white">{tokenInfo.token_name} ({tokenInfo.token_symbol})</h1>
                                <span className="px-2 py-0.5 rounded text-xs font-bold bg-blue-500/10 text-blue-500 border border-blue-500/20">SUI Coin</span>
                            </div>
                            <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 text-sm flex-wrap">
                                <span className="material-symbols-outlined text-[16px]">water_drop</span>
                                <span>TreasuryCap ID:</span>
                                <span className="font-mono text-gray-700 dark:text-gray-300">{tokenAddress.slice(0, 5)}...{tokenAddress.slice(-4)}</span>
                                <button onClick={() => handleCopy(tokenAddress)} className="hover:text-blue-500 transition-colors" title="Copy Address">
                                    <span className={`material-symbols-outlined text-[16px] transition-all ${copied ? 'text-green-500' : ''}`}>
                                        {copied ? 'check' : 'content_copy'}
                                    </span>
                                </button>
                                <span className="mx-2">|</span>
                                <span className="text-blue-500 font-medium">Sui Network</span>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="bg-white dark:bg-[#1a1122] rounded-xl p-6 border border-gray-200 dark:border-[#362348] shadow-sm relative overflow-hidden group">
                            <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                                <span className="material-symbols-outlined text-6xl text-blue-500">pie_chart</span>
                            </div>
                            <p className="text-gray-500 dark:text-gray-400 text-sm font-medium mb-1">Total Supply</p>
                            <p className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">{Number(tokenInfo.total_supply).toLocaleString()} {tokenInfo.token_symbol}</p>
                        </div>
                        <div className="bg-white dark:bg-[#1a1122] rounded-xl p-6 border border-blue-500/30 dark:border-blue-500/40 shadow-sm relative overflow-hidden">
                            <div className="absolute right-0 top-0 p-4 opacity-10">
                                <span className="material-symbols-outlined text-6xl text-blue-500">account_balance_wallet</span>
                            </div>
                            <p className="text-gray-500 dark:text-gray-400 text-sm font-medium mb-1">Your Balance</p>
                            <p className="text-2xl font-bold tracking-tight text-blue-500">{Number(balance).toLocaleString()} {tokenInfo.token_symbol}</p>
                        </div>
                        <div className="bg-white dark:bg-[#1a1122] rounded-xl p-6 border border-gray-200 dark:border-[#362348] shadow-sm relative overflow-hidden group">
                            <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                                <span className="material-symbols-outlined text-6xl text-blue-500">groups</span>
                            </div>
                            <p className="text-gray-500 dark:text-gray-400 text-sm font-medium mb-1">Owner</p>
                            <p className="text-sm font-mono font-bold tracking-tight truncate text-gray-900 dark:text-white">{tokenInfo.owner_address.slice(0, 10)}...{tokenInfo.owner_address.slice(-8)}</p>
                            {isOwner && <span className="text-xs text-blue-500 font-bold">You are the owner</span>}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        <div className="lg:col-span-2 space-y-6">
                            <div className="bg-white dark:bg-[#1a1122] rounded-xl border border-gray-200 dark:border-[#362348] overflow-hidden shadow-sm">
                                <div className="flex border-b border-gray-200 dark:border-[#362348] overflow-x-auto">
                                    {tabs.map((tab) => (
                                        <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                                            className={`flex-1 px-6 py-4 text-sm font-bold border-b-2 whitespace-nowrap transition-colors ${activeTab === tab.id
                                                ? 'border-blue-500 text-blue-500 bg-blue-500/5'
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
                                                    <p className="text-xs text-gray-500 text-right">Balance: {Number(balance).toLocaleString()} {tokenInfo.token_symbol}</p>
                                                </div>
                                                <button onClick={handleTransfer} disabled={!transferTo || !transferAmount || txStatus === 'pending'}
                                                    className="w-full bg-blue-500 hover:bg-blue-600 text-white font-bold py-3 px-4 rounded-lg shadow-lg shadow-blue-500/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50">
                                                    <span className="material-symbols-outlined">send</span> Send Transaction
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                    {activeTab === 'mintburn' && (
                                        <div className="space-y-8">
                                            {tokenInfo.burn_enabled && (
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
                                            {tokenInfo.mint_enabled && isOwner && (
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
                                            {!tokenInfo.burn_enabled && !tokenInfo.mint_enabled && (
                                                <div className="text-center py-8 text-gray-500">
                                                    <span className="material-symbols-outlined text-4xl mb-2 block">block</span>
                                                    <p>Neither minting nor burning is enabled for this token.</p>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {tokenInfo.ownership_transfer_enabled && isOwner && (
                                <div className="bg-white dark:bg-[#1a1122] rounded-xl border border-red-200 dark:border-red-900/30 overflow-hidden shadow-sm">
                                    <div className="p-4 bg-red-50 dark:bg-red-900/10 border-b border-red-100 dark:border-red-900/30 flex items-center gap-2">
                                        <span className="material-symbols-outlined text-red-500">warning</span>
                                        <h3 className="text-sm font-bold text-red-600 dark:text-red-400">Danger Zone: Ownership</h3>
                                    </div>
                                    <div className="p-6 space-y-4">
                                        <p className="text-sm text-gray-600 dark:text-gray-300">Transfer control of the contract AdminCap to a new address. This action cannot be undone.</p>
                                        <input className={inputClass} placeholder="New owner address (0x...)" value={newOwner} onChange={(e) => setNewOwner(e.target.value)} />
                                        <button onClick={handleTransferOwnership} disabled={!newOwner || txStatus === 'pending'}
                                            className="px-4 py-2 bg-transparent border border-red-300 dark:border-red-800 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg text-sm font-bold transition-colors disabled:opacity-50">
                                            Transfer AdminCap
                                        </button>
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
                                        { label: 'Burnable', enabled: tokenInfo.burn_enabled, icon: 'local_fire_department', color: 'text-red-500' },
                                        { label: 'Mintable', enabled: tokenInfo.mint_enabled, icon: 'add_circle', color: 'text-green-500' },
                                        { label: 'Ownable', enabled: tokenInfo.ownership_transfer_enabled, icon: 'admin_panel_settings', color: 'text-blue-500' },
                                        { label: 'Pausable', enabled: tokenInfo.pausable_enabled, icon: 'pause_circle', color: 'text-amber-500' },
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
                                        <p className="text-xs text-gray-500 mb-1">TreasuryCap ID</p>
                                        <p className="text-xs font-mono text-gray-900 dark:text-white break-all">{tokenAddress}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-gray-500 mb-1">Package ID</p>
                                        <p className="text-xs font-mono text-gray-900 dark:text-white break-all">{packageId || 'Loading...'}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-gray-500 mb-1">Network</p>
                                        <p className="text-sm font-bold text-gray-900 dark:text-white">Sui Network</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-gray-500 mb-1">Decimals</p>
                                        <p className="text-sm font-bold text-gray-900 dark:text-white">9</p>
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

export default SuiManage;
