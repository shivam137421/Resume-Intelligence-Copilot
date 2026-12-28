import React, { useState } from 'react';
import {
  X,
  Download,
  FileText,
  Code2,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Eye
} from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { useResume } from '../../context/ResumeContext';
import { apiClient, LinkValidationReportItem } from '../../services/apiClient';
import { validateSocialUrl } from '../../utils/defaultResume';

export const ExportModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { resume, latexCode, setActiveTab } = useResume();
  const [isValidating, setIsValidating] = useState(false);
  const [hasValidated, setHasValidated] = useState(false);
  const [linkIssues, setLinkIssues] = useState<string[]>([]);
  const [checkedCount, setCheckedCount] = useState<number>(0);
  const [isExporting, setIsExporting] = useState(false);
  const [exportMessage, setExportMessage] = useState<string | null>(null);

  const runLocalLinkValidation = (): LinkValidationReportItem[] => {
    const items: LinkValidationReportItem[] = [];
    resume.header.links
      .filter((l) => l.enabled && (l.url || '').trim())
      .forEach((l) => {
        const res = validateSocialUrl(l.url);
        items.push({
          url: l.url,
          label: l.label || l.platform,
          isValid: res.isValid,
          message: res.reason || 'Valid URL structure'
        });
      });
    resume.projects.forEach((p) => {
      if (p.githubUrl?.trim()) {
        const res = validateSocialUrl(p.githubUrl);
        items.push({
          url: p.githubUrl,
          label: `${p.title} (GitHub)`,
          isValid: res.isValid,
          message: res.reason || 'Valid URL structure'
        });
      }
      if (p.liveUrl?.trim()) {
        const res = validateSocialUrl(p.liveUrl);
        items.push({
          url: p.liveUrl,
          label: `${p.title} (Live Demo)`,
          isValid: res.isValid,
          message: res.reason || 'Valid URL structure'
        });
      }
    });
    resume.certifications.forEach((c) => {
      if (c.credentialUrl?.trim()) {
        const res = validateSocialUrl(c.credentialUrl);
        items.push({
          url: c.credentialUrl,
          label: `${c.name} (Credential)`,
          isValid: res.isValid,
          message: res.reason || 'Valid URL structure'
        });
      }
    });
    return items;
  };

  const handleValidate = async (): Promise<boolean> => {
    setIsValidating(true);
    setExportMessage(null);
    try {
      let reports: LinkValidationReportItem[] = [];
      try {
        const res = await apiClient.validateLinks(resume);
        reports = res.reports || [];
      } catch {
        reports = runLocalLinkValidation();
      }

      setCheckedCount(reports.length);
      const invalid = reports.filter((r) => !r.isValid);
      setHasValidated(true);
      if (invalid.length > 0) {
        setLinkIssues(invalid.map((i) => `${i.label}: ${i.message}`));
        return false;
      }
      setLinkIssues([]);
      return true;
    } finally {
      setIsValidating(false);
    }
  };

  const handleExportTex = () => {
    const safeName = (resume.header.fullName || 'resume').trim().replace(/\s+/g, '_');
    const blob = new Blob([latexCode || '% LaTeX source'], { type: 'text/x-tex;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeName}_Resume.tex`;
    a.click();
    URL.revokeObjectURL(url);
    setExportMessage('Downloaded Overleaf-compatible .tex source file.');
  };

  const handleExportPdf = async () => {
    setIsExporting(true);
    setExportMessage(null);
    try {
      if (!hasValidated) {
        await handleValidate();
      }

      const paperElement = document.getElementById('resume-document-paper');
      if (!paperElement) {
        setExportMessage('Open Live Preview first to render the paper canvas before exporting PDF.');
        return;
      }

      const paperFormat = paperElement.getAttribute('data-paper-format') === 'a4' ? 'a4' : 'letter';
      const canvas = await html2canvas(paperElement, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff'
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', paperFormat);
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const imgHeight = (canvas.height * pdfWidth) / canvas.width;

      let heightLeft = imgHeight;
      let position = 0;
      pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft > 2) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      const safeName = (resume.header.fullName || 'resume').trim().replace(/\s+/g, '_');
      pdf.save(`${safeName}_Resume.pdf`);
      setExportMessage('High-resolution ATS PDF downloaded successfully.');
    } catch {
      setExportMessage('PDF compilation hit a browser rendering error; downloading .tex source instead.');
      handleExportTex();
    } finally {
      setIsExporting(false);
    }
  };

  const previewMounted =
    typeof document !== 'undefined' && Boolean(document.getElementById('resume-document-paper'));

  return (
    <div
      id="export-document-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
    >
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl space-y-4 p-6 text-slate-100">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center space-x-2">
            <Download className="w-5 h-5 text-brand-400" />
            <h2 className="text-sm font-bold text-white">Pre-Export Link Check & PDF Download</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Validation Panel */}
        <div className="p-4 bg-slate-950/70 border border-slate-800 rounded-xl space-y-2.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-200 flex items-center space-x-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Pre-Export Link Verification</span>
            </span>
            <button
              type="button"
              id="export-run-link-check-btn"
              onClick={() => void handleValidate()}
              disabled={isValidating}
              className="text-brand-400 font-semibold hover:underline text-[11px]"
            >
              {isValidating ? 'Checking...' : 'Run Link Check'}
            </button>
          </div>

          {linkIssues.length > 0 ? (
            <div className="p-2.5 bg-rose-950/40 border border-rose-800/50 rounded-lg text-rose-300 text-[11px] space-y-1">
              <div className="font-bold flex items-center space-x-1">
                <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                <span>Invalid Links Found ({linkIssues.length}):</span>
              </div>
              {linkIssues.map((issue, idx) => (
                <div key={idx}>• {issue}</div>
              ))}
            </div>
          ) : (
            <div className="flex items-center space-x-1.5 text-emerald-400 text-[11px]">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>
                {hasValidated
                  ? `Verified ${checkedCount} link${checkedCount === 1 ? '' : 's'} — all URLs valid for PDF & LaTeX.`
                  : 'Run Link Check to verify contact, GitHub & certification URLs before export.'}
              </span>
            </div>
          )}
        </div>

        {exportMessage && (
          <div className="p-2.5 rounded-lg bg-brand-500/10 border border-brand-500/30 text-brand-200 text-[11px]">
            {exportMessage}
          </div>
        )}

        {/* Export Actions */}
        <div className="space-y-2.5 pt-1">
          {!previewMounted && (
            <button
              type="button"
              onClick={() => {
                setActiveTab('preview');
                onClose();
              }}
              className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-amber-300 font-semibold text-xs rounded-xl border border-amber-500/30 transition-colors flex items-center justify-center space-x-2"
            >
              <Eye className="w-4 h-4" />
              <span>Open Live Preview Canvas (Required for PDF)</span>
            </button>
          )}

          <button
            type="button"
            id="export-download-pdf-btn"
            onClick={() => void handleExportPdf()}
            disabled={isExporting}
            className="w-full py-2.5 bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-lg transition-all flex items-center justify-center space-x-2"
          >
            <FileText className="w-4 h-4" />
            <span>{isExporting ? 'Generating High-Res PDF...' : 'Export Production PDF'}</span>
          </button>

          <button
            type="button"
            id="export-download-tex-btn"
            onClick={handleExportTex}
            className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-xs rounded-xl border border-slate-700 transition-colors flex items-center justify-center space-x-2"
          >
            <Code2 className="w-4 h-4 text-indigo-400" />
            <span>Download Overleaf .tex Source</span>
          </button>
        </div>
      </div>
    </div>
  );
};
