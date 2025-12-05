import React, { forwardRef } from 'react';
import './Header.css';
import HBRLogo from '../HBRLogo/HBRLogo';
import ChatBot from '../ChatBot/ChatBot';
import ArticleActions from '../ArticleActions/ArticleActions';

interface HeaderProps {
  onChatToggle: (isOpen: boolean) => void;
  onNavigate: (articleId: string) => void;
  currentArticleTitle: string;
  isHighlighterActive: boolean;
  onHighlighterToggle: (active: boolean) => void;
  onStrategyAudit?: () => void;
  onStrategyCreator?: () => void;
  onPageChange: (page: 'articles' | 'tools' | 'value-curves', tool?: 'audit' | 'creator') => void;
  currentPage: 'articles' | 'tools' | 'value-curves';
  currentArticle: string;
  currentTool: 'audit' | 'creator';
  onTriggerPDF?: () => void;
  setAuditHistory: React.Dispatch<React.SetStateAction<{ content: string; date: string }[]>>;
  onAction: (action: 'summarize' | 'apply' | 'talking-points' | 'podcast') => void;
  onSummarize?: () => void;
  setCurveHistory: React.Dispatch<
    React.SetStateAction<
      { chartDataURL: string; summary: string; date: string }[]
    >
  >;
}

type HeaderRef = {
  startStrategyAudit: () => void;
  startStrategyCreator: () => void;
};

const Header = forwardRef<HeaderRef, HeaderProps>(({
  onChatToggle, 
  onNavigate, 
  currentArticleTitle,
  isHighlighterActive,
  onHighlighterToggle,
  onStrategyAudit,
  onStrategyCreator,
  onPageChange,
  currentPage,
  currentArticle,
  currentTool,
  onTriggerPDF,
  setAuditHistory,
  setCurveHistory,
  onAction,
  onSummarize
}, ref) => {
  const [isMenuOpen, setIsMenuOpen] = React.useState(false);

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  const handleArticleNavigation = (articleId: string) => {
    onPageChange('articles');
    window.location.hash = articleId;
    onNavigate(articleId);
  };

  return (
    <header className="header">
      <div className="header-container">
        <div className="logo-container">
          <HBRLogo />
        </div>

        <button className="mobile-menu-button" onClick={toggleMenu}>
          <span className={`hamburger ${isMenuOpen ? 'open' : ''}`}></span>
        </button>

        <nav className={`main-navigation ${isMenuOpen ? 'open' : ''}`}>
          <ul className="nav-links">
            <li className="nav-item">
              <span
                className={`nav-link articles-link ${
                  currentPage === 'articles' && currentArticle ? 'sub-active' : ''
                }`}>
                Articles
              </span>

              <div className="dropdown-menu">
                <a 
                  href="#stress-test" 
                  className={`dropdown-item ${currentArticle === 'stress-test' ? 'active' : ''}`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleArticleNavigation('stress-test');
                  }}
                >
                  Strategy
                </a>
                <a 
                  href="#discipline-of-innovation" 
                  className={`dropdown-item ${currentArticle === 'discipline-of-innovation' ? 'active' : ''}`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleArticleNavigation('discipline-of-innovation');
                  }}
                >
                  Innovation
                </a>
              </div>
            </li>
            <li className="nav-item">
              <a
                href="#strategy-audit-tool"
                className={`nav-link ${currentPage === 'tools' && currentTool === 'audit' ? 'active' : ''}`}
                onClick={(e) => {
                  e.preventDefault();
                  onPageChange('tools', 'audit');
                }}
              >
                Strategy Audit
              </a>
            </li>
            <li className="nav-item">
              <a
                href="#value-curves"
                className={`nav-link ${currentPage === 'value-curves' ? 'active' : ''}`}
                onClick={(e) => {
                  e.preventDefault();
                  onPageChange('value-curves');
                }}
              >
                Value Curves
              </a>
            </li>
          </ul>
        </nav>

        <div className="header-actions">
          <ChatBot 
            ref={ref}
            onToggle={onChatToggle}
            onNavigate={onNavigate}
            currentArticleTitle={currentArticleTitle}
            isHighlighterActive={isHighlighterActive}
            onHighlighterToggle={onHighlighterToggle}
            onStrategyAudit={onStrategyAudit}
            onStrategyCreator={onStrategyCreator}
            onPageChange={onPageChange}
            onTriggerPDF={onTriggerPDF}
            setAuditHistory={setAuditHistory}
            setCurveHistory={setCurveHistory}
          />
        </div>

        {currentPage === 'articles' && (
          <div className="sticky-tab">
            <ArticleActions onAction={onAction} onSummarize={onSummarize} />
          </div>
        )}
      </div>
    </header>
  );
});

export default Header;