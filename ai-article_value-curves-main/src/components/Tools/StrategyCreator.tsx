import React from 'react';
import { Target, ArrowRight } from 'lucide-react';

interface StrategyCreatorProps {
  onStartCreator: (context?: string) => void;
  hasExistingStrategy: boolean;
}

const StrategyCreator: React.FC<StrategyCreatorProps> = ({ onStartCreator, hasExistingStrategy }) => {
  const handleStartCreator = (e: React.MouseEvent, type?: 'division' | 'expansion') => {
    e.preventDefault();
    if (type === 'division') {
      onStartCreator("Help me frame a Winning Aspiration for my division");
    } else if (type === 'expansion') {
      onStartCreator("We're debating expansion—run me through Where‑to‑Play choices");
    } else {
      onStartCreator();
    }
  };

  return (
    <div className="tools-content">
      <div className="tools-header">
        <h1 className="tools-title">Strategy Creator</h1>
        <p className="tools-description">
          Build a winning strategy using the Playing to Win framework from A.G. Lafley and Roger Martin. Our AI-powered assistant will guide you through creating a coherent and actionable strategy.
        </p>
      </div>

      <div className="strategy-buttons">
        <button 
          className="strategy-button outline border-[0px]" 
          onClick={(e) => handleStartCreator(e, 'division')}
        >
          Division Strategy
        </button>
        
        <button 
          className="strategy-button outline border-[0px]" 
          onClick={(e) => handleStartCreator(e, 'expansion')}
        >
          Expansion-focused Strategy
        </button>
        
        <button 
          className="strategy-button primary" 
          onClick={(e) => handleStartCreator(e)}
        >
          {hasExistingStrategy ? 'Start Again' : 'Create Strategy'}
        </button>
      </div>
    </div>
  );
};

export default StrategyCreator;