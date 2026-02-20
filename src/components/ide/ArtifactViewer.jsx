import Prism from 'prismjs';
import 'prismjs/components/prism-json';
import './CodeEditor.css';

const ArtifactViewer = ({ fileName, content }) => {
    let artifact = {};
    if (typeof content === 'string') {
        try {
            artifact = JSON.parse(content);
        } catch (e) {
            return <div className="p-4 text-red-500">Invalid JSON Artifact</div>;
        }
    } else {
        artifact = content;
    }

    const download = () => {
        const blob = new Blob([JSON.stringify(artifact, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const highlightJSON = (json) => {
        return Prism.highlight(
            JSON.stringify(json, null, 2),
            Prism.languages.json,
            'json'
        );
    };

    return (
        <div className="h-full overflow-y-auto p-6 bg-white dark:bg-[#1e1e1e] code-editor-wrapper">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                        <span className="material-symbols-outlined text-orange-400">data_object</span>
                        {fileName}
                    </h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Compiled Artifact</p>
                </div>
                <button
                    onClick={download}
                    className="flex items-center gap-2 px-4 py-2 bg-primary/10 hover:bg-primary/20 text-primary rounded-lg transition-colors font-medium text-sm"
                >
                    <span className="material-symbols-outlined text-sm">download</span>
                    Download JSON
                </button>
            </div>

            <div className="space-y-6">
                <div>
                    <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">ABI</h3>
                    <div className="bg-gray-50 dark:bg-black/30 p-4 rounded-lg overflow-x-auto border border-gray-200 dark:border-white/5">
                        <pre className="text-xs font-mono prism-code">
                            <code dangerouslySetInnerHTML={{ __html: highlightJSON(artifact.abi) }} />
                        </pre>
                    </div>
                </div>

                {artifact.bytecode && (
                    <div>
                        <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Bytecode</h3>
                        <div className="bg-gray-50 dark:bg-black/30 p-4 rounded-lg break-all border border-gray-200 dark:border-white/5">
                            <code className="text-xs font-mono text-gray-700 dark:text-gray-300">
                                {typeof artifact.bytecode === 'object' ? artifact.bytecode.object : artifact.bytecode}
                            </code>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ArtifactViewer;
