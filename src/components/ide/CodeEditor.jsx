import React, { useEffect, useState } from 'react';
import Editor from 'react-simple-code-editor';
// PrimsJS for highlighting
import Prism from 'prismjs';
import 'prismjs/components/prism-clike';
import 'prismjs/components/prism-javascript';
import 'prismjs/components/prism-json';
import './CodeEditor.css';

// Add Solidity support to Prism
Prism.languages.solidity = Prism.languages.extend('clike', {
    'class-name': {
        pattern: /(\b(?:contract|interface|library|using|struct|enum)\s+)[a-zA-Z_]\w*/,
        lookbehind: true,
    },
    'keyword': /\b(?:pragma|solidity|contract|library|interface|abstract|function|modifier|event|constructor|fallback|receive|public|private|internal|external|pure|view|payable|virtual|override|returns|return|if|else|for|while|do|break|continue|emit|try|catch|revert|struct|enum|mapping|address|string|bool|uint|int|byte|bytes\d*|uint\d*|int\d*|memory|storage|calldata|new|delete|type|using|is|indexed)\b/,
    'operator': /=>|->|:=|=:|\+=|-=|\*=|\/=|%=|\|=|&=|\^=|<<=|>>=|\|\||&&|!=|==|>=|<=|>|<|\?|!|~|\^|&|\||<<|>>|\.|(\+|-|\*|\/|%|\*\*)/,
});

const CodeEditor = ({ code, onChange }) => {
    return (
        <div className="h-full w-full overflow-auto bg-white dark:bg-[#1e1e1e] text-slate-900 dark:text-[#d4d4d4] code-editor-wrapper">
            <Editor
                value={code || ''}
                onValueChange={onChange}
                highlight={(code) => Prism.highlight(code, Prism.languages.solidity, 'solidity')}
                padding={20}
                style={{
                    fontFamily: '"Fira Code", "Fira Mono", monospace',
                    fontSize: 14,
                    minHeight: '100%',
                }}
                className="prism-code"
                textareaClassName="focus:outline-none"
            />
        </div>
    );
};

export default CodeEditor;
