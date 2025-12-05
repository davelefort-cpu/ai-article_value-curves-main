import React from 'react';
import './ArticleHeader.css';
import ArticleActions from '../ArticleActions/ArticleActions';

interface ArticleHeaderProps {
  title: string;
  author: string;
  category: string;
  date: string;
  onSummarize?: () => void;
  onAction: (action: 'summarize' | 'podcast' | 'talking-points' | 'apply') => void;
}

const ArticleHeader: React.FC<ArticleHeaderProps> = ({ 
  title, 
  author, 
  category,
  date,
  onSummarize,
  onAction
}) => {
  const hasSubtitle = title.includes(': ');
  const [mainTitle, subtitle] = hasSubtitle ? title.split(': ') : [title, null];

  return (
    <div className="article-header">
  <div className="article-category-row">
    <div className="article-category">
      <span>{category}</span>
    </div>
    
    {/*<div className="sticky-actions-container">
      <ArticleActions onAction={onAction} onSummarize={onSummarize} />
    </div>*/}
  </div>

  <h1 className="article-title">
    {mainTitle}
    {hasSubtitle && (
      <>
        :
        <br />
        {subtitle}
      </>
    )}
  </h1>

  <div className="article-meta">
    <span className="article-by">by</span>
    <span className="article-author">{author}</span>
  </div>

  <div className="article-publication">
    {date}
  </div>
</div>
  );
};

export default ArticleHeader;