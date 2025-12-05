import React, { useEffect } from 'react';
import DisciplineOfInnovation from '../Articles/DisciplineOfInnovation';
import StressTest from '../Articles/StressTest';
import './ArticleContent.css';

interface ArticleContentProps {
  articleId: string;
  isHighlighterActive: boolean;
}

const ArticleContent: React.FC<ArticleContentProps> = ({ articleId, isHighlighterActive }) => {
  useEffect(() => {
    const articleContent = document.querySelector('.article-content');
    if (articleContent) {
      if (isHighlighterActive) {
        articleContent.classList.add('highlighter-active');
      } else {
        articleContent.classList.remove('highlighter-active');
      }
    }
  }, [isHighlighterActive]);

  // Add initial class on mount
  useEffect(() => {
    const articleContent = document.querySelector('.article-content');
    if (articleContent) {
      articleContent.classList.add('highlighter-active');
    }
  }, []);

  switch (articleId) {
    case 'discipline-of-innovation':
      return <DisciplineOfInnovation />;
    case 'stress-test':
      return <StressTest />;
    default:
      return null;
  }
};

export default ArticleContent;