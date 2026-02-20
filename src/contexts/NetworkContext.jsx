import React, { createContext, useContext, useState, useEffect } from 'react';

const NetworkContext = createContext(null);

export function NetworkProvider({ children }) {
    // Read initial network from localStorage or default to EVM
    const [network, setNetwork] = useState(() => {
        return localStorage.getItem('tokenforge_network') || 'EVM';
    });

    useEffect(() => {
        localStorage.setItem('tokenforge_network', network);
    }, [network]);

    const toggleNetwork = () => {
        setNetwork((prev) => (prev === 'EVM' ? 'SUI' : 'EVM'));
    };

    return (
        <NetworkContext.Provider value={{ network, setNetwork, toggleNetwork }}>
            {children}
        </NetworkContext.Provider>
    );
}

export function useNetwork() {
    const context = useContext(NetworkContext);
    if (!context) {
        throw new Error('useNetwork must be used within a NetworkProvider');
    }
    return context;
}
