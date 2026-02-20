import React from 'react';
import { useNetwork } from '../contexts/NetworkContext';
import EvmManage from './evm/EvmManage';
import SuiManage from './sui/SuiManage';

const ManageRouter = () => {
  const { network } = useNetwork();

  return network === 'EVM' ? <EvmManage /> : <SuiManage />;
};

export default ManageRouter;
