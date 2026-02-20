import { createAppKit } from '@reown/appkit/react';
import { EthersAdapter } from '@reown/appkit-adapter-ethers';
import { mainnet, bsc, polygon, arbitrum, optimism, avalanche, base } from '@reown/appkit/networks';

const projectId = '3dabc2b6edd472d38f2146d579b9acf4';

const metadata = {
  name: 'TokenForge',
  description: 'ERC20 Token Factory - Create, Deploy & Manage Tokens',
  url: window.location.origin,
  icons: ['https://avatars.githubusercontent.com/u/37784886']
};

const networks = [mainnet, bsc, polygon, arbitrum, optimism, avalanche, base];

export const appKit = createAppKit({
  adapters: [new EthersAdapter()],
  networks,
  metadata,
  projectId,
  features: {
    analytics: false,
  },
  themeMode: 'dark',
  themeVariables: {
    '--w3m-accent': '#7311d4',
    '--w3m-color-mix': '#191022',
    '--w3m-color-mix-strength': 20,
    '--w3m-font-family': 'Space Grotesk, sans-serif',
    '--w3m-border-radius-master': '2px',
  }
});
