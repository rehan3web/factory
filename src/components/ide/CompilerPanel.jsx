import React, { useState } from 'react';
import { solidityCompiler, COMPILER_VERSIONS } from '../../lib/ide/SolidityCompiler';
import { vfs } from '../../lib/ide/VirtualFileSystem';

const CompilerPanel = ({ activeFile, files, onCompileSuccess }) => {
    const [version, setVersion] = useState(COMPILER_VERSIONS[0]);
    const [isCompiling, setIsCompiling] = useState(false);
    const [error, setError] = useState(null);

    const handleCompile = async () => {
        if (!activeFile) return;

        setIsCompiling(true);
        setError(null);

        try {
            // Get flat files for compiler
            const flatFiles = vfs.getFlatFiles();
            // Pass activeFile to only compile it and its dependencies
            const output = await solidityCompiler.compile(flatFiles, version, activeFile);

            // Check for errors in output
            if (output.errors) {
                const severeErrors = output.errors.filter(e => e.severity === 'error');
                if (severeErrors.length > 0) {
                    setError(severeErrors.map(e => e.formattedMessage).join('\n'));
                    setIsCompiling(false);
                    return;
                }
            }

            // Success
            // Save artifacts
            if (output.contracts) {
                vfs.createFolder('artifacts');
                Object.keys(output.contracts).forEach(fileName => {
                    Object.keys(output.contracts[fileName]).forEach(contractName => {
                        const artifact = output.contracts[fileName][contractName];
                        vfs.writeFile(`artifacts/${contractName}.json`, JSON.stringify(artifact, null, 2));
                    });
                });
            }

            onCompileSuccess(output);
        } catch (err) {
            setError(typeof err === 'string' ? err : err.message || 'Unknown error');
        } finally {
            setIsCompiling(false);
        }
    };

    return (
        <div className="flex flex-col h-full bg-white dark:bg-surface-dark border-l border-r border-gray-200 dark:border-border-dark">
            <div className="p-4 border-b border-gray-200 dark:border-border-dark">
                <h3 className="font-semibold text-gray-900 dark:text-white">Compiler</h3>
            </div>

            <div className="p-4 flex flex-col gap-4">
                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Compiler Version
                    </label>
                    <select
                        value={version}
                        onChange={(e) => setVersion(e.target.value)}
                        className="w-full px-3 py-2 bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-border-dark rounded-lg text-sm focus:outline-none focus:border-primary text-gray-900 dark:text-white"
                    >
                        {COMPILER_VERSIONS.map(v => (
                            <option key={v} value={v}>{v}</option>
                        ))}
                    </select>
                </div>

                <button
                    onClick={handleCompile}
                    disabled={isCompiling || !activeFile}
                    className={`w-full py-2 px-4 rounded-lg font-medium transition-colors flex items-center justify-center gap-2 ${isCompiling || !activeFile
                        ? 'bg-gray-200 dark:bg-white/5 text-gray-400 cursor-not-allowed'
                        : 'bg-primary hover:bg-primary-hover text-white'
                        }`}
                >
                    {isCompiling ? (
                        <>
                            <span className="w-4 h-4 rounded-full border-2 border-white/20 border-t-white animate-spin"></span>
                            Compiling...
                        </>
                    ) : (
                        <>
                            <span className="material-symbols-outlined text-sm">build</span>
                            Compile {activeFile}
                        </>
                    )}
                </button>

                {error && (
                    <div className="p-3 bg-red-50 dark:bg-red-900/10 border border-red-100 dark:border-red-900/20 rounded-lg text-xs font-mono text-red-600 dark:text-red-400 whitespace-pre-wrap overflow-x-auto max-h-60">
                        {error}
                    </div>
                )}
            </div>
        </div>
    );
};

export default CompilerPanel;
