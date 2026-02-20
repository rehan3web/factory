import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCurrentAccount, useSignAndExecuteTransaction } from '@mysten/dapp-kit';
import { Transaction } from '@mysten/sui/transactions';
import { compileSuiToken } from '../../lib/suiApi';
import { saveToken } from '../../lib/api';

const STEPS = ['Token Details', 'Features', 'Review', 'Transaction Details'];

const SuiDeploy = () => {
    const navigate = useNavigate();
    const account = useCurrentAccount();
    const { mutateAsync: signAndExecuteTransaction } = useSignAndExecuteTransaction();

    const [step, setStep] = useState(0);
    const [tokenName, setTokenName] = useState('');
    const [tokenSymbol, setTokenSymbol] = useState('');
    const [totalSupply, setTotalSupply] = useState('');
    const [burnEnabled, setBurnEnabled] = useState(false);
    const [mintEnabled, setMintEnabled] = useState(false);
    const [ownershipTransferEnabled, setOwnershipTransferEnabled] = useState(true);
    const [pausableEnabled, setPausableEnabled] = useState(false);

    const [deployStatus, setDeployStatus] = useState('idle');
    const [deploySubStatus, setDeploySubStatus] = useState('');
    const [deployResult, setDeployResult] = useState(null);
    const [deployError, setDeployError] = useState('');
    const [nameError, setNameError] = useState('');
    const [symbolError, setSymbolError] = useState('');
    const [supplyError, setSupplyError] = useState('');

    const validateStep1 = () => {
        let valid = true;
        setNameError(''); setSymbolError(''); setSupplyError('');
        if (!tokenName.trim()) { setNameError('Token name is required'); valid = false; }
        if (!tokenSymbol.trim()) { setSymbolError('Symbol is required'); valid = false; }
        else if (tokenSymbol.length < 2 || tokenSymbol.length > 8) { setSymbolError('Symbol must be 2-8 characters'); valid = false; }
        if (!totalSupply || Number(totalSupply) <= 0) { setSupplyError('Supply must be greater than 0'); valid = false; }
        else if (Number(totalSupply) > 1e15) { setSupplyError('Supply exceeds maximum limit'); valid = false; }
        return valid;
    };

    const handleNext = () => {
        if (step === 0 && !validateStep1()) return;
        setStep((s) => Math.min(s + 1, 3));
    };

    const handleBack = () => setStep((s) => Math.max(s - 1, 0));

    const handleDeploy = async () => {
        if (!account) return;
        setDeployStatus('pending');
        setDeploySubStatus('Compiling Smart Contract On Backend...');
        setDeployError('');
        setStep(3);

        try {
            const compileData = await compileSuiToken({
                name: tokenName,
                symbol: tokenSymbol.toUpperCase(),
                decimals: 9,
                totalSupply: totalSupply,
                burnEnabled,
                mintEnabled,
                ownershipTransferEnabled,
                pausableEnabled
            });

            const { modules, dependencies } = compileData;

            if (!modules || !dependencies) {
                throw new Error('Invalid compilation output from backend');
            }

            setDeploySubStatus('Requesting Wallet Signature...');

            const tx = new Transaction();
            const cap = tx.publish({
                modules,
                dependencies
            });
            // In Sui, the upgrade cap is returned from publish. We just transfer it to the creator.
            tx.transferObjects([cap], account.address);

            const result = await signAndExecuteTransaction({
                transaction: tx,
                options: {
                    showEffects: true,
                    showObjectChanges: true,
                },
            });

            console.log('Publish result:', result);

            if (result.effects?.status?.status !== 'success') {
                throw new Error(result.effects?.status?.error || 'Transaction failed');
            }

            setDeploySubStatus('Confirming On-Chain & Finding Objects...');

            // Find the TreasuryCap in the object changes to use as the tokenAddress identifier for our DB
            const objectChanges = result.objectChanges || [];
            const treasuryCapChange = objectChanges.find(
                (change) => change.type === 'created' && change.objectType.includes('0x2::coin::TreasuryCap')
            );

            // Sometimes TreasuryCap is wrapped or frozen, but it should be among object changes
            // If we don't find it, we fallback to the package id itself
            const publishChange = objectChanges.find((change) => change.type === 'published');
            const packageId = publishChange ? publishChange.packageId : 'UnknownPackage';
            const tokenAddress = treasuryCapChange ? treasuryCapChange.objectId : packageId;

            setDeployResult({
                packageId: packageId,
                tokenAddress: tokenAddress,
                txHash: result.digest
            });

            setDeployStatus('success');
            setDeploySubStatus('');

            try {
                await saveToken({
                    walletAddress: account.address,
                    tokenAddress: tokenAddress,
                    tokenName: tokenName,
                    tokenSymbol: tokenSymbol.toUpperCase(),
                    totalSupply: totalSupply,
                    chainId: 101, // arbitrary SUI 'chainId' to represent testnet (could be mapped differently)
                    chainName: 'Sui Network',
                    ownerAddress: account.address,
                    burnEnabled,
                    mintEnabled,
                    ownershipTransferEnabled,
                    pausableEnabled,
                    txHash: result.digest,
                });
            } catch (apiErr) {
                console.warn('Failed to save to backend:', apiErr);
            }
        } catch (err) {
            console.error('Deploy failed:', err);
            const reason = err.reason || err.message || 'Deployment failed';
            setDeployError(reason);
            setDeployStatus('error');
            setDeploySubStatus('');
        }
    };

    const renderStepIndicator = () => (
        <div className="flex items-center justify-center gap-2 mb-8">
            {STEPS.map((s, i) => (
                <React.Fragment key={s}>
                    <div className="flex items-center gap-2">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${i < step ? 'bg-primary text-white' :
                                i === step ? 'bg-primary text-white ring-4 ring-primary/20' :
                                    'bg-gray-200 dark:bg-surface-dark text-gray-500'
                            }`}>
                            {i < step ? <span className="material-symbols-outlined text-[16px]">check</span> : i + 1}
                        </div>
                        <span className={`text-xs font-medium hidden sm:block ${i <= step ? 'text-gray-900 dark:text-white' : 'text-gray-400 dark:text-text-muted'
                            }`}>{s}</span>
                    </div>
                    {i < STEPS.length - 1 && (
                        <div className={`w-8 md:w-16 h-0.5 ${i < step ? 'bg-primary' : 'bg-gray-200 dark:bg-surface-dark'}`}></div>
                    )}
                </React.Fragment>
            ))}
        </div>
    );

    const renderStep0 = () => (
        <div className="rounded-2xl border border-gray-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 md:p-8 shadow-xl shadow-black/5 dark:shadow-black/20">
            <div className="flex items-center justify-between mb-8 pb-6 border-b border-gray-100 dark:border-white/5">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary">edit_document</span>
                    Token Details
                </h3>
                <span className="px-2 py-1 rounded bg-blue-500/10 text-blue-500 text-xs font-bold uppercase tracking-wide">SUI Coin Standard</span>
            </div>
            <form className="flex flex-col gap-6" onSubmit={(e) => { e.preventDefault(); handleNext(); }}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <label className="flex flex-col gap-2 group">
                        <span className="text-sm font-semibold text-gray-700 dark:text-gray-300 group-focus-within:text-primary transition-colors">Token Name</span>
                        <div className="relative">
                            <input className="w-full h-12 px-4 rounded-lg bg-gray-50 dark:bg-background-dark border border-gray-200 dark:border-border-dark focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all font-medium text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-600"
                                placeholder="e.g. SuiCoin" type="text" value={tokenName} onChange={(e) => setTokenName(e.target.value)} />
                            <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
                                <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>badge</span>
                            </div>
                        </div>
                        {nameError && <p className="text-xs text-red-500">{nameError}</p>}
                        <p className="text-xs text-gray-500">The full name of your token.</p>
                    </label>
                    <label className="flex flex-col gap-2 group">
                        <span className="text-sm font-semibold text-gray-700 dark:text-gray-300 group-focus-within:text-primary transition-colors">Token Symbol</span>
                        <div className="relative">
                            <input className="w-full h-12 px-4 rounded-lg bg-gray-50 dark:bg-background-dark border border-gray-200 dark:border-border-dark focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all font-medium text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-600 uppercase"
                                maxLength="8" placeholder="e.g. SUI" type="text" value={tokenSymbol} onChange={(e) => setTokenSymbol(e.target.value.toUpperCase())} />
                            <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
                                <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>label</span>
                            </div>
                        </div>
                        {symbolError && <p className="text-xs text-red-500">{symbolError}</p>}
                        <p className="text-xs text-gray-500">Usually 3-5 uppercase characters.</p>
                    </label>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <label className="flex flex-col gap-2 group">
                        <span className="text-sm font-semibold text-gray-700 dark:text-gray-300 group-focus-within:text-primary transition-colors">Initial Supply</span>
                        <div className="relative">
                            <input className="w-full h-12 pl-4 pr-12 rounded-lg bg-gray-50 dark:bg-background-dark border border-gray-200 dark:border-border-dark focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all font-medium text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-600"
                                placeholder="1000000" type="number" value={totalSupply} onChange={(e) => setTotalSupply(e.target.value)} />
                            <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none text-xs font-bold uppercase bg-gray-200 dark:bg-border-dark px-2 py-1 rounded">QTY</div>
                        </div>
                        {supplyError && <p className="text-xs text-red-500">{supplyError}</p>}
                        <p className="text-xs text-gray-500">Total tokens to mint to your wallet.</p>
                    </label>
                    <label className="flex flex-col gap-2 opacity-60 cursor-not-allowed">
                        <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">Decimals</span>
                        <div className="relative">
                            <input className="w-full h-12 px-4 rounded-lg bg-gray-100 dark:bg-black/20 border border-gray-200 dark:border-border-dark text-gray-500 cursor-not-allowed font-medium"
                                disabled type="text" defaultValue="9" />
                            <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none">
                                <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>lock</span>
                            </div>
                        </div>
                        <p className="text-xs text-gray-500">Standard for Sui is 9 decimals.</p>
                    </label>
                </div>
                <div className="pt-4 mt-2 border-t border-gray-100 dark:border-white/5 flex items-center justify-end">
                    <button type="submit"
                        className="group relative inline-flex items-center justify-center px-8 py-3 font-bold text-white transition-all duration-200 bg-primary rounded-lg hover:bg-primary-hover focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary dark:focus:ring-offset-surface-dark shadow-[0_0_20px_rgba(115,17,212,0.4)] hover:shadow-[0_0_30px_rgba(115,17,212,0.6)]">
                        <span className="relative flex items-center gap-2">
                            Next: Select Features
                            <span className="material-symbols-outlined group-hover:translate-x-1 transition-transform" style={{ fontSize: '20px' }}>arrow_forward</span>
                        </span>
                    </button>
                </div>
            </form>
        </div>
    );

    const FeatureToggle = ({ label, description, icon, iconColor, enabled, onChange }) => (
        <div className="group relative flex items-center justify-between p-5 rounded-xl border border-gray-200 dark:border-border-dark bg-white dark:bg-surface-dark/50 hover:border-primary/50 dark:hover:border-primary/50 transition-all duration-300 shadow-sm">
            <div className="flex gap-4 items-start">
                <div className={`mt-1 p-2 rounded-lg ${iconColor}`}>
                    <span className="material-symbols-outlined">{icon}</span>
                </div>
                <div className="flex flex-col gap-1">
                    <h3 className="text-gray-900 dark:text-white text-lg font-bold">{label}</h3>
                    <p className="text-gray-500 dark:text-text-muted text-sm leading-relaxed max-w-md">{description}</p>
                </div>
            </div>
            <div className="shrink-0 ml-4">
                <label className="relative inline-flex items-center cursor-pointer">
                    <input className="sr-only peer" type="checkbox" checked={enabled} onChange={(e) => onChange(e.target.checked)} />
                    <div className="w-12 h-7 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-primary shadow-inner"></div>
                </label>
            </div>
        </div>
    );

    const renderStep1 = () => (
        <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-1">
                <span className="text-primary text-sm font-bold tracking-wider uppercase">Step 2 of 4</span>
                <h2 className="text-gray-900 dark:text-white text-3xl font-bold tracking-tight">Select Token Features</h2>
            </div>
            <div className="h-1.5 w-full bg-slate-200 dark:bg-surface-dark rounded-full overflow-hidden">
                <div className="h-full bg-primary rounded-full" style={{ width: '50%' }}></div>
            </div>
            <p className="text-gray-500 dark:text-text-muted text-base">
                Enable advanced capabilities for your SUI Coin. Move modules will be customized based on these settings.
            </p>
            <div className="flex flex-col gap-4 mt-4">
                <FeatureToggle label="Burnable" description="Allow token holders to destroy their own tokens, permanently reducing the total supply."
                    icon="local_fire_department" iconColor="bg-red-100 dark:bg-red-500/10 text-red-600 dark:text-red-400"
                    enabled={burnEnabled} onChange={setBurnEnabled} />
                <FeatureToggle label="Mintable" description="Enable the creation of new tokens after the initial deployment. Only the owner can mint."
                    icon="add_circle" iconColor="bg-green-100 dark:bg-green-500/10 text-green-600 dark:text-green-400"
                    enabled={mintEnabled} onChange={setMintEnabled} />
                <FeatureToggle label="Ownable" description="Allows the contract ownership (AdminCap) to be transferred to another wallet."
                    icon="admin_panel_settings" iconColor="bg-blue-100 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400"
                    enabled={ownershipTransferEnabled} onChange={setOwnershipTransferEnabled} />
                <FeatureToggle label="Pausable" description="Emergency stop mechanism that can pause custom token transfers."
                    icon="pause_circle" iconColor="bg-amber-100 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400"
                    enabled={pausableEnabled} onChange={setPausableEnabled} />
            </div>
            <div className="flex items-center justify-between mt-8 pt-6 border-t border-gray-200 dark:border-border-dark">
                <button onClick={handleBack}
                    className="px-6 py-2.5 rounded-lg text-gray-600 dark:text-text-muted font-medium text-sm hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/5 transition-colors flex items-center gap-2">
                    <span className="material-symbols-outlined text-[18px]">arrow_back</span> Back
                </button>
                <button onClick={handleNext}
                    className="flex items-center justify-center gap-2 px-8 py-3 bg-primary hover:bg-primary-hover text-white rounded-lg font-bold text-base transition-all shadow-lg shadow-primary/25">
                    Continue to Review <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
                </button>
            </div>
        </div>
    );

    const renderStep2 = () => (
        <div className="flex flex-col gap-6">
            <div className="text-center mb-4">
                <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-2">Review SUI Deployment</h1>
                <p className="text-gray-500 dark:text-text-muted text-base">Verify your SUI Coin configuration before publishing to chain.</p>
            </div>
            <div className="relative bg-white dark:bg-card-dark rounded-xl shadow-2xl overflow-hidden border border-gray-200 dark:border-border-dark">
                <div className="h-1.5 w-full bg-gradient-to-r from-blue-400 via-blue-500 to-indigo-600"></div>
                <div className="p-8 pb-0">
                    <div className="flex justify-between items-start mb-8 pb-6 border-b border-dashed border-gray-200 dark:border-border-dark/60">
                        <div>
                            <p className="text-xs uppercase tracking-wider font-semibold text-gray-400 dark:text-text-muted mb-1">Status</p>
                            <div className="flex items-center gap-2 text-yellow-500 dark:text-yellow-400">
                                <span className="material-symbols-outlined text-[20px] animate-pulse">pending</span>
                                <span className="font-bold text-lg">Ready to Publish</span>
                            </div>
                        </div>
                        <div className="text-right">
                            <p className="text-xs uppercase tracking-wider font-semibold text-gray-400 dark:text-text-muted mb-1">Network</p>
                            <div className="flex items-center gap-2 justify-end text-blue-500 dark:text-blue-400">
                                <span className="font-bold text-lg">Sui Network</span>
                                <span className="material-symbols-outlined">water_drop</span>
                            </div>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-6 mb-8">
                        <div className="flex flex-col gap-1">
                            <span className="text-sm text-gray-500 dark:text-text-muted">Token Name</span>
                            <span className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">{tokenName}</span>
                        </div>
                        <div className="flex flex-col gap-1">
                            <span className="text-sm text-gray-500 dark:text-text-muted">Symbol</span>
                            <span className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">{tokenSymbol}</span>
                        </div>
                        <div className="col-span-2 flex flex-col gap-1">
                            <span className="text-sm text-gray-500 dark:text-text-muted">Initial Supply</span>
                            <span className="text-4xl font-black text-gray-900 dark:text-white tracking-tight font-mono">{Number(totalSupply).toLocaleString()}</span>
                        </div>
                    </div>
                    <div className="space-y-3 mb-8">
                        <p className="text-xs uppercase tracking-wider font-semibold text-gray-400 dark:text-text-muted mb-2">Configuration</p>
                        {[
                            { label: 'Burnable', enabled: burnEnabled, icon: 'local_fire_department' },
                            { label: 'Mintable', enabled: mintEnabled, icon: 'add_circle' },
                            { label: 'Ownership Transfer', enabled: ownershipTransferEnabled, icon: 'admin_panel_settings' },
                            { label: 'Pausable', enabled: pausableEnabled, icon: 'pause_circle' },
                        ].map((f) => (
                            <div key={f.label} className="flex items-center justify-between p-3 rounded-lg bg-gray-50 dark:bg-background-dark/50 border border-gray-100 dark:border-border-dark/50">
                                <div className="flex items-center gap-3">
                                    <div className={`p-1.5 rounded ${f.enabled ? 'bg-primary/10 text-primary' : 'bg-gray-200 dark:bg-gray-700 text-gray-500'}`}>
                                        <span className="material-symbols-outlined text-[18px]">{f.icon}</span>
                                    </div>
                                    <span className="text-sm font-medium text-gray-700 dark:text-gray-200">{f.label}</span>
                                </div>
                                <span className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ring-1 ring-inset ${f.enabled
                                        ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 ring-green-600/20'
                                        : 'bg-gray-100 dark:bg-gray-700/30 text-gray-600 dark:text-gray-400 ring-gray-500/10'
                                    }`}>{f.enabled ? 'Enabled' : 'Disabled'}</span>
                            </div>
                        ))}
                    </div>
                </div>
                <div className="bg-gray-50 dark:bg-[#1a1122] p-8 border-t border-gray-200 dark:border-border-dark">
                    <div className="flex gap-4">
                        <button onClick={() => setStep(0)}
                            className="flex-1 py-3 px-4 rounded-lg border border-gray-300 dark:border-border-dark text-gray-700 dark:text-white font-bold hover:bg-gray-100 dark:hover:bg-surface-dark transition-all">
                            Edit
                        </button>
                        <button onClick={handleDeploy} disabled={!account}
                            className="flex-[3] py-3 px-4 rounded-lg bg-blue-500 hover:bg-blue-600 text-white font-bold shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 transition-all flex items-center justify-center gap-2 group disabled:opacity-50 disabled:cursor-not-allowed">
                            <span>{account ? 'Publish to SUI' : 'Connect Wallet First'}</span>
                            <span className="material-symbols-outlined text-[20px] group-hover:translate-x-1 transition-transform">rocket_launch</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );

    const renderStep3 = () => (
        <div className="flex flex-col gap-6 items-center">
            {deployStatus === 'pending' && (
                <div className="w-full max-w-lg bg-white dark:bg-surface-dark rounded-2xl border border-yellow-200 dark:border-yellow-800/30 p-8 shadow-xl text-center">
                    <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-6"></div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Publishing Move Module...</h2>
                    <p className="text-gray-500 dark:text-text-muted mb-4">You will be prompted to sign the transaction.</p>
                    <div className="p-4 rounded-lg bg-gray-50 dark:bg-background-dark/50 border border-gray-100 dark:border-border-dark">
                        <div className="flex items-center justify-center gap-2 text-yellow-500">
                            <span className="material-symbols-outlined animate-pulse text-[20px]">pending</span>
                            <span className="text-sm font-bold">{deploySubStatus || 'Processing...'}</span>
                        </div>
                    </div>
                    <div className="mt-6 space-y-2 text-left">
                        <div className="flex items-center gap-3 text-sm">
                            <span className="material-symbols-outlined text-blue-500 text-[18px]">token</span>
                            <span className="text-gray-500 dark:text-text-muted">Token:</span>
                            <span className="font-bold text-gray-900 dark:text-white">{tokenName} ({tokenSymbol})</span>
                        </div>
                        <div className="flex items-center gap-3 text-sm">
                            <span className="material-symbols-outlined text-blue-500 text-[18px]">water_drop</span>
                            <span className="text-gray-500 dark:text-text-muted">Network:</span>
                            <span className="font-bold text-gray-900 dark:text-white">Sui Network</span>
                        </div>
                    </div>
                </div>
            )}
            {deployStatus === 'success' && deployResult && (
                <div className="w-full max-w-lg bg-white dark:bg-surface-dark rounded-2xl border border-green-200 dark:border-green-800/30 p-8 shadow-xl">
                    <div className="text-center mb-6">
                        <div className="w-20 h-20 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                            <span className="material-symbols-outlined text-green-500 text-5xl">check_circle</span>
                        </div>
                        <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Publication Success!</h2>
                        <p className="text-gray-500 dark:text-text-muted mt-1">Your Move module has been published to SUI.</p>
                    </div>
                    <div className="space-y-4">
                        <div className="flex flex-col gap-1 p-4 bg-gray-50 dark:bg-background-dark rounded-lg border border-gray-100 dark:border-border-dark">
                            <span className="text-xs text-gray-500 uppercase tracking-wider font-semibold">Transaction Digest</span>
                            <span className="font-mono text-sm text-gray-900 dark:text-white break-all">{deployResult.txHash}</span>
                        </div>
                        <div className="flex flex-col gap-1 p-4 bg-gray-50 dark:bg-background-dark rounded-lg border border-gray-100 dark:border-border-dark">
                            <span className="text-xs text-gray-500 uppercase tracking-wider font-semibold">TreasuryCap / Token ID</span>
                            <span className="font-mono text-sm text-blue-500 font-bold break-all">{deployResult.tokenAddress}</span>
                        </div>
                        <div className="flex flex-col gap-1 p-4 bg-gray-50 dark:bg-background-dark rounded-lg border border-gray-100 dark:border-border-dark">
                            <span className="text-xs text-gray-500 uppercase tracking-wider font-semibold">Package ID</span>
                            <span className="font-mono text-xs text-gray-700 dark:text-gray-300 break-all">{deployResult.packageId}</span>
                        </div>
                    </div>
                    <div className="mt-8">
                        <button onClick={() => navigate(`/manage/${deployResult.tokenAddress}?chainId=101`)}
                            className="w-full py-4 px-4 rounded-lg bg-blue-500 hover:bg-blue-600 text-white font-bold transition-all shadow-lg shadow-blue-500/25 flex items-center justify-center gap-2 group text-lg">
                            <span className="material-symbols-outlined text-[22px]">settings</span>
                            Open Token Management
                            <span className="material-symbols-outlined text-[20px] group-hover:translate-x-1 transition-transform">arrow_forward</span>
                        </button>
                    </div>
                </div>
            )}
            {deployStatus === 'error' && (
                <div className="w-full max-w-lg bg-white dark:bg-surface-dark rounded-2xl border border-red-200 dark:border-red-800/30 p-8 shadow-xl">
                    <div className="text-center mb-6">
                        <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                            <span className="material-symbols-outlined text-red-500 text-4xl">error</span>
                        </div>
                        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Deployment Failed</h2>
                        <p className="text-red-500 mt-2 text-sm break-all">{deployError}</p>
                    </div>
                    <button onClick={() => { setDeployStatus('idle'); setStep(2); }}
                        className="w-full py-3 px-4 rounded-lg bg-blue-500 hover:bg-blue-600 text-white font-bold transition-all">
                        Try Again
                    </button>
                </div>
            )}
        </div>
    );

    return (
        <div className="flex flex-col gap-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div className="flex flex-col gap-2">
                    <h2 className="text-4xl md:text-5xl font-bold tracking-tight text-gray-900 dark:text-white">
                        {step === 3 ? 'Transaction Details' : 'Initialize SUI Coin'}
                    </h2>
                    <p className="text-lg text-gray-600 dark:text-text-muted max-w-2xl">
                        {step === 3
                            ? 'Your SUI transaction details are shown below.'
                            : 'Deploy a native SUI coin with dynamic Move contract generation.'}
                    </p>
                </div>
            </div>

            {renderStepIndicator()}

            <div className="max-w-3xl mx-auto w-full">
                {step === 0 && renderStep0()}
                {step === 1 && renderStep1()}
                {step === 2 && renderStep2()}
                {step === 3 && renderStep3()}
            </div>
        </div>
    );
};

export default SuiDeploy;
