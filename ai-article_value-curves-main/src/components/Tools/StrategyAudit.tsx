import React from 'react';
import { Brain, ArrowRight, FileDown, Trash2 } from 'lucide-react';
import { generateStrategyBrief } from '../../utils/pdfGenerator';

interface StrategyAuditProps {
  onStartAudit: () => void;
  onStartOriginalAudit: () => void;
  hasExistingAudit: boolean;
  auditData?: {
    primaryCustomer: string;
    coreValues: string;
    performanceVariables: string;
    boundaries: string;
    creativeTension: string;
    commitment: string;
    uncertainties: string;
  };
  latestAuditPDFData?: string | null;
  auditHistory: { content: string; date: string; stakeholder?: string }[];
  setAuditHistory: React.Dispatch<
    React.SetStateAction<
      { content: string; date: string; stakeholder?: string }[]
    >
  >;
}

const downloadAudit = (audit: { content: string; date: string; stakeholder?: string }) => {
  const doc = generateStrategyBrief({ summary: audit.content });

  const dateObj = new Date(audit.date);
  const day = String(dateObj.getDate()).padStart(2, '0');
  const month = dateObj.toLocaleString('en-US', { month: 'short' }).toUpperCase();
  const year = dateObj.getFullYear();

  const stakeholderPart = audit.stakeholder ? ` – ${audit.stakeholder}` : '';
  const formattedDate = `${day}-${month}-${year}`;
  const filename = `Strategy Audit${stakeholderPart} (${formattedDate}).pdf`;

  doc.save(filename);
};

const StrategyAudit: React.FC<StrategyAuditProps> = ({ 
  onStartAudit, 
  onStartOriginalAudit,
  hasExistingAudit,
  auditData,
  latestAuditPDFData,
  auditHistory,   // ← ADD THIS LINE HERE
  setAuditHistory,
}) => {
  const handleStartAudit = (e: React.MouseEvent) => {
    e.preventDefault();
    onStartAudit();
  };

  const handleStartOriginalAudit = (e: React.MouseEvent) => {
    e.preventDefault();
    onStartOriginalAudit();
  };

  const handleGeneratePDF = () => {
    if (!auditData) return;
    
    const doc = generateStrategyBrief({ summary: latestAuditPDFData });
    doc.save('StrategyAudit.pdf');
  };

  const handleGenerateLatestPDF = () => {
    if (!latestAuditPDFData) return;

    const doc = generateStrategyBrief({ summary: latestAuditPDFData });
    doc.save('StrategyAudit_Latest.pdf');
  };

  return (
    <div className="tools-content">
      <div className="tools-header">
        <h1 className="tools-title">Strategy Audit</h1>
        <p className="tools-description">
          <strong>Is your strategy as focused and actionable as it needs to be?</strong> This AI-powered strategy audit asks you seven questions identified by Harvard Business School professor Robert Simons to gauge what your strategy does well and to flag critical weaknesses that can hamper execution. You’ll get a concise executive summary that points you to targeted resources for improvement.
        </p>
        <div className="tools-bullets">
          <p><strong>This tool provides:</strong></p>
          <ul>
            <li>A clear summary of where your strategy shines</li>
            <li>Specific, critical areas to strengthen with actionable recommendations</li>
            <li>Tailored suggestions for improvement</li>
            <li>Curated resources from HBR</li>
            <li>A summary to share with stakeholders to facilitate productive conversations</li>
          </ul>
        </div>
      </div>
      <div className="strategy-buttons">
        <button 
          className="strategy-button primary" 
          onClick={handleStartOriginalAudit}
          data-restart={hasExistingAudit}
        >
          {hasExistingAudit ? 'Restart 7 Questions Audit' : 'Start 7 Questions Audit'}
        </button>
        
        {/*{hasExistingAudit && auditData && (
          <button 
            className="strategy-button primary"
            onClick={handleGeneratePDF}
          >
            <FileDown size={20} />
            Download PDF
          </button>
        )}

        {latestAuditPDFData && (
          <button 
            className="strategy-button primary"
            onClick={handleGenerateLatestPDF}
          >
            <FileDown size={20} />
            Download Latest Audit PDF
          </button>
        )}*/}
      </div>

{auditHistory.length > 0 && (
  <div className="recent-audits">
    <div style={{ marginTop: '55px', marginBottom: '25px', paddingBottom: '.25rem', borderBottom: '1px solid #CCCCCC' }}>
  <h3 style={{ color: 'black', fontSize: '1.4rem', margin: 0, fontWeight: 'bold' }}>
    Recent Audits:
  </h3>
</div>
    <ul style={{ listStyle: 'none', padding: 0 }}>
  {auditHistory.map((audit, i) => {
    const d = new Date(audit.date);
    const day = String(d.getDate()).padStart(2, '0');
    const mon = d.toLocaleString('en-US', { month: 'short' }).toUpperCase();
    // If we have a stakeholder label, include it; otherwise just show "Strategy Audit"
   // strip existing brackets (if any), then wrap once
const rawStakeholder = audit.stakeholder?.replace(/^\[|\]$/g, "");
const prefix       = rawStakeholder ? `[${rawStakeholder}] ` : "";
const label        = `${prefix}Strategy Audit (${day}-${mon}-${d.getFullYear()})`;


    return (
      <li
        key={i}
        style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}
      >
        <a
          href="#"
          onClick={() => downloadAudit(audit)}
          style={{
            color: '#007BFF',
            fontSize: '1.1rem',
            textDecoration: 'underline',
            flex: 1,
          }}
        >
          {label}
        </a>
        <button
          aria-label="Delete this audit"
          style={{
            background: 'none',
            border: 'none',
            padding: 0,
            cursor: 'pointer',
          }}
          onClick={() =>
            setAuditHistory(prev => prev.filter((_, idx) => idx !== i))
          }
        >
          <Trash2 size={16} opacity=".2"/>
        </button>
      </li>
    );
  })}
</ul>
  </div>
)}
      
    </div>
  );
};

export default StrategyAudit;