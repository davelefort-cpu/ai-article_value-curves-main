import React, { useState, useEffect, useRef } from 'react';
import ArticlePage from './components/ArticlePage/ArticlePage';
import ToolsPage from './components/ToolsPage/ToolsPage';
import ValueCurvesPage from './components/ValueCurvesPage/ValueCurvesPage';
import Header from './components/Header/Header';
import './App.css';
import { articles } from './data/articles';

function App() {
  const [isChatOpen, setIsChatOpen] = useState(true);
  const [currentPage, setCurrentPage] = useState<'articles' | 'tools' | 'value-curves'>('articles');
  const [currentArticle, setCurrentArticle] = useState('stress-test');
  const [currentTool, setCurrentTool] = useState<'audit' | 'creator'>('audit');
  
  const [hasExistingAudit, setHasExistingAudit] = useState(false);
  const [hasExistingStrategy, setHasExistingStrategy] = useState(false);
  const [showPDFButton, setShowPDFButton] = useState(false);
  const chatBotRef = React.useRef<{ 
  startStrategyAudit: () => void;
  startStrategyCreator: () => void;
  startOriginalStrategyAudit: () => void;
  startValueCurves: () => void;
  handleAskAI: (text: string, action?: string) => void;
}>(null);
  const [latestAuditPDFData, setLatestAuditPDFData] = useState<string | null>(null);
  
  // 🔸 ADDED – convenient type alias used in both App & ChatBot
  type CurveHistoryItem = {
    chartDataURL: string;
    summary:      string;
    date:         string;
    pdfURL:       string;
    display:      string;
  };

  // 🔸 ADDED – keys you’ll see in DevTools > Application > Local Storage
  const CURVE_KEY = 'hbr:valueCurves';
  const AUDIT_KEY = 'hbr:auditHistory';

  // 🔸 ADDED – lazy initialisers pull from localStorage once, on load
  const [curveHistory, setCurveHistory] = useState<CurveHistoryItem[]>(
    () => JSON.parse(localStorage.getItem(CURVE_KEY) || '[]')
  );

  const [auditHistory, setAuditHistory] = useState<{ content: string; date: string }[]>(
    () => JSON.parse(localStorage.getItem(AUDIT_KEY) || '[]')
  );

  /* -------------------------------------------------------------
   *  2️⃣  Anytime the arrays change → save them back to storage
   * ----------------------------------------------------------- */
  useEffect(() => {
    localStorage.setItem(CURVE_KEY, JSON.stringify(curveHistory));
  }, [curveHistory]);

  useEffect(() => {
    localStorage.setItem(AUDIT_KEY, JSON.stringify(auditHistory));
  }, [auditHistory]);

  

  /* ===== everything below this point is exactly what you had ===== */

  const [isTransitioning, setIsTransitioning] = useState(false);
  const [isHighlighterActive, setIsHighlighterActive] = useState(true);
  
  
  
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);

  


const handleAction = (action: 'summarize' | 'apply' | 'talking-points' | 'podcast') => {
  const article = currentArticle;
  const currentArticleData = articles[article as keyof typeof articles];

  if (!chatBotRef.current || !currentArticleData) return;

  switch (action) {
    case 'summarize':
      setIsChatOpen(true);
      chatBotRef.current.handleAskAI?.(currentArticleData.summary);
      break;

    case 'apply':
      setIsChatOpen(true);
      chatBotRef.current.handleAskAI?.('', 'apply');
      break;

    case 'talking-points':
      setIsChatOpen(true);
      chatBotRef.current.handleAskAI?.(currentArticleData.talkingPoints);
      break;

    case 'podcast':
      setIsAudioPlaying(true);
      break;
  }
};

const handleSummarize = () => {
  handleAction('summarize');
};

  const sampleAuditData = {
    primaryCustomer: "Primary Customer: SMB (Small and Medium-sized Business) executives—specifically founders, CEOs, and senior leadership in growth-stage companies who are seeking to scale operations, develop leadership skills, and build resilient organizations. Rationale: These leaders face unique growth challenges but often lack structured coaching resources typically available to larger enterprises.",
    coreValues: "Core Values Prioritized: Accessibility: Make high-quality executive coaching available to underserved SMB leaders. Practical Impact: Focus on actionable insights and frameworks that drive measurable results. Human-Centered: Blend AI-driven insights with human coaching to ensure empathy and contextual relevance. Tradeoff Example: If forced to choose, prioritize practical impact over theoretical learning, ensuring that coaching leads to tangible outcomes.",
    performanceVariables: "Key Metrics: Client Growth Metrics: Revenue growth, employee retention, leadership capability improvements (self-reported and 360-feedback). Coaching Engagement: Session attendance, completion rates, and satisfaction scores (NPS). Learning Outcomes: Skill application rates and business impact assessments (e.g., decision-making improvements, goal attainment).",
    boundaries: "Boundaries: Stay focused on SMBs (10–500 employees); do not stretch into large enterprise coaching. Emphasize leadership and organizational growth—not personal life coaching. Use AI-enhanced coaching tools, but always offer a human-in-the-loop experience. Why: This ensures product-market fit and avoids dilution of the brand and expertise.",
    creativeTension: "Creative Tension Mechanisms: Regularly challenge coaching frameworks through data analysis to ensure relevance across different SMB industries. Encourage coaches to experiment with new tools (e.g., AI-generated insights, leadership simulations). Set stretch goals for client impact (e.g., % increase in leadership effectiveness).",
    commitment: "Purpose: To empower SMB leaders to scale their businesses with confidence by enhancing their leadership capabilities. Sustaining Commitment: Share client success stories internally and externally. Align product roadmaps, coach training, and client engagements to this purpose. Reward team contributions that directly support SMB client growth.",
    uncertainties: "Top Strategic Uncertainties: Will SMB executives trust and adopt AI-assisted coaching? How might economic downturns affect SMB willingness to invest in leadership development? Can we scale personalized coaching without compromising quality? Will competitors enter this niche with lower-cost or freemium models?"
  };

  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.slice(1);
      if (hash === 'strategy-audit-tool' || hash === 'strategy-creator-tool') {
        setCurrentPage('tools');
        setCurrentTool(hash === 'strategy-audit-tool' ? 'audit' : 'creator');
      } else if (hash === 'stress-test' || hash === 'discipline-of-innovation') {
        setCurrentPage('articles');
        setCurrentArticle(hash);
      } else if (hash === 'value-curves') {
        setCurrentPage('value-curves');
      }
    };

    handleHashChange();
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const handlePageChange = (page: 'articles' | 'tools' | 'value-curves', tool?: 'audit' | 'creator') => {
    if (page === currentPage && (!tool || tool === currentTool)) return;

    setIsTransitioning(true);

    setTimeout(() => {
      setCurrentPage(page);
      if (tool) {
        setCurrentTool(tool);
        window.location.hash = tool === 'audit' ? 'strategy-audit-tool' : 'strategy-creator-tool';
      } else if (page === 'value-curves') {
        window.location.hash = 'value-curves';
      }

      window.scrollTo({ top: 0, behavior: 'instant' });
      setIsTransitioning(false);
    }, 300);
  };

  const handleStrategyAudit = () => {
    if (chatBotRef.current) {
      setCurrentPage('tools');
      setCurrentTool('audit');
      window.location.hash = 'strategy-audit-tool';
      setHasExistingAudit(true);
      chatBotRef.current.startStrategyAudit();
    }
  };

  const handleOriginalStrategyAudit = () => {
    if (chatBotRef.current) {
      setCurrentPage('tools');
      setCurrentTool('audit');
      window.location.hash = 'strategy-audit-tool';
      setHasExistingAudit(true);
      chatBotRef.current.startOriginalStrategyAudit();
    }
  };

  const handleStrategyCreator = () => {
    if (chatBotRef.current) {
      setCurrentPage('tools');
      setCurrentTool('creator');
      window.location.hash = 'strategy-creator-tool';
      setHasExistingStrategy(true);
      chatBotRef.current.startStrategyCreator();
    }
  };

  const handleNavigate = (articleId: string) => {
    setIsAudioPlaying(false);
    setCurrentArticle(articleId);
    setCurrentPage('articles');
    window.location.hash = articleId;
  };

  const getCurrentArticleTitle = () => {
    const titles = {
      'stress-test': "Stress-Test Your Strategy: The 7 Questions to Ask",
      'discipline-of-innovation': "The Discipline of Innovation"
    };
    return currentPage === 'articles' ? titles[currentArticle as keyof typeof titles] : 
           currentPage === 'tools' ? (currentTool === 'audit' ? "Strategy Audit" : "Strategy Creator") :
           "Value Curves";
  };

  const handleTriggerPDF = () => {
    setShowPDFButton(true);
    setLatestAuditPDFData(sampleAuditData);
  };

  return (
    <div className={`app ${isChatOpen ? 'chat-open' : ''}`}>
      <Header 
        onChatToggle={setIsChatOpen}
        onNavigate={handleNavigate}
        currentArticleTitle={getCurrentArticleTitle()}
        isHighlighterActive={isHighlighterActive}
        onHighlighterToggle={setIsHighlighterActive}
        onStrategyAudit={handleStrategyAudit}
        onStrategyCreator={handleStrategyCreator}
        onPageChange={handlePageChange}
        currentPage={currentPage}
        currentArticle={currentArticle}
        currentTool={currentTool}
        ref={chatBotRef}
        onTriggerPDF={handleTriggerPDF}
        setAuditHistory={setAuditHistory}
        setCurveHistory={setCurveHistory}
        onAction={handleAction}           
        onSummarize={handleSummarize}     
      />
      <main className={`main-content ${isTransitioning ? 'transitioning' : ''}`}>
        {currentPage === 'articles' ? (
          <ArticlePage 
            onChatToggle={setIsChatOpen} 
            isChatOpen={isChatOpen}
            currentArticle={currentArticle}
            ref={chatBotRef}
            onPageChange={handlePageChange}
            onNavigate={handleNavigate}
            setAuditHistory={setAuditHistory}
            isAudioPlaying={isAudioPlaying}
            setIsAudioPlaying={setIsAudioPlaying}
          />
        ) : currentPage === 'tools' ? (
          <ToolsPage 
            onStrategyAudit={handleStrategyAudit}
            onOriginalStrategyAudit={handleOriginalStrategyAudit}
            onStrategyCreator={handleStrategyCreator}
            isChatOpen={isChatOpen}
            currentTool={currentTool}
            hasExistingAudit={hasExistingAudit}
            hasExistingStrategy={hasExistingStrategy}
            auditData={showPDFButton ? sampleAuditData : undefined}
            latestAuditPDFData={latestAuditPDFData}
            auditHistory={auditHistory}
            setAuditHistory={setAuditHistory}
          />
        ) : (
          <ValueCurvesPage
  isChatOpen={isChatOpen}
  onStart={(isRestart) => chatBotRef.current?.startValueCurves(isRestart)}
            curveHistory={curveHistory}
            setCurveHistory={setCurveHistory}
/>
        )}
      </main>
    </div>
  );
}

export default App;