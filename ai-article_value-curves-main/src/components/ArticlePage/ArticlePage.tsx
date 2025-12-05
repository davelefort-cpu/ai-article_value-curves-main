import React, { forwardRef, useState, useEffect } from 'react';
import ArticleHeader from '../ArticleHeader/ArticleHeader';
import ArticleContent from '../ArticleContent/ArticleContent';
import RecommendedArticles from '../RecommendedArticles/RecommendedArticles';
import ReadingProgress from '../ReadingProgress/ReadingProgress';
import AudioPlayer from '../AudioPlayer/AudioPlayer';
import './ArticlePage.css';
import { articles } from '../../data/articles'; // Assuming you moved articles into data/articles.ts

interface ArticlePageProps {
  onChatToggle: (isOpen: boolean) => void;
  isChatOpen: boolean;
  currentArticle: string;
  onPageChange: (page: 'articles' | 'tools') => void;
  onNavigate: (articleId: string) => void;
  isAudioPlaying: boolean;
  setIsAudioPlaying: (playing: boolean) => void;
}

const ArticlePage = forwardRef<{ 
  startStrategyAudit: () => void;
  handleAskAI: (text: string, action?: 'explain' | 'idea' | 'takeAction' | 'dive-deeper' | 'apply' | 'talking-points') => void;
}, ArticlePageProps>(({ 
  onChatToggle, 
  isChatOpen,
  currentArticle,
  onPageChange,
  onNavigate,
  isAudioPlaying,
  setIsAudioPlaying
}, ref) => {
  const [isHighlighterActive, setIsHighlighterActive] = useState(false);
  const [key, setKey] = useState(0);

  useEffect(() => {
    setKey(prev => prev + 1);

    const timeout = setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }, 300);

    return () => clearTimeout(timeout);
  }, [currentArticle]);

  const currentArticleData = articles[currentArticle as keyof typeof articles];

  const handleSummarize = () => {
    onChatToggle(true);
    if (ref && 'current' in ref && ref.current) {
      const chatBot = ref.current as any;
      if (chatBot.handleAskAI && currentArticleData) {
        chatBot.handleAskAI(currentArticleData.summary);
      }
    }
  };

  const handleAction = (action: 'summarize' | 'podcast' | 'talking-points' | 'apply') => {
    if (action === 'summarize') {
      handleSummarize();
    } else if (action === 'apply') {
      onChatToggle(true);
      if (ref && 'current' in ref && ref.current) {
        const chatBot = ref.current as any;
        if (chatBot.handleAskAI) {
          chatBot.handleAskAI('', 'apply');
        }
      }
    } else if (action === 'talking-points') {
      onChatToggle(true);
      if (ref && 'current' in ref && ref.current && currentArticleData) {
        const chatBot = ref.current as any;
        if (chatBot.handleAskAI) {
          chatBot.handleAskAI(currentArticleData.talkingPoints);
        }
      }
    } else if (action === 'podcast') {
      setIsAudioPlaying(true);
    }
  };

  if (!currentArticleData) {
    return null;
  }

  return (
    <div className="page-layout">
      <div className="article-wrapper">
        <div className="article-page">
          <div className={`content-container ${isChatOpen ? 'shifted' : ''}`}>
            <div className="article-container">
              <div className="article-body" key={key}>
                <ArticleHeader 
                  title={currentArticleData.title}
                  author={currentArticleData.author}
                  category={currentArticleData.category}
                  date={currentArticleData.date}
                  onSummarize={handleSummarize}
                  onAction={handleAction}
                />
                <ArticleContent 
                  articleId={currentArticle}
                  isHighlighterActive={isHighlighterActive}
                />
                <RecommendedArticles 
                  currentArticle={currentArticle}
                  onPageChange={onPageChange}
                  onNavigate={onNavigate}
                />
              </div>
            </div>
          </div>
          <ReadingProgress />
          {isAudioPlaying && currentArticleData.audioUrl && (
            <AudioPlayer
              audioUrl={currentArticleData.audioUrl}
              title={currentArticleData.title}
              onClose={() => setIsAudioPlaying(false)}
              isChatOpen={isChatOpen}
            />
          )}
        </div>
      </div>

      <div className="chat-panel">
        {/* Chat bot would render here */}
      </div>
    </div>
  );
});

export default ArticlePage;