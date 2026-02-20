import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { useWallet } from '../../contexts/WalletContext';

const DeployPanel = ({ compiledContracts }) => {
    const { isConnected, provider } = useWallet();
    const [selectedContract, setSelectedContract] = useState('');
    const [constructorArgs, setConstructorArgs] = useState({});
    const [deploying, setDeploying] = useState(false);
    const [deployedAddress, setDeployedAddress] = useState(null);
    const [error, setError] = useState(null);

    // Extract contracts from compiled output
    const contracts = [];
    if (compiledContracts && compiledContracts.contracts) {
        Object.keys(compiledContracts.contracts).forEach(fileName => {
            Object.keys(compiledContracts.contracts[fileName]).forEach(contractName => {
                contracts.push({
                    name: contractName,
                    file: fileName,
                    data: compiledContracts.contracts[fileName][contractName]
                });
            });
        });
    }

    useEffect(() => {
        if (contracts.length > 0 && !selectedContract) {
            setSelectedContract(contracts[0].name);
        }
    }, [contracts]);

    const getSelectedContractData = () => {
        return contracts.find(c => c.name === selectedContract);
    };

    const getConstructorInputs = () => {
        const contract = getSelectedContractData();
        if (!contract) return [];

        const constructor = contract.data.abi.find(x => x.type === 'constructor');
        return constructor ? constructor.inputs : [];
    };

    const handleArgChange = (name, value) => {
        setConstructorArgs(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleDeploy = async () => {
        if (!isConnected) {
            setError("Wallet not connected");
            return;
        }

        setDeploying(true);
        setError(null);
        setDeployedAddress(null);

        try {
            const contractData = getSelectedContractData();
            const factory = new ethers.ContractFactory(
                contractData.data.abi,
                contractData.data.evm.bytecode.object,
                await provider.getSigner()
            );

            const inputs = getConstructorInputs();
            const args = inputs.map(input => constructorArgs[input.name]);

            const contract = await factory.deploy(...args);
            await contract.waitForDeployment();

            setDeployedAddress(await contract.getAddress());
        } catch (err) {
            console.error(err);
            setError(err.reason || err.message || "Deployment failed");
        } finally {
            setDeploying(false);
        }
    };

    if (!compiledContracts) {
        return (
            <div className="p-4 text-center text-gray-500 dark:text-text-muted text-sm">
                Compile a contract to see deployment options.
            </div>
        );
    }

    return (
        <div className="flex flex-col h-full bg-white dark:bg-surface-dark border-l border-gray-200 dark:border-border-dark">
            <div className="p-4 border-b border-gray-200 dark:border-border-dark">
                <h3 className="font-semibold text-gray-900 dark:text-white">Deploy</h3>
            </div>

            <div className="p-4 flex flex-col gap-4 overflow-y-auto">
                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Contract
                    </label>
                    <select
                        value={selectedContract}
                        onChange={(e) => {
                            setSelectedContract(e.target.value);
                            setConstructorArgs({});
                            setDeployedAddress(null);
                            setError(null);
                        }}
                        className="w-full px-3 py-2 bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-border-dark rounded-lg text-sm focus:outline-none focus:border-primary text-gray-900 dark:text-white"
                    >
                        {contracts.map(c => (
                            <option key={c.name} value={c.name}>{c.name} ({c.file})</option>
                        ))}
                    </select>
                </div>

                {getSelectedContractData() && (
                    <div className="flex flex-col gap-3">
                        {getConstructorInputs().map((input, index) => (
                            <div key={index}>
                                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                                    {input.name} ({input.type})
                                </label>
                                <input
                                    type="text"
                                    placeholder={input.type}
                                    value={constructorArgs[input.name] || ''}
                                    onChange={(e) => handleArgChange(input.name, e.target.value)}
                                    className="w-full px-3 py-2 bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-border-dark rounded-lg text-sm focus:outline-none focus:border-primary text-gray-900 dark:text-white"
                                />
                            </div>
                        ))}
                    </div>
                )}

                <button
                    onClick={handleDeploy}
                    disabled={deploying || !isConnected}
                    className={`w-full py-2 px-4 rounded-lg font-medium transition-colors flex items-center justify-center gap-2 ${deploying || !isConnected
                            ? 'bg-gray-200 dark:bg-white/5 text-gray-400 cursor-not-allowed'
                            : 'bg-orange-500 hover:bg-orange-600 text-white'
                        }`}
                >
                    {deploying ? (
                        <>
                            <span className="w-4 h-4 rounded-full border-2 border-white/20 border-t-white animate-spin"></span>
                            Deploying...
                        </>
                    ) : (
                        <>
                            <span className="material-symbols-outlined text-sm">rocket_launch</span>
                            Deploy
                        </>
                    )}
                </button>

                {!isConnected && (
                    <p className="text-xs text-center text-red-500">Connect wallet to deploy</p>
                )}

                {error && (
                    <div className="p-3 bg-red-50 dark:bg-red-900/10 border border-red-100 dark:border-red-900/20 rounded-lg text-xs font-mono text-red-600 dark:text-red-400 break-words">
                        {error}
                    </div>
                )}

                {deployedAddress && (
                    <div className="p-3 bg-green-50 dark:bg-green-900/10 border border-green-100 dark:border-green-900/20 rounded-lg">
                        <p className="text-xs font-medium text-green-700 dark:text-green-400 mb-1">Deployed Successfully!</p>
                        <code className="text-[10px] break-all text-green-800 dark:text-green-300 font-mono">
                            {deployedAddress}
                        </code>
                    </div>
                )}
            </div>
        </div>
    );
};

export default DeployPanel;
