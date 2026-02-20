import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams, useNavigate, Link } from 'react-router-dom';
import { useWallet } from '../contexts/WalletContext';
import { fetchApprovals, revokeApproval } from '../lib/approvals';
import { getTokenInfo } from '../lib/contracts';

const Approvals = () => {
    const { tokenAddress } = useParams();
    const [searchParams] = useSearchParams();
    const chainId = parseInt(searchParams.get('chainId')) || 0;

    const navigate = useNavigate();
    const { account, signer, provider } = useWallet();

    const [tokenInfo, setTokenInfo] = useState(null);
    const [approvals, setApprovals] = useState([]);
    const [loading, setLoading] = useState(true);
    const [revoking, setRevoking] = useState(null); // spender address being revoked
    const [error, setError] = useState('');

    // Pagination
    const [page, setPage] = useState(1);
    const ITEMS_PER_PAGE = 10;

    useEffect(() => {
        if (!tokenAddress || !account || !provider || !chainId) return;

        const loadData = async () => {
            setLoading(true);
            setError('');
            try {
                const info = await getTokenInfo(tokenAddress, provider);
                setTokenInfo(info);

                // This might be slow for tokens with huge history
                const approvalList = await fetchApprovals(tokenAddress, account, provider);
                setApprovals(approvalList);
            } catch (err) {
                console.error('Error loading approvals:', err);
                setError('Failed to load approvals. Make sure you are on the correct network.');
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, [tokenAddress, account, provider, chainId]);

    const handleRevoke = async (spender) => {
        if (!signer) return;
        setRevoking(spender);
        try {
            await revokeApproval(tokenAddress, spender, signer);
            // Optimistic update or refetch
            setApprovals((prev) => prev.filter((a) => a.spender !== spender));
        } catch (err) {
            console.error('Revoke failed:', err);
            alert('Failed to revoke approval: ' + (err.reason || err.message));
        } finally {
            setRevoking(null);
        }
    };

    const handleRevokeAll = async () => {
        if (!signer || approvals.length === 0) return;
        if (!window.confirm(`Are you sure you want to revoke all ${approvals.length} approvals? This will require ${approvals.length} transactions.`)) return;

        for (const app of approvals) {
            await handleRevoke(app.spender);
        }
    };

    const totalPages = Math.ceil(approvals.length / ITEMS_PER_PAGE);
    const paginatedApprovals = approvals.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[50vh]">
                <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
            </div>
        );
    }

    return (
        <div className="max-w-4xl mx-auto px-4 py-8">
            <div className="mb-8">
                <Link to={`/manage/${tokenAddress}?chainId=${chainId}`} className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900 dark:hover:text-white mb-4 transition-colors">
                    <span className="material-symbols-outlined text-[18px]">arrow_back</span>
                    Back to Token Management
                </Link>

                <div className="flex flex-col gap-2">
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                        <span className="material-symbols-outlined text-primary text-[32px]">verified_user</span>
                        Approvals: {tokenInfo?.name} ({tokenInfo?.symbol})
                    </h1>
                    <p className="text-gray-500 dark:text-text-muted">Manage spenders authorized to move your tokens.</p>
                </div>
            </div>

            {error && (
                <div className="p-4 bg-red-100 text-red-700 rounded-lg mb-6 border border-red-200">
                    {error}
                </div>
            )}

            {!error && approvals.length === 0 ? (
                <div className="text-center py-16 bg-white dark:bg-card-dark rounded-xl border border-gray-200 dark:border-border-dark">
                    <span className="material-symbols-outlined text-6xl text-gray-300 dark:text-gray-600 mb-4">gpp_good</span>
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">No Active Approvals</h3>
                    <p className="text-gray-500 dark:text-text-muted">Your tokens are safe. No third-party addresses have access.</p>
                </div>
            ) : (
                <div className="bg-white dark:bg-card-dark rounded-xl border border-gray-200 dark:border-border-dark overflow-hidden shadow-sm">
                    <div className="p-6 border-b border-gray-100 dark:border-border-dark flex flex-wrap gap-4 justify-between items-center">
                        <h3 className="font-bold text-lg text-gray-900 dark:text-white flex items-center gap-2">
                            All Approvals
                            <span className="px-2 py-0.5 rounded-full bg-gray-100 dark:bg-white/10 text-xs font-bold text-gray-600 dark:text-gray-300">{approvals.length}</span>
                        </h3>
                        <button onClick={handleRevokeAll} disabled={approvals.length === 0}
                            className="px-4 py-2 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg font-bold text-sm transition-colors flex items-center gap-2 border border-red-200 disabled:opacity-50 disabled:cursor-not-allowed">
                            <span className="material-symbols-outlined text-[18px]">delete_sweep</span>
                            Revoke All
                        </button>
                    </div>

                    <div className="divide-y divide-gray-100 dark:divide-border-dark">
                        {paginatedApprovals.map((approval) => (
                            <div key={approval.spender} className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-gray-50 dark:hover:bg-white/[0.02] transition-colors">
                                <div className="flex items-start gap-4">
                                    <div className="p-2.5 rounded-lg bg-orange-100 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400 mt-1">
                                        <span className="material-symbols-outlined">currency_exchange</span>
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-gray-900 dark:text-white font-mono break-all">{approval.spender}</h4>
                                        <div className="flex items-center gap-3 text-sm text-gray-500 dark:text-text-muted mt-1">
                                            <span className="flex items-center gap-1">
                                                <span className="material-symbols-outlined text-[16px]">payments</span>
                                                Allowance: <span className="font-mono font-bold text-gray-700 dark:text-gray-300">{approval.amount}</span> {tokenInfo?.symbol}
                                            </span>
                                            {approval.lastUpdated && (
                                                <span className="text-xs px-2 py-0.5 rounded bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-border-dark/50">
                                                    {approval.lastUpdated}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <button
                                    onClick={() => handleRevoke(approval.spender)}
                                    disabled={!!revoking}
                                    className="px-4 py-2 rounded-lg bg-white dark:bg-transparent border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-bold text-sm hover:bg-red-50 hover:text-red-600 hover:border-red-200 dark:hover:border-red-500/50 dark:hover:text-red-400 transition-all flex items-center justify-center gap-2 disabled:opacity-50 shadow-sm"
                                >
                                    {revoking === approval.spender ? (
                                        <>
                                            <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
                                            Revoking...
                                        </>
                                    ) : (
                                        <>
                                            <span className="material-symbols-outlined text-[18px]">block</span>
                                            Revoke
                                        </>
                                    )}
                                </button>
                            </div>
                        ))}
                    </div>

                    {totalPages > 1 && (
                        <div className="p-4 border-t border-gray-100 dark:border-border-dark flex items-center justify-between">
                            <button
                                onClick={() => setPage(p => Math.max(1, p - 1))}
                                disabled={page === 1}
                                className="px-4 py-2 rounded-lg text-sm font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-white/5 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                                Previous
                            </button>
                            <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                                Page {page} of {totalPages}
                            </span>
                            <button
                                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                                disabled={page === totalPages}
                                className="px-4 py-2 rounded-lg text-sm font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-white/5 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                                Next
                            </button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default Approvals;
