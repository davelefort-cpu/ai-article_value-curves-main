import React from 'react';
import './RecommendedArticles.css';

interface ArticleProps {
  image: string;
  category: string;
  title: string;
  path?: string;
  onClick?: () => void;
}

interface RecommendedArticlesProps {
  onPageChange: (page: 'articles' | 'tools') => void;
  onNavigate: (articleId: string) => void;
}

const ArticleCard: React.FC<ArticleProps> = ({ image, category, title, path, onClick }) => {
  return (
    <div 
      className="article-card"
      onClick={onClick}
      style={{ cursor: path ? 'pointer' : 'default' }}
    >
      <div className="article-card-image">
        <img src={image} alt={title} />
      </div>
      <div className="article-card-content">
        <div className="article-card-category">{category}</div>
        <h3 className="article-card-title">{title}</h3>
      </div>
    </div>
  );
};

const RecommendedArticles: React.FC<RecommendedArticlesProps> = ({ onPageChange, onNavigate }) => {
  const articles = [
    {
      image: "https://images.squarespace-cdn.com/content/v1/5c40908775f9eedfed16f084/1745674879408-S7JIP0QYGHIT9LZ0P1ZZ/innovation.png?format=1000w",
      category: "Innovation",
      title: "The Discipline of Innovation",
      path: "discipline-of-innovation"
    },
    {
      image: "https://images.squarespace-cdn.com/content/v1/5c40908775f9eedfed16f084/1745673590757-6FWMUPTF15OR82KU9G0I/7Q.png?format=1000w",
      category: "Strategy",
      title: "Stress-Test Your Strategy: The 7 Questions to Ask",
      path: "stress-test"
    },
    {
      image: "https://images.squarespace-cdn.com/content/v1/5c40908775f9eedfed16f084/1745672684158-JM7UOARHE6N91VRZQ5CF/tariffs.png?format=1000w",
      category: "Tariffs",
      title: "Understanding the Global Macroeconomic Impacts of Trump's Tariffs"
    },
    {
      image: "https://images.squarespace-cdn.com/content/v1/5c40908775f9eedfed16f084/1745672860765-FHCM9RTM9J0O2QQLOWXF/podcast.png?format=1000w",
      category: "Podcast",
      title: "When One of Your Employees Is Working Against You"
    }
  ];

  return (
    <div className="recommended-articles">
      <h2 className="recommended-heading">Recommended For You</h2>
      <div className="articles-grid">
        {articles.map((article, index) => (
          <ArticleCard 
            key={index}
            image={article.image}
            category={article.category}
            title={article.title}
            path={article.path}
            onClick={() => {
              if (article.path) {
                onPageChange('articles');
                window.location.hash = article.path;
                onNavigate(article.path);
              }
            }}
          />
        ))}
      </div>
    </div>
  );
};

export default RecommendedArticles;