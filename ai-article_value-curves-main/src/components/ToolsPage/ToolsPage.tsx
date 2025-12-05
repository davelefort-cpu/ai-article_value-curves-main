import React, { useState } from 'react'
import StrategyAudit from '../Tools/StrategyAudit'
import StrategyCreator from '../Tools/StrategyCreator'
import ValueCurvesPage from '../ValueCurvesPage/ValueCurvesPage'
import './ToolsPage.css';

interface ToolsPageProps {
  onStrategyAudit: () => void;
  onOriginalStrategyAudit: () => void;
  onStrategyCreator: (context?: string) => void;
  isChatOpen: boolean;
  currentTool: 'audit' | 'creator';
  hasExistingAudit: boolean;
  hasExistingStrategy: boolean;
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
    auditHistory: { content: string; date: string }[];  // <--- ADD THIS
    setAuditHistory: React.Dispatch<
    React.SetStateAction<{ content: string; date: string; stakeholder?: string }[]>
  >;
}

const ToolsPage: React.FC<ToolsPageProps> = ({ 
  onStrategyAudit, 
  onOriginalStrategyAudit,
  onStrategyCreator,
  isChatOpen, 
  currentTool,
  hasExistingAudit,
  hasExistingStrategy,
  auditData,
  latestAuditPDFData,
  auditHistory,   // <--- HERE
  setAuditHistory,
}) => {
  return (
    <div className="tools-page">
      <div className={`tools-container ${isChatOpen ? 'shifted' : ''}`}>
        {currentTool === 'audit' ? (
          <StrategyAudit 
  onStartAudit={onStrategyAudit}
  onStartOriginalAudit={onOriginalStrategyAudit}
  hasExistingAudit={hasExistingAudit}
  auditData={auditData}
  latestAuditPDFData={latestAuditPDFData}  // <-- Add this
  auditHistory={auditHistory}
  setAuditHistory={setAuditHistory}
/>
        ) : (
          <StrategyCreator 
            onStartCreator={onStrategyCreator}
            hasExistingStrategy={hasExistingStrategy}
          />
        )}
      </div>
    </div>
  );
};

export default ToolsPage;