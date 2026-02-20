import React from 'react';
import { useNetwork } from '../contexts/NetworkContext';
import EvmDeploy from './evm/EvmDeploy';
import SuiDeploy from './sui/SuiDeploy';

const DeployRouter = () => {
  const { network } = useNetwork();

  return network === 'EVM' ? <EvmDeploy /> : <SuiDeploy />;
};

export default DeployRouter;
