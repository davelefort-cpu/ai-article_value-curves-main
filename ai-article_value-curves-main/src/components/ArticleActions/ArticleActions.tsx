import React, { useState, useEffect, useRef } from 'react';
import { ChevronDown, BookOpen, Lightbulb, MessageSquare, Rocket, Zap, ClipboardCheck, Headphones } from 'lucide-react';
import './ArticleActions.css';

interface ArticleActionsProps {
  onAction: (action: 'summarize' | 'apply' | 'talking-points' | 'podcast') => void;
  onSummarize?: () => void;
}

const ArticleActions: React.FC<ArticleActionsProps> = ({ onAction, onSummarize }) => {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const actions = [
    { id: 'summarize', icon: BookOpen, label: 'Summarize' },
    { id: 'podcast', icon: Headphones, label: 'Podcast' },
    { id: 'talking-points', icon: MessageSquare, label: 'Talking Points' },
    { id: 'apply', icon: ClipboardCheck, label: 'Apply' },
  ];

  return (
    <div className="article-actions" ref={menuRef}>
      <button 
        className="actions-button"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Article Actions"
      >
        <span>Article Actions</span>
        <ChevronDown 
          size={16} 
          className={`transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {isOpen && (
        <div className="actions-menu">
          {actions.map(({ id, icon: Icon, label }, index) => (
            <React.Fragment key={id}>
              <button
                className="action-item"
                onClick={() => {
                  if (id === 'summarize' && onSummarize) {
                    onSummarize();
                  } else {
                    onAction(id as 'summarize' | 'apply' | 'talking-points' | 'podcast');
                  }
                  setIsOpen(false);
                }}
              >
                <Icon size={16} />
                <span>{label}</span>
              </button>
              {index < actions.length - 1 && <div className="menu-divider" />}
            </React.Fragment>
          ))}
        </div>
      )}
    </div>
  );
};

export default ArticleActions;