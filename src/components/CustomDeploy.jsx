import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { vfs } from '../lib/ide/VirtualFileSystem';
import FileExplorer from './ide/FileExplorer';
import CodeEditor from './ide/CodeEditor';
import CompilerPanel from './ide/CompilerPanel';
import DeployPanel from './ide/DeployPanel';
import ArtifactViewer from './ide/ArtifactViewer';

const CustomDeploy = () => {
    const [root, setRoot] = useState(vfs.getRoot());
    const [activeFile, setActiveFile] = useState('SimpleToken.sol'); // ID/path
    const [activeFileType, setActiveFileType] = useState('file'); // 'file' | 'folder'
    const [compiledContracts, setCompiledContracts] = useState(null);
    const [activeTab, setActiveTab] = useState('compiler'); // 'compiler' | 'deploy'
    const [filesVersion, setFilesVersion] = useState(0); // For forcing re-render

    useEffect(() => {
        // Sync files from VFS on load
        setRoot(vfs.getRoot());
    }, []);

    const refreshVFS = () => {
        setRoot(vfs.getRoot());
        setFilesVersion(v => v + 1);
    };

    const handleNodeCreate = (parentId, name, type) => {
        if (type === 'refresh') {
            refreshVFS();
            return;
        }
        const path = parentId === '/' ? name : `${parentId}/${name}`;
        if (type === 'folder') {
            vfs.createFolder(path);
        } else {
            vfs.writeFile(path, '');
            setActiveFile(path);
            setActiveFileType('file');
        }
        refreshVFS();
    };

    const handleNodeDelete = (id) => {
        vfs.deleteNode(id);
        refreshVFS();
        if (activeFile === id) {
            setActiveFile(null);
        }
    };

    const handleCodeChange = (newCode) => {
        if (activeFile) {
            vfs.writeFile(activeFile, newCode);
            // Force re-render relative to VFS state so editor props update
            setFilesVersion(v => v + 1);
        }
    };

    const handleSelectFile = (id, type) => {
        setActiveFile(id);
        setActiveFileType(type);
    };

    const getActiveContent = () => {
        if (!activeFile) return '';
        return vfs.readFile(activeFile) || '';
    };

    return (
        <div className="flex flex-col h-screen w-full bg-background-light dark:bg-background-dark text-slate-900 dark:text-white overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 bg-white dark:bg-card-dark border-b border-gray-200 dark:border-border-dark flex-shrink-0">
                <div className="flex items-center gap-4">
                    <Link to="/dashboard" className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-white/10 transition-colors text-gray-500 dark:text-gray-400">
                        <span className="material-symbols-outlined">arrow_back</span>
                    </Link>
                    <h1 className="text-lg font-bold">Custom Deploy (IDE)</h1>
                </div>
            </div>

            {/* Main Content Area */}
            <div className="flex flex-1 overflow-hidden">
                {/* Left Panel: File Explorer */}
                <div className="w-64 flex-shrink-0 border-r border-gray-200 dark:border-border-dark flex flex-col bg-white dark:bg-card-dark">
                    <FileExplorer
                        root={root}
                        activeFile={activeFile}
                        onSelectFile={handleSelectFile}
                        onCreateNode={handleNodeCreate}
                        onDeleteNode={handleNodeDelete}
                    />
                </div>

                {/* Middle Panel: Code Editor / Artifact Viewer */}
                <div className="flex-1 flex flex-col min-w-0">
                    <div className="h-10 bg-gray-100 dark:bg-[#1e1e1e] flex items-center px-4 border-b border-gray-200 dark:border-border-dark justify-between">
                        <span className="text-xs font-mono text-gray-600 dark:text-gray-400">
                            {activeFile || 'No file selected'}
                        </span>
                        <span className="text-[10px] uppercase text-gray-400 font-bold tracking-wider">
                            {activeFileType === 'file' && activeFile?.endsWith('.json') ? 'Artifact Viewer' : 'Editor'}
                        </span>
                    </div>
                    <div className="flex-1 overflow-hidden relative">
                        {activeFile ? (
                            activeFile.endsWith('.json') ? (
                                <ArtifactViewer
                                    fileName={activeFile.split('/').pop()}
                                    content={getActiveContent()}
                                />
                            ) : (
                                <CodeEditor
                                    key={activeFile} // Force re-mount on file change to reset editor state/undo stack
                                    code={getActiveContent()}
                                    onChange={handleCodeChange}
                                />
                            )
                        ) : (
                            <div className="flex items-center justify-center h-full text-gray-400 dark:text-gray-500 text-sm">
                                Select a file to edit
                            </div>
                        )}
                    </div>
                </div>

                {/* Right Panel: Tools */}
                <div className="w-80 flex-shrink-0 flex flex-col border-l border-gray-200 dark:border-border-dark bg-white dark:bg-surface-dark">
                    <div className="flex border-b border-gray-200 dark:border-border-dark">
                        <button
                            className={`flex-1 py-3 text-sm font-medium ${activeTab === 'compiler' ? 'text-primary border-b-2 border-primary' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'}`}
                            onClick={() => setActiveTab('compiler')}
                        >
                            Compiler
                        </button>
                        <button
                            className={`flex-1 py-3 text-sm font-medium ${activeTab === 'deploy' ? 'text-primary border-b-2 border-primary' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'}`}
                            onClick={() => setActiveTab('deploy')}
                        >
                            Deploy
                        </button>
                    </div>

                    <div className="flex-1 overflow-hidden relative">
                        {activeTab === 'compiler' ? (
                            <CompilerPanel
                                activeFile={activeFile}
                                files={root} // Pass root, but panel uses vfs.getFlatFiles()
                                onCompileSuccess={(output) => {
                                    setCompiledContracts(output);
                                    refreshVFS(); // To show artifacts
                                    setActiveTab('deploy');
                                }}
                            />
                        ) : (
                            <DeployPanel compiledContracts={compiledContracts} />
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CustomDeploy;
