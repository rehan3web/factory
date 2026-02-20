import { Contract, parseUnits, formatUnits, MaxUint256 } from 'ethers';
import ERC20TokenArtifact from '../contracts/ERC20Token.json';
import TokenFactoryArtifact from '../contracts/TokenFactory.json';

export { ERC20TokenArtifact, TokenFactoryArtifact };

export function getTokenFactoryContract(address, signerOrProvider) {
  return new Contract(address, TokenFactoryArtifact.abi, signerOrProvider);
}

export function getERC20TokenContract(address, signerOrProvider) {
  return new Contract(address, ERC20TokenArtifact.abi, signerOrProvider);
}

export async function deployTokenViaFactory(factoryAddress, signer, tokenConfig) {
  const factory = getTokenFactoryContract(factoryAddress, signer);

  const tx = await factory.createToken(
    tokenConfig.name,
    tokenConfig.symbol,
    tokenConfig.totalSupply,
    tokenConfig.burnEnabled,
    tokenConfig.mintEnabled,
    tokenConfig.ownershipTransferEnabled,
    tokenConfig.pausableEnabled
  );

  const receipt = await tx.wait();

  const event = receipt.logs.find((log) => {
    try {
      const parsed = factory.interface.parseLog({ topics: log.topics, data: log.data });
      return parsed?.name === 'TokenCreated';
    } catch {
      return false;
    }
  });

  if (event) {
    const parsed = factory.interface.parseLog({ topics: event.topics, data: event.data });
    return {
      tokenAddress: parsed.args[0],
      creator: parsed.args[1],
      name: parsed.args[2],
      symbol: parsed.args[3],
      totalSupply: parsed.args[4].toString(),
      chainId: Number(parsed.args[5]),
      txHash: receipt.hash,
    };
  }

  return { txHash: receipt.hash };
}

export async function getTokenInfo(tokenAddress, provider) {
  const token = getERC20TokenContract(tokenAddress, provider);

  const [name, symbol, decimals, totalSupply, owner, burnEnabled, mintEnabled, ownershipTransferEnabled, pausableEnabled, paused] =
    await Promise.all([
      token.name(),
      token.symbol(),
      token.decimals(),
      token.totalSupply(),
      token.owner(),
      token.burnEnabled(),
      token.mintEnabled(),
      token.ownershipTransferEnabled(),
      token.pausableEnabled(),
      token.paused(),
    ]);

  return {
    name,
    symbol,
    decimals: Number(decimals),
    totalSupply: formatUnits(totalSupply, decimals),
    totalSupplyRaw: totalSupply.toString(),
    owner,
    burnEnabled,
    mintEnabled,
    ownershipTransferEnabled,
    pausableEnabled,
    paused,
  };
}

export async function getBalance(tokenAddress, walletAddress, provider) {
  const token = getERC20TokenContract(tokenAddress, provider);
  const balance = await token.balanceOf(walletAddress);
  const decimals = await token.decimals();
  return formatUnits(balance, decimals);
}

export async function getAllowance(tokenAddress, ownerAddr, spenderAddr, provider) {
  const token = getERC20TokenContract(tokenAddress, provider);
  const allowance = await token.allowance(ownerAddr, spenderAddr);
  const decimals = await token.decimals();
  return formatUnits(allowance, decimals);
}

export async function transferTokens(tokenAddress, signer, to, amount) {
  const token = getERC20TokenContract(tokenAddress, signer);
  const decimals = await token.decimals();
  const tx = await token.transfer(to, parseUnits(amount, decimals));
  return tx.wait();
}

export async function approveTokens(tokenAddress, signer, spender, amount) {
  const token = getERC20TokenContract(tokenAddress, signer);
  const decimals = await token.decimals();
  const parsedAmount = amount === 'unlimited' ? MaxUint256 : parseUnits(amount, decimals);
  const tx = await token.approve(spender, parsedAmount);
  return tx.wait();
}

export async function transferFromTokens(tokenAddress, signer, from, to, amount) {
  const token = getERC20TokenContract(tokenAddress, signer);
  const decimals = await token.decimals();
  const tx = await token.transferFrom(from, to, parseUnits(amount, decimals));
  return tx.wait();
}

export async function burnTokens(tokenAddress, signer, amount) {
  const token = getERC20TokenContract(tokenAddress, signer);
  const decimals = await token.decimals();
  const tx = await token.burn(parseUnits(amount, decimals));
  return tx.wait();
}

export async function mintTokens(tokenAddress, signer, to, amount) {
  const token = getERC20TokenContract(tokenAddress, signer);
  const decimals = await token.decimals();
  const tx = await token.mint(to, parseUnits(amount, decimals));
  return tx.wait();
}

export async function transferOwnership(tokenAddress, signer, newOwner) {
  const token = getERC20TokenContract(tokenAddress, signer);
  const tx = await token.transferOwnership(newOwner);
  return tx.wait();
}

export async function pauseToken(tokenAddress, signer) {
  const token = getERC20TokenContract(tokenAddress, signer);
  const tx = await token.pause();
  return tx.wait();
}

export async function unpauseToken(tokenAddress, signer) {
  const token = getERC20TokenContract(tokenAddress, signer);
  const tx = await token.unpause();
  return tx.wait();
}
