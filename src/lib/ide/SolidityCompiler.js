/**
 * Service to handle Solidity compilation in the browser.
 * Uses a web worker to run solc.
 */

export const COMPILER_VERSIONS = [
    'v0.8.26+commit.8a97fa7a',
    'v0.8.25+commit.b61c2a91',
    'v0.8.24+commit.e11b9ed9',
    'v0.8.20+commit.a1b79de6',
];

class SolidityCompiler {
    constructor() {
        this.worker = null;
        this.isLoaded = false;
    }

    async loadWorker(version) {
        return new Promise((resolve, reject) => {
            if (this.worker) {
                this.worker.terminate();
            }

            // We use the solc-js wrapper from a CDN that is specifically built for browser usage
            const workerScript = `
            importScripts('https://binaries.soliditylang.org/bin/soljson-${version}.js');
            self.onmessage = function(e) {
                const input = e.data;
                try {
                    let output;
                    if (typeof Module !== 'undefined' && Module.cwrap) {
                        const compile = Module.cwrap('solidity_compile', 'string', ['string', 'number']);
                        output = compile(input, 0); // 0 for null callback
                    } else {
                        // Fallback or wait for module load (simplified)
                         throw new Error("Solidity compiler Module not fully loaded");
                    }
                    self.postMessage({ type: 'success', output });
                } catch (error) {
                    self.postMessage({ type: 'error', error: error.message || error });
                }
            };
        `;

            const blob = new Blob([workerScript], { type: 'application/javascript' });
            this.worker = new Worker(URL.createObjectURL(blob));

            this.worker.onmessage = (e) => {
                // Initial message or confirmation could be handled here if needed
            }

            // Simulating load time / verification
            // In a real scenario, we might want to ping the worker.
            setTimeout(() => {
                this.isLoaded = true;
                resolve();
            }, 1000);
        });
    }

    /**
     * Parse imports to include only necessary files
     */
    async resolveDependencies(targetFile, allFiles, visited = new Set()) {
        if (visited.has(targetFile)) return {};
        visited.add(targetFile);

        let content = allFiles[targetFile];

        // If content is missing in VFS, check if it's an external URL
        if (!content && targetFile.startsWith('http')) {
            try {
                // Convert GitHub blob URLs to raw
                let fetchUrl = targetFile;
                if (targetFile.includes('github.com') && targetFile.includes('/blob/')) {
                    fetchUrl = targetFile.replace('github.com', 'raw.githubusercontent.com').replace('/blob/', '/');
                }

                const response = await fetch(fetchUrl);
                if (!response.ok) throw new Error(`Failed to fetch ${fetchUrl}`);
                content = await response.text();

                // Cache it effectively by treating it as "file content" for this compilation session
                // Note: We don't save to VFS, just return in dependencies
            } catch (e) {
                console.error(e);
                return {}; // Failed to resolve
            }
        }

        if (!content) return {};

        const dependencies = { [targetFile]: content };

        // Regex to find imports:
        // 1. import "path";
        // 2. import { symbol } from "path";
        // 3. import * as symbol from "path";
        // Capture group 1 is the path.
        const importRegex = /import\s+(?:(?:(?:{[^}]+}|(?:\*\s+as\s+[\w]+))\s+from\s+)|(?:["']))?["']([^"']+)["']/g;
        let match;

        while ((match = importRegex.exec(content)) !== null) {
            const importPath = match[1];

            if (importPath.startsWith('http')) {
                // External import
                const deps = await this.resolveDependencies(importPath, allFiles, visited);
                Object.assign(dependencies, deps);
            } else if (importPath.startsWith('.')) {
                // Relative import resolution (basic)
                // If targetFile is http://..., resolve relative to it
                if (targetFile.startsWith('http')) {
                    const baseUrl = targetFile.substring(0, targetFile.lastIndexOf('/') + 1);
                    const absoluteUrl = new URL(importPath, baseUrl).href;
                    const deps = await this.resolveDependencies(absoluteUrl, allFiles, visited);
                    Object.assign(dependencies, deps);
                } else {
                    // Local VFS relative import - tricky without full path resolution
                    // For now, if simple filename, try looking it up
                    // If it has ./ or ../ we might fail if we don't resolve paths properly against VFS structure
                    // For this iteration, assume flat or direct match in allFiles
                    if (allFiles[importPath]) {
                        const deps = await this.resolveDependencies(importPath, allFiles, visited);
                        Object.assign(dependencies, deps);
                    }
                }
            } else {
                // Absolute/Direct import (e.g. "SimpleToken.sol" or "openzeppelin/...")
                // For OpenZeppelin npm-style imports without http, we'd need a remapping or CDN (unpkg/esm.sh)
                // For now, assuming direct file match in VFS
                if (allFiles[importPath]) {
                    const deps = await this.resolveDependencies(importPath, allFiles, visited);
                    Object.assign(dependencies, deps);
                }
            }
        }

        return dependencies;
    }

    async compile(allFiles, version = 'v0.8.26+commit.8a97fa7a', targetFile = null) {
        if (!this.worker) {
            await this.loadWorker(version);
        }

        let sourcesToCompile = allFiles;

        // If target file is provided, filter sources to only include dependencies
        if (targetFile) {
            // resolveDependencies is now async
            sourcesToCompile = await this.resolveDependencies(targetFile, allFiles);
        }

        const input = {
            language: 'Solidity',
            sources: {
                // Transform sources: { "file.sol": "content" } -> "file.sol": { content: "content" }
                ...Object.entries(sourcesToCompile).reduce((acc, [name, content]) => {
                    acc[name] = { content };
                    return acc;
                }, {})
            },
            settings: {
                outputSelection: {
                    '*': {
                        '*': ['*']
                    }
                },
                optimizer: {
                    enabled: true,
                    runs: 200
                }
            }
        };

        return new Promise((resolve, reject) => {
            this.worker.onmessage = (e) => {
                const { type, output, error } = e.data;
                if (type === 'success') {
                    resolve(JSON.parse(output));
                } else {
                    reject(error);
                }
            };

            this.worker.onerror = (e) => {
                reject(e.message);
            };

            this.worker.postMessage(JSON.stringify(input));
        });
    }
}

export const solidityCompiler = new SolidityCompiler();
