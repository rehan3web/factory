import JSZip from 'jszip';

/**
 * Virtual File System with Tree Structure
 * 
 * Node Structure:
 * {
 *   id: string (unique path),
 *   name: string,
 *   type: 'file' | 'folder',
 *   content: string (only for files),
 *   children: { [name]: Node } (only for folders)
 * }
 */

class VirtualFileSystem {
    constructor() {
        this.root = {
            id: '/',
            name: 'root',
            type: 'folder',
            children: {}
        };
        // Ensure artifacts folder exists on boot
        this.init();
    }

    init() {
        const saved = localStorage.getItem('vfs_tree');
        if (saved) {
            try {
                this.root = JSON.parse(saved);
            } catch (e) {
                console.error("Failed to load VFS", e);
                this.reset();
            }
        } else {
            this.reset();
        }
    }

    reset() {
        this.root = {
            id: '/',
            name: 'root',
            type: 'folder',
            children: {}
        };
        this.writeFile('SimpleToken.sol', `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "https://github.com/OpenZeppelin/openzeppelin-contracts/blob/v5.0.0/contracts/token/ERC20/ERC20.sol";

contract SimpleToken is ERC20 {
    constructor(string memory name, string memory symbol) ERC20(name, symbol) {
        _mint(msg.sender, 1000000 * 10 ** decimals());
    }
}`);
        this.createFolder('artifacts');
    }

    save() {
        localStorage.setItem('vfs_tree', JSON.stringify(this.root));
    }

    // Helper to traverse path
    // path: "folder/file.sol"
    _resolve(path, createIfMissing = false) {
        if (path === '/') return { parent: null, name: 'root', node: this.root };

        const parts = path.split('/').filter(p => p && p !== '.');
        let current = this.root;

        for (let i = 0; i < parts.length - 1; i++) {
            const part = parts[i];
            if (!current.children[part]) {
                if (createIfMissing) {
                    current.children[part] = {
                        id: current.id === '/' ? part : `${current.id}/${part}`,
                        name: part,
                        type: 'folder',
                        children: {}
                    };
                } else {
                    return null;
                }
            }
            current = current.children[part];
            if (current.type !== 'folder') return null;
        }
        const name = parts[parts.length - 1];
        if (!name) return null;

        return { parent: current, name };
    }

    /* Public API */

    getRoot() {
        return this.root;
    }

    createFolder(path) {
        const res = this._resolve(path, true);
        // _resolve with createIfMissing=true creates intermediates, 
        // but we need to ensure the final node is created as a folder
        if (!res) return;
        const { parent, name } = res;

        if (!parent.children[name]) {
            parent.children[name] = {
                id: parent.id === '/' ? name : `${parent.id}/${name}`,
                name: name,
                type: 'folder',
                children: {}
            };
            this.save();
        }
    }

    writeFile(path, content) {
        const res = this._resolve(path, true);
        if (!res) return;

        const { parent, name } = res;
        parent.children[name] = {
            id: parent.id === '/' ? name : `${parent.id}/${name}`,
            name: name,
            type: 'file',
            content: content
        };
        this.save();
    }

    readFile(path) {
        const res = this._resolve(path);
        if (!res) return null;
        const { parent, name } = res;
        if (!parent) return null; // root
        const node = parent.children[name];
        if (node && node.type === 'file') return node.content;
        return null;
    }

    deleteNode(path) {
        const res = this._resolve(path);
        if (!res) return;
        const { parent, name } = res;
        if (parent) {
            delete parent.children[name];
            this.save();
        }
    }

    renameNode(path, newName) {
        const res = this._resolve(path);
        if (!res || !res.parent) return; // Cannot rename root or non-existent

        const { parent, name } = res;
        if (parent.children[newName]) {
            throw new Error(`Item with name "${newName}" already exists`);
        }

        const node = parent.children[name];
        // 1. Remove from old key
        delete parent.children[name];
        // 2. Add to new key
        parent.children[newName] = node;
        // 3. Update name
        node.name = newName;
        // 4. Update IDs recursively
        this._updateIds(node, parent.id);

        this.save();
    }

    _updateIds(node, parentId) {
        node.id = parentId === '/' ? node.name : `${parentId}/${node.name}`;
        if (node.type === 'folder' && node.children) {
            Object.values(node.children).forEach(child => {
                this._updateIds(child, node.id);
            });
        }
    }

    // Get a flat map of file paths to content (helper for compiler)
    getFlatFiles() {
        const files = {};
        const traverse = (node) => {
            if (node.type === 'file') {
                files[node.id] = node.content;
            } else if (node.type === 'folder' && node.children) {
                Object.values(node.children).forEach(traverse);
            }
        };
        Object.values(this.root.children).forEach(traverse);
        return files;
    }

    async exportZip(paths) {
        const zip = new JSZip();

        const addNodeToZip = (node, currentZipFolder) => {
            if (node.type === 'file') {
                currentZipFolder.file(node.name, node.content);
            } else if (node.type === 'folder') {
                const folder = currentZipFolder.folder(node.name);
                Object.values(node.children).forEach(child => addNodeToZip(child, folder));
            }
        };

        for (const path of paths) {
            // If path is '/', export everything
            if (path === '/') {
                Object.values(this.root.children).forEach(child => addNodeToZip(child, zip));
                continue;
            }

            const res = this._resolve(path);
            if (res && res.parent) {
                const node = res.parent.children[res.name];
                if (node) {
                    addNodeToZip(node, zip);
                }
            }
        }

        return await zip.generateAsync({ type: 'blob' });
    }
}

export const vfs = new VirtualFileSystem();
