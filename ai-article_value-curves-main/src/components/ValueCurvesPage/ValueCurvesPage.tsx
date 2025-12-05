import React, { useState, useEffect } from 'react';
import { Trash2 } from 'lucide-react';
import './ValueCurvesPage.css';

interface ValueCurvesPageProps {
  isChatOpen: boolean;
  onStart: (isRestart: boolean) => void;
  curveHistory: { chartDataURL: string; summary: string; date: string; display: string; pdfURL: string;}[];
  setCurveHistory: React.Dispatch<
    React.SetStateAction<
      {
        chartDataURL: string;
        summary: string;
        date: string;
        display: string;
        pdfURL: string;
      }[]
    >
  >;       
}

const ValueCurvesPage: React.FC<ValueCurvesPageProps> = ({
  isChatOpen,
  onStart,
  curveHistory,
  setCurveHistory,
}) => {
  /* ➊  initialise from history */
  const [hasStartedVC, setHasStartedVC] = useState(false);

  // 2️⃣ Sync the button state when the user *actually* starts/restarts:
  useEffect(() => {
    // If they click Start (and generates history), we flip this on.
    // We deliberately do NOT auto-flip it just because history exists on load.
    if (curveHistory.length === 0) {
      setHasStartedVC(false);
    }
  }, [curveHistory.length]);
 
  const handleStartExercise = () => {
    onStart(hasStartedVC);          // true ➔ restart,  false ➔ first start
    if (!hasStartedVC) setHasStartedVC(true);
  };

  return (
    <div className="value-curves-page">
      <div className={`value-curves-container ${isChatOpen ? 'shifted' : ''}`}>
        <div className="value-curves-content">
          <div className="value-curves-header">
            <h1 className="tools-title">Value Curves</h1>
            <p className="tools-description">
              <strong>See where you’re falling short of your competitors—and where there are opportunities for growth.</strong> Some companies make their strategy all about staying ahead of the competition. But companies that see higher growth instead innovate in ways that diverges from the competition. Use this AI-based tool to gauge where you currently stand against your competitors on the factors that matter most to your customers, and to see what opportunities there may be to provide value to them in ways that your competitors don’t. It’s simple to create and easy to refer back to analyze or support your case for strategic changes. This exercise should take 20 minutes.
            </p>
             <p className="tools-description"></p>
            <div className="tools-bullets">
              <p><strong>This tool provides:</strong></p>
              <ul>
                <li>A clear visual image of your position against your competitors</li>
                <li>An analysis of your position and suggestions for potential opportunities for growth</li>
                <li>Curated resources from HBR</li>
                <li>A shareable image and summary to share with stakeholder</li>
              </ul>
            </div>
            
            <div className="strategy-buttons">
              <button
                className={`strategy-button primary ${
                  hasStartedVC ? 'outlined' : ''
                }`}
                onClick={handleStartExercise}
              >
                {hasStartedVC
                  ? 'Restart Value Curves Audit'
                  : 'Start Value Curves Audit'}
              </button>
            </div>
          </div>

{/* ───────── Recent Curves panel ───────── */}
{/* ValueCurvesPage.tsx */}

{curveHistory.length > 0 && (
  <div className="recent-curves">
    <div style={{ marginTop: '55px', marginBottom: '25px', paddingBottom: '.25rem', borderBottom: '1px solid #CCCCCC' }}>
        <h3 style={{ color: 'black', fontSize: '1.4rem', margin: 0, fontWeight: 'bold' }}>Recent Curves:</h3>
    </div>
    <ul>
  {curveHistory.map((c, i) => {
  // 1. parse the ISO date
  const dateObj = new Date(c.date);
  const day   = String(dateObj.getDate()).padStart(2, '0');
  const month = dateObj
    .toLocaleString('en-US', { month: 'short' })
    .toUpperCase();             // e.g. "MAY"
  const year  = dateObj.getFullYear();
  const formattedDate = `${day}-${month}-${year}`;  // → "12-MAY-2025"

  // 2. strip off any old “( … )” from your c.display
  const prefix = c.display.includes('(')
    ? c.display.split('(')[0].trim()
    : c.display;

  // 3. re-assemble your title
  const titleWithDate = `${prefix} (${formattedDate})`;

  return (
    <li key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
      <a
        href={c.pdfURL}
        download={`${titleWithDate}.pdf`}
        title="Download full PDF (chart + insights)"
        style={{
          color: '#007BFF',
          fontSize: '1.1rem',
          padding: '0 0 15px 0',
          textDecoration: 'underline',
          flex: 1
        }}
      >
        {titleWithDate}
      </a>
      <button
        aria-label="Delete this curve"
        style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
        onClick={() => setCurveHistory(prev => prev.filter((_, idx) => idx !== i))}
      >
        <Trash2 size={16} opacity=".2" />
      </button>
    </li>
  );
})}

</ul>


  </div>
)}



          
        </div>
      </div>
    </div>
  );
};

export default ValueCurvesPage;