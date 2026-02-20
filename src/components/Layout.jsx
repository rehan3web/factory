import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useWallet } from '../contexts/WalletContext';
import { useNetwork } from '../contexts/NetworkContext';
import { useCurrentAccount, ConnectModal, useDisconnectWallet } from '@mysten/dapp-kit';
import ThemeSwitcher from './ThemeSwitcher';
import { appKit } from '../config/appkit';

const Layout = ({ children }) => {
  const location = useLocation();
  const { network, toggleNetwork } = useNetwork();

  // EVM Wallet
  const { isConnected: isEvmConnected, shortAddress: evmShortAddress, chainName: evmChainName } = useWallet();
  const openEvm = () => appKit.open();

  // SUI Wallet
  const suiAccount = useCurrentAccount();
  const { mutate: disconnectSui } = useDisconnectWallet();
  const isSuiConnected = !!suiAccount;
  const suiShortAddress = suiAccount ? `${suiAccount.address.slice(0, 6)}...${suiAccount.address.slice(-4)}` : '';

  const [mobileOpen, setMobileOpen] = useState(false);
  const [isSuiModalOpen, setIsSuiModalOpen] = useState(false);

  const isConnected = network === 'EVM' ? isEvmConnected : isSuiConnected;
  const shortAddress = network === 'EVM' ? evmShortAddress : suiShortAddress;
  const chainName = network === 'EVM' ? (evmChainName || 'Unknown Network') : 'Sui Network';

  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
    { path: '/deploy', label: 'Create Token', icon: 'add_circle' },
    { path: '/tokens', label: 'My Tokens', icon: 'description' },
    { path: '/custom-deploy', label: 'Custom Deploy', icon: 'code' },
  ];
  // ... (skip unchanged lines)


  const isActive = (path) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  const breadcrumb = () => {
    const map = {
      '/': 'Home',
      '/dashboard': 'Dashboard',
      '/deploy': 'Deployer',
      '/tokens': 'My Tokens',
    };
    if (location.pathname.startsWith('/manage/')) return 'Token Management';
    return map[location.pathname] || 'Dashboard';
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background-light dark:bg-background-dark text-slate-900 dark:text-white antialiased font-display">
      <aside className={`${mobileOpen ? 'flex' : 'hidden'} md:flex w-72 flex-col border-r border-gray-200 dark:border-border-dark bg-white dark:bg-surface-dark transition-all duration-300 fixed md:relative z-30 h-full`}>
        <div className="flex h-full flex-col justify-between p-4">
          <div className="flex flex-col gap-6">
            <div className="flex items-center gap-4">
              <div className="size-8 text-primary">
                <svg className="w-full h-full" fill="none" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
                  <path d="M24 45.8096C19.6865 45.8096 15.4698 44.5305 11.8832 42.134C8.29667 39.7376 5.50128 36.3314 3.85056 32.3462C2.19985 28.361 1.76794 23.9758 2.60947 19.7452C3.451 15.5145 5.52816 11.6284 8.57829 8.5783C11.6284 5.52817 15.5145 3.45101 19.7452 2.60948C23.9758 1.76795 28.361 2.19986 32.3462 3.85057C36.3314 5.50129 39.7376 8.29668 42.134 11.8833C44.5305 15.4698 45.8096 19.6865 45.8096 24L24 24L24 45.8096Z" fill="currentColor"></path>
                </svg>
              </div>
              <h2 className="text-slate-900 dark:text-white text-xl font-bold leading-tight tracking-[-0.015em]">TokenForge</h2>
            </div>

            <nav className="flex flex-col gap-2">
              <div className="px-2 pb-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-text-muted/70">Menu</p>
              </div>
              {navItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileOpen(false)}
                  className={`group flex items-center gap-3 px-3 py-3 rounded-lg transition-all ${isActive(item.path)
                    ? 'bg-primary/10 border border-primary/20 text-primary dark:text-white'
                    : 'hover:bg-gray-100 dark:hover:bg-white/5 text-gray-600 dark:text-text-muted border border-transparent'
                    }`}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '22px' }}>{item.icon}</span>
                  <span className={`font-medium ${!isActive(item.path) ? 'group-hover:text-gray-900 dark:group-hover:text-white' : ''}`}>{item.label}</span>
                </Link>
              ))}
            </nav>
          </div>

          <div className="flex flex-col gap-3">
            {isConnected ? (
              <div className="p-4 rounded-xl bg-gray-50 dark:bg-[#1a1122] border border-gray-200 dark:border-border-dark">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Wallet</span>
                  <span className="flex items-center gap-1 text-[10px] bg-green-500/20 text-green-400 px-2 py-0.5 rounded-full border border-green-500/30">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse"></span> Connected
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-gradient-to-r from-primary to-blue-500 flex items-center justify-center text-white text-xs font-bold">
                    {shortAddress ? shortAddress.slice(2, 4).toUpperCase() : '??'}
                  </div>
                  <div className="overflow-hidden">
                    <p className="text-gray-900 dark:text-white text-sm font-bold truncate">{shortAddress}</p>
                    <p className="text-slate-500 text-xs truncate">{chainName}</p>
                  </div>
                </div>
                {network === 'SUI' && (
                  <button onClick={() => disconnectSui()} className="w-full text-center text-xs text-red-500 mt-3 font-medium hover:underline py-1 rounded bg-red-500/10">Disconnect SUI Wallet</button>
                )}
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-gray-50 dark:bg-[#1a1122] border border-gray-200 dark:border-border-dark">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Wallet</span>
                  <span className="flex items-center gap-1 text-[10px] bg-red-500/20 text-red-400 px-2 py-0.5 rounded-full border border-red-500/30">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-400"></span> Disconnected
                  </span>
                </div>
                <button
                  onClick={network === 'EVM' ? () => openEvm() : () => setIsSuiModalOpen(true)}
                  className="flex w-full items-center justify-center gap-2 px-4 py-2 rounded-lg font-bold text-sm transition-all bg-primary hover:bg-primary-hover text-white shadow-lg shadow-primary/25 hover:shadow-primary/40"
                >
                  <span className="material-symbols-outlined text-[18px]">account_balance_wallet</span>
                  Connect Wallet
                </button>
              </div>
            )}

            <div className="flex items-center justify-between p-4 rounded-xl bg-gray-50 dark:bg-[#1a1122] border border-gray-200 dark:border-border-dark">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Theme</span>
              <ThemeSwitcher />
            </div>
          </div>
        </div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 bg-black/50 z-20 md:hidden" onClick={() => setMobileOpen(false)} />
      )}

      <main className="flex flex-1 flex-col h-full overflow-hidden relative">
        <header className="h-18 flex items-center justify-between border-b border-gray-200 dark:border-border-dark bg-white dark:bg-background-dark/80 backdrop-blur-md px-6 py-4 sticky top-0 z-20">
          <div className="flex items-center gap-4">
            <button className="md:hidden p-2 text-gray-500 dark:text-text-muted hover:text-gray-900 dark:hover:text-white" onClick={() => setMobileOpen(true)}>
              <span className="material-symbols-outlined">menu</span>
            </button>
            <div className="flex items-center gap-2 text-gray-400 dark:text-text-muted">
              <span className="material-symbols-outlined text-sm">home</span>
              <span className="text-sm">/</span>
              <span className="text-sm font-medium text-gray-900 dark:text-white">{breadcrumb()}</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center bg-gray-100 dark:bg-[#1a1122] rounded-lg p-1 border border-gray-200 dark:border-border-dark shrink-0">
              <button
                onClick={network === 'SUI' ? toggleNetwork : undefined}
                className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all ${network === 'EVM' ? 'bg-white dark:bg-primary text-gray-900 dark:text-white shadow-sm' : 'text-gray-500 dark:text-text-muted hover:text-gray-900 dark:hover:text-white'}`}
              >
                EVM
              </button>
              <button
                onClick={network === 'EVM' ? toggleNetwork : undefined}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-md transition-all ${network === 'SUI' ? 'bg-white dark:bg-[#4facfe] text-blue-600 dark:text-white shadow-sm' : 'text-gray-500 dark:text-text-muted hover:text-gray-900 dark:hover:text-white'}`}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M11.6661 2.50285L3.63581 6.83274C2.61021 7.38549 1.95689 8.44856 1.95655 9.60155V18.1062L7.33054 15.0298C8.38424 14.4251 9.70425 14.4093 10.7712 14.9868L12.3333 15.8322L11.6661 2.50285Z" fill="currentColor" />
                  <path d="M12.3339 21.4971L20.3642 17.1673C21.3898 16.6145 22.0431 15.5514 22.0434 14.3984V5.89382L16.6695 8.97017C15.6158 9.57486 14.2958 9.59074 13.2288 9.01319L11.6667 8.16781L12.3339 21.4971Z" fill="currentColor" />
                </svg>
                SUI
              </button>
            </div>

            <div className="h-8 w-[1px] bg-gray-200 dark:bg-border-dark mx-1 hidden sm:block"></div>

            {isConnected && chainName ? (
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-gray-100 dark:bg-[#1a1122] border border-gray-200 dark:border-border-dark shrink-0 max-w-[120px]">
                <div className="size-2 rounded-full bg-green-500 shrink-0"></div>
                <span className="text-xs font-bold text-gray-900 dark:text-white truncate">{chainName}</span>
              </div>
            ) : null}

            <button
              onClick={network === 'EVM' ? () => openEvm() : () => setIsSuiModalOpen(true)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold text-sm transition-all shrink-0 ${isConnected
                ? 'bg-gray-100 dark:bg-surface-dark text-gray-900 dark:text-white hover:bg-gray-200 dark:hover:bg-white/10'
                : 'bg-primary hover:bg-primary-hover text-white shadow-lg shadow-primary/25 hover:shadow-primary/40'
                }`}
            >
              {isConnected ? (
                <>
                  <div className="size-2 rounded-full bg-green-500"></div>
                  {shortAddress}
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[18px] hidden sm:block">account_balance_wallet</span>
                  <span className="hidden sm:block">Connect</span>
                  <span className="sm:hidden">Connect</span>
                </>
              )}
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-4 md:p-8 lg:p-12 relative">
          <div className="absolute top-0 left-0 w-full h-96 bg-gradient-to-b from-primary/5 to-transparent pointer-events-none"></div>
          <div className="relative max-w-6xl mx-auto pb-20">
            {children}
          </div>
        </div>
      </main>

      <ConnectModal
        trigger={<></>}
        open={isSuiModalOpen}
        onOpenChange={(isOpen) => setIsSuiModalOpen(isOpen)}
      />
    </div>
  );
};

export default Layout;
