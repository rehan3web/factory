const API_BASE = '/api';

export async function fetchTokens(wallet, chainId) {
  const params = new URLSearchParams();
  if (wallet) params.set('wallet', wallet);
  if (chainId) params.set('chainId', chainId.toString());

  const res = await fetch(`${API_BASE}/tokens?${params}`);
  if (!res.ok) throw new Error('Failed to fetch tokens');
  return res.json();
}

export async function fetchTokenByAddress(address, chainId) {
  const params = chainId ? `?chainId=${chainId}` : '';
  const res = await fetch(`${API_BASE}/tokens/${address}${params}`);
  if (!res.ok) throw new Error('Token not found');
  return res.json();
}

export async function saveToken(tokenData) {
  const res = await fetch(`${API_BASE}/tokens`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(tokenData),
  });
  if (!res.ok) throw new Error('Failed to save token');
  return res.json();
}

export async function updateTokenOwner(tokenAddress, newOwner, chainId) {
  const res = await fetch(`${API_BASE}/tokens/${tokenAddress}/owner`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ newOwner, chainId }),
  });
  if (!res.ok) throw new Error('Failed to update owner');
  return res.json();
}

export async function getFactory(chainId) {
  const res = await fetch(`${API_BASE}/factory/${chainId}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error('Failed to fetch factory');
  return res.json();
}

export async function saveFactory(chainId, factoryAddress, deployerAddress) {
  const res = await fetch(`${API_BASE}/factory`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chainId, factoryAddress, deployerAddress }),
  });
  if (!res.ok) throw new Error('Failed to save factory');
  return res.json();
}
