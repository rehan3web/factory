import React, { useState, useEffect, useRef } from 'react';
import { saveAs } from 'file-saver';
import { vfs } from '../../lib/ide/VirtualFileSystem';

const FileIcon = ({ name, type }) => {
    if (type === 'folder') return <span className="material-symbols-outlined text-yellow-500 text-lg">folder</span>;
    if (name.endsWith('.json')) return <span className="material-symbols-outlined text-orange-400 text-lg">data_object</span>;
    if (name.endsWith('.sol')) return <span className="material-symbols-outlined text-blue-400 text-lg">description</span>;
    return <span className="material-symbols-outlined text-gray-400 text-lg">draft</span>;
};

const FileTreeNode = ({
    node,
    depth = 0,
    selectedFiles, // Set of IDs
    activeFile,
    onSelect,
    onContextMenu,
    renamingId,
    onRenameSubmit
}) => {
    const [isOpen, setIsOpen] = useState(true);
    const [newName, setNewName] = useState(node.name);
    const indent = depth * 12;

    const isSelected = selectedFiles.has(node.id);
    const isRenaming = renamingId === node.id;

    const handleToggle = (e) => {
        e.stopPropagation();
        // If regular click, handle selection logic
        // If ctrl key is pressed, toggle selection
        const isMultiSelect = e.ctrlKey || e.metaKey;
        onSelect(node.id, node.type, isMultiSelect);

        if (node.type === 'folder' && !isMultiSelect) {
            setIsOpen(!isOpen);
        }
    };

    const handleRenameSubmit = (e) => {
        e.preventDefault();
        onRenameSubmit(node.id, newName);
    };

    return (
        <div>
            <div
                className={`group flex items-center justify-between px-2 py-1 cursor-pointer select-none
            ${isSelected ? 'bg-primary/20 text-primary dark:text-white' : 'hover:bg-gray-100 dark:hover:bg-white/5 text-gray-700 dark:text-gray-300'}
            ${activeFile === node.id && !isSelected ? 'text-primary dark:text-white font-medium' : ''}
        `}
                style={{ paddingLeft: `${indent + 8}px` }}
                onClick={handleToggle}
                onContextMenu={(e) => onContextMenu(e, node)}
            >
                <div className="flex items-center gap-2 overflow-hidden w-full">
                    <FileIcon name={node.name} type={node.type} />
                    {isRenaming ? (
                        <form onSubmit={handleRenameSubmit} className="flex-1" onClick={(e) => e.stopPropagation()}>
                            <input
                                autoFocus
                                type="text"
                                value={newName}
                                onChange={(e) => setNewName(e.target.value)}
                                onBlur={() => onRenameSubmit(node.id, newName)}
                                onKeyDown={(e) => { if (e.key === 'Escape') onRenameSubmit(node.id, node.name); }}
                                className="w-full text-sm bg-white dark:bg-black border border-primary px-1 focus:outline-none text-gray-900 dark:text-white"
                            />
                        </form>
                    ) : (
                        <span className="truncate text-sm">
                            {node.name}
                        </span>
                    )}
                </div>
            </div>

            {node.type === 'folder' && isOpen && node.children && (
                <div>
                    {Object.values(node.children)
                        .filter(child => child && child.name) // Safety filter
                        .sort((a, b) => {
                            if (a.type === b.type) return (a.name || '').localeCompare(b.name || '');
                            return a.type === 'folder' ? -1 : 1;
                        })
                        .map((child) => (
                            <FileTreeNode
                                key={child.id}
                                node={child}
                                depth={depth + 1}
                                selectedFiles={selectedFiles}
                                activeFile={activeFile}
                                onSelect={onSelect}
                                onContextMenu={onContextMenu}
                                renamingId={renamingId}
                                onRenameSubmit={onRenameSubmit}
                            />
                        ))}
                </div>
            )}
        </div>
    );
};

const ContextMenu = ({ x, y, options, onClose }) => {
    useEffect(() => {
        const handleClick = () => onClose();
        document.addEventListener('click', handleClick);
        return () => document.removeEventListener('click', handleClick);
    }, [onClose]);

    return (
        <div
            className="fixed z-50 bg-white dark:bg-[#2d2d2d] border border-gray-200 dark:border-black/50 shadow-lg rounded-lg py-1 min-w-[150px]"
            style={{ top: y, left: x }}
            onClick={(e) => e.stopPropagation()}
        >
            {options.map((option, idx) => (
                <button
                    key={idx}
                    className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-white/10 text-gray-700 dark:text-gray-200 flex items-center gap-2"
                    onClick={() => { option.action(); onClose(); }}
                >
                    {option.icon && <span className="material-symbols-outlined text-sm">{option.icon}</span>}
                    {option.label}
                </button>
            ))}
        </div>
    );
};

const FileExplorer = ({ root, activeFile, onSelectFile, onCreateNode, onDeleteNode }) => {
    const [selectedFiles, setSelectedFiles] = useState(new Set());
    const [contextMenu, setContextMenu] = useState(null);
    const [renamingId, setRenamingId] = useState(null);
    const containerRef = useRef(null);

    // Keyboard shortcuts
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (!containerRef.current?.contains(document.activeElement)) return;

            if ((e.ctrlKey || e.metaKey) && e.key === 'a') {
                e.preventDefault();
                // Select all files recursively
                const allIds = new Set();
                const traverse = (node) => {
                    if (node.id !== '/') allIds.add(node.id);
                    if (node.children) Object.values(node.children).forEach(traverse);
                };
                traverse(root);
                setSelectedFiles(allIds);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [root]);

    const handleSelect = (id, type, isMultiSelect) => {
        if (isMultiSelect) {
            const newSet = new Set(selectedFiles);
            if (newSet.has(id)) newSet.delete(id);
            else newSet.add(id);
            setSelectedFiles(newSet);
        } else {
            setSelectedFiles(new Set([id]));
            // Only trigger main app file selection if it's a file
            if (type === 'file') {
                onSelectFile(id, type);
            }
        }
    };

    const handleContextMenu = (e, node) => {
        e.preventDefault();
        e.stopPropagation();

        // If node is not selected, select it (exclusive)
        if (!selectedFiles.has(node.id)) {
            setSelectedFiles(new Set([node.id]));
        }

        setContextMenu({
            x: e.clientX,
            y: e.clientY,
            node
        });
    };

    const handleRename = (id, newName) => {
        if (!newName || newName === id.split('/').pop()) {
            setRenamingId(null);
            return;
        }
        try {
            vfs.renameNode(id, newName);
            // Refresh handled by parent updating root prop
            // But we need to ensure local state is clean
            setRenamingId(null);
            // If we renamed the active file, we should probably update parent?
            // The parent uses IDs, and the ID changes on rename.
            // This requires a callback to update ActiveFile in parent.
            // For now, let's just trigger the rename in VFS and rely on root refresh.
            // Note: This effectively deselects the file in the editor if IDs change.
            // We ideally need an onRename callback prop.
            // I will emulate `onSelectFile` with the new ID after rename?
            // Since I can't easily calculate the new ID here without replicating logic options.
            if (activeFile === id) {
                const parts = id.split('/');
                parts.pop();
                parts.push(newName);
                const newId = parts.join('/');
                onSelectFile(newId, 'file');
            }
            // Also update parent root
            // Trigger parent refresh
            onCreateNode(null, null, 'refresh');
        } catch (e) {
            alert(e.message);
            setRenamingId(null);
        }
    };

    const handleDownload = async () => {
        const targets = Array.from(selectedFiles);
        if (targets.length === 0) return;

        if (targets.length === 1 && targets[0].endsWith('.json')) {
            // Special case for single artifact: download JSON directly
            const content = vfs.readFile(targets[0]);
            if (content) {
                const blob = new Blob([content], { type: 'application/json' });
                saveAs(blob, targets[0].split('/').pop());
                return;
            }
        }

        // Default: Export Zip
        const blob = await vfs.exportZip(targets);
        saveAs(blob, 'download.zip');
    };

    const getContextMenuOptions = () => {
        const options = [];

        const targets = Array.from(selectedFiles);

        if (targets.length === 1) {
            options.push({
                label: 'Rename',
                icon: 'edit',
                action: () => setRenamingId(targets[0])
            });
        }

        options.push({
            label: `Download ${targets.length > 1 ? `(${targets.length})` : ''}`,
            icon: 'download',
            action: handleDownload
        });

        options.push({
            label: 'Delete',
            icon: 'delete',
            action: () => {
                if (confirm(`Delete ${targets.length} item(s)?`)) {
                    targets.forEach(id => onDeleteNode(id));
                    setSelectedFiles(new Set());
                }
            }
        });

        return options;
    };

    // Helper just to force update
    // The logic for rename refresh is a bit hacky by calling `onCreateNode` to trigger `refreshVFS` in parent.
    // It effectively works because `onCreateNode` calls `refreshVFS`.

    return (
        <div
            className="flex flex-col h-full bg-white dark:bg-card-dark border-r border-gray-200 dark:border-border-dark select-none"
            onClick={() => setSelectedFiles(new Set())}
            onContextMenu={(e) => {
                e.preventDefault();
                // Context menu on empty area
            }}
        >
            <div
                className="p-3 border-b border-gray-200 dark:border-border-dark flex items-center justify-between"
                ref={containerRef}
                tabIndex={0} // Make focusable for keyboard events
            >
                <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Explorer</h3>
                <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                    <button
                        onClick={() => onCreateNode('/', 'NewFile.sol', 'file')}
                        className="p-1 hover:bg-gray-100 dark:hover:bg-white/10 rounded" title="New Root File"
                    >
                        <span className="material-symbols-outlined text-sm">note_add</span>
                    </button>
                    <button
                        onClick={() => onCreateNode('/', 'NewFolder', 'folder')}
                        className="p-1 hover:bg-gray-100 dark:hover:bg-white/10 rounded" title="New Root Folder"
                    >
                        <span className="material-symbols-outlined text-sm">create_new_folder</span>
                    </button>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto py-2">
                {root && root.children && Object.values(root.children)
                    .filter(child => child && child.name) // Safety filter
                    .sort((a, b) => {
                        if (a.type === b.type) return (a.name || '').localeCompare(b.name || '');
                        return a.type === 'folder' ? -1 : 1;
                    })
                    .map(child => (
                        <FileTreeNode
                            key={child.id}
                            node={child}
                            selectedFiles={selectedFiles}
                            activeFile={activeFile}
                            onSelect={handleSelect}
                            onContextMenu={handleContextMenu}
                            renamingId={renamingId}
                            onRenameSubmit={handleRename}
                        />
                    ))}
            </div>

            {contextMenu && (
                <ContextMenu
                    x={contextMenu.x}
                    y={contextMenu.y}
                    options={getContextMenuOptions()}
                    onClose={() => setContextMenu(null)}
                />
            )}
        </div>
    );
};

export default FileExplorer;
