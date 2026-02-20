import React, { createContext, useContext, useMemo, useCallback, useEffect, useState } from 'react';
import { useAppKitAccount, useAppKitProvider, useAppKitNetwork } from '@reown/appkit/react';
import { BrowserProvider } from 'ethers';
import { getChainName } from '../lib/chains';

const WalletContext = createContext(null);

export function WalletProvider({ children }) {
  const { address, isConnected } = useAppKitAccount();
  const { walletProvider } = useAppKitProvider('eip155');
  const { chainId: appKitChainId } = useAppKitNetwork();

  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);

  const chainId = useMemo(() => {
    if (!appKitChainId) return null;
    return typeof appKitChainId === 'number' ? appKitChainId : Number(appKitChainId);
  }, [appKitChainId]);

  const chainName = useMemo(() => {
    if (!chainId) return '';
    return getChainName(chainId);
  }, [chainId]);

  useEffect(() => {
    async function setupProvider() {
      if (walletProvider && isConnected) {
        try {
          const ethersProvider = new BrowserProvider(walletProvider);
          setProvider(ethersProvider);
          const walletSigner = await ethersProvider.getSigner();
          setSigner(walletSigner);
        } catch (err) {
          console.error('Failed to setup ethers provider:', err);
          setProvider(null);
          setSigner(null);
        }
      } else {
        setProvider(null);
        setSigner(null);
      }
    }
    setupProvider();
  }, [walletProvider, isConnected, chainId]);

  const shortAddress = useMemo(() => {
    if (!address) return '';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  }, [address]);

  const value = {
    account: address || null,
    chainId,
    chainName,
    provider,
    signer,
    isConnected: !!isConnected,
    shortAddress,
  };

  return (
    <WalletContext.Provider value={value}>
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  const context = useContext(WalletContext);
  if (!context) {
    throw new Error('useWallet must be used within a WalletProvider');
  }
  return context;
}
