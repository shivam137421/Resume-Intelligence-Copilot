import React, { useState, useEffect } from 'react';
import { Code2, Copy, Download, RefreshCw, Check, Eye } from 'lucide-react';
import { useResume } from '../../context/ResumeContext';

export const LatexEditor: React.FC = () => {
  const { latexCode, setLatexCode, syncLatexFromResume, setActiveTab, resume } = useResume();
  const [copied, setCopied] = useState(false);
  const [isCompiling, setIsCompiling] = useState(false);

  useEffect(() => {
    if (!latexCode) {
      void syncLatexFromResume();
    }
  }, [latexCode, syncLatexFromResume]);

  const handleCopy = () => {
    navigator.clipboard.writeText(latexCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadTex = () => {
    const safeFilename = (resume.title || 'resume').toLowerCase().replace(/[^a-z0-9]+/g, '_') + '.tex';
    const blob = new Blob([latexCode], { type: 'application/x-tex;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = safeFilename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRecompile = async () => {
    setIsCompiling(true);
    await syncLatexFromResume();
    setTimeout(() => setIsCompiling(false), 300);
  };

  const lineCount = latexCode ? latexCode.split('\n').length : 0;

  return (
    <div id="latex-editor-view" className="flex-1 flex flex-col space-y-4 text-slate-100 animate-in fade-in duration-150">
      {/* Header Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-800 gap-3">
        <div className="flex items-center space-x-2.5">
          <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-xl border border-indigo-500/20">
            <Code2 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white">Overleaf-Style LaTeX Source Engine</h1>
            <p className="text-xs text-slate-400">
              Synchronized `pdflatex` source code — edit directly or recompile from structured state.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            id="latex-recompile-btn"
            onClick={() => void handleRecompile()}
            disabled={isCompiling}
            className="flex items-center space-x-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-lg border border-slate-700 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isCompiling ? 'animate-spin text-brand-400' : ''}`} />
            <span>Recompile from Data</span>
          </button>

          <button
            type="button"
            id="latex-copy-btn"
            onClick={handleCopy}
            className="flex items-center space-x-1.5 px-3 py-1.5 bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold rounded-lg transition-colors shadow-sm"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied TeX!' : 'Copy TeX'}</span>
          </button>

          <button
            type="button"
            id="latex-download-tex-btn"
            onClick={handleDownloadTex}
            className="flex items-center space-x-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download .tex</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('preview')}
            className="flex items-center space-x-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium rounded-lg border border-slate-700 transition-colors"
          >
            <Eye className="w-3.5 h-3.5 text-emerald-400" />
            <span>Preview Paper</span>
          </button>
        </div>
      </div>

      {/* Editor Surface */}
      <div className="rounded-xl border border-slate-800 bg-slate-950 overflow-hidden shadow-2xl flex flex-col">
        <div className="bg-slate-900/90 px-4 py-2 border-b border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <span className="font-mono flex items-center gap-2 text-indigo-300">
            <Code2 className="w-4 h-4 text-indigo-400" />
            resume_document.tex (Editable pdflatex source)
          </span>
          <span className="text-[11px] font-mono text-slate-500">
            UTF-8 · LaTeX 2e · {lineCount} lines
          </span>
        </div>
        <textarea
          id="latex-source-editor"
          rows={26}
          value={latexCode}
          onChange={(e) => setLatexCode(e.target.value)}
          placeholder="% Loading LaTeX Source..."
          spellCheck={false}
          className="w-full p-4 bg-slate-950 text-slate-200 text-xs font-mono leading-relaxed focus:outline-none focus:ring-1 focus:ring-indigo-500/50 resize-y custom-scrollbar selection:bg-indigo-500/40"
        />
      </div>
    </div>
  );
};
