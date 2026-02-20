import solc from 'solc';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const contractsDir = path.join(__dirname, '..', 'contracts');
const artifactsDir = path.join(contractsDir, 'artifacts');

if (!fs.existsSync(artifactsDir)) {
  fs.mkdirSync(artifactsDir, { recursive: true });
}

const erc20Source = fs.readFileSync(path.join(contractsDir, 'ERC20Token.sol'), 'utf8');
const factorySource = fs.readFileSync(path.join(contractsDir, 'TokenFactory.sol'), 'utf8');

const input = {
  language: 'Solidity',
  sources: {
    'ERC20Token.sol': { content: erc20Source },
    'TokenFactory.sol': { content: factorySource },
  },
  settings: {
    outputSelection: {
      '*': {
        '*': ['abi', 'evm.bytecode.object'],
      },
    },
    optimizer: {
      enabled: true,
      runs: 200,
    },
  },
};

function findImports(importPath) {
  const fullPath = path.join(contractsDir, importPath);
  if (fs.existsSync(fullPath)) {
    return { contents: fs.readFileSync(fullPath, 'utf8') };
  }
  return { error: 'File not found' };
}

console.log('Compiling contracts...');
const output = JSON.parse(solc.compile(JSON.stringify(input), { import: findImports }));

if (output.errors) {
  const errors = output.errors.filter(e => e.severity === 'error');
  if (errors.length > 0) {
    console.error('Compilation errors:');
    errors.forEach(e => console.error(e.formattedMessage));
    process.exit(1);
  }
  output.errors.filter(e => e.severity === 'warning').forEach(w => {
    console.warn('Warning:', w.formattedMessage);
  });
}

for (const [fileName, contracts] of Object.entries(output.contracts)) {
  for (const [contractName, contract] of Object.entries(contracts)) {
    const artifact = {
      contractName,
      abi: contract.abi,
      bytecode: '0x' + contract.evm.bytecode.object,
    };

    const artifactPath = path.join(artifactsDir, `${contractName}.json`);
    fs.writeFileSync(artifactPath, JSON.stringify(artifact, null, 2));
    console.log(`Compiled ${contractName} -> ${artifactPath}`);
  }
}

const srcArtifactsDir = path.join(__dirname, '..', 'src', 'contracts');
if (!fs.existsSync(srcArtifactsDir)) {
  fs.mkdirSync(srcArtifactsDir, { recursive: true });
}

for (const file of ['ERC20Token.json', 'TokenFactory.json']) {
  const src = path.join(artifactsDir, file);
  const dest = path.join(srcArtifactsDir, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, dest);
    console.log(`Copied ${file} to src/contracts/`);
  }
}

console.log('Compilation complete!');
