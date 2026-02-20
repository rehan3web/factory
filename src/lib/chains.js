const CHAIN_NAMES = {
  1: 'Ethereum Mainnet',
  5: 'Goerli Testnet',
  11155111: 'Sepolia Testnet',
  56: 'BNB Smart Chain',
  97: 'BNB Testnet',
  137: 'Polygon Mainnet',
  80001: 'Polygon Mumbai',
  80002: 'Polygon Amoy',
  42161: 'Arbitrum One',
  421614: 'Arbitrum Sepolia',
  10: 'Optimism',
  11155420: 'Optimism Sepolia',
  43114: 'Avalanche C-Chain',
  43113: 'Avalanche Fuji',
  8453: 'Base',
  84532: 'Base Sepolia',
  250: 'Fantom Opera',
  25: 'Cronos Mainnet',
  100: 'Gnosis Chain',
  1284: 'Moonbeam',
  1285: 'Moonriver',
  324: 'zkSync Era',
  59144: 'Linea',
  534352: 'Scroll',
  31337: 'Hardhat Local',
  1337: 'Local Ganache',
};

export function getChainName(chainId) {
  return CHAIN_NAMES[chainId] || `Chain ${chainId}`;
}

export function getChainColor(chainId) {
  const colors = {
    1: 'indigo',
    56: 'yellow',
    137: 'purple',
    42161: 'blue',
    10: 'red',
    43114: 'red',
    8453: 'blue',
    250: 'blue',
  };
  return colors[chainId] || 'slate';
}
