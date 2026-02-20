import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { WalletProvider as EvmWalletProvider } from './contexts/WalletContext';
import { SuiWalletProvider } from './contexts/SuiWalletProvider';
import { NetworkProvider } from './contexts/NetworkContext';
import { ThemeProvider } from './contexts/ThemeContext';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import Deploy from './components/Deploy';
import Manage from './components/Manage';
import Token from './components/Token';
import CustomDeploy from './components/CustomDeploy';

function App() {
  return (
    <NetworkProvider>
      <EvmWalletProvider>
        <SuiWalletProvider>
          <ThemeProvider>
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                <Route path="/custom-deploy" element={<CustomDeploy />} />
                <Route
                  path="/*"
                  element={
                    <Layout>
                      <Routes>
                        <Route path="/" element={<Navigate to="/dashboard" replace />} />
                        <Route path="/dashboard" element={<Dashboard />} />
                        <Route path="/deploy" element={<Deploy />} />
                        <Route path="/tokens" element={<Token />} />
                        <Route path="/manage/:tokenAddress" element={<Manage />} />
                      </Routes>
                    </Layout>
                  }
                />
              </Routes>
            </BrowserRouter>
          </ThemeProvider>
        </SuiWalletProvider>
      </EvmWalletProvider>
    </NetworkProvider>
  );
}

export default App;
