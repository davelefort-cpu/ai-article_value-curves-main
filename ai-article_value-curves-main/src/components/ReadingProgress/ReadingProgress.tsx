import React, { useEffect, useState } from 'react';
import './ReadingProgress.css';

const ReadingProgress: React.FC = () => {
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const calculateReadingProgress = () => {
      const content = document.querySelector('.article-content');
      if (!content) return;

      const contentBox = content.getBoundingClientRect();
      const contentHeight = contentBox.height;
      const scrollPosition = window.scrollY;
      const windowHeight = window.innerHeight;
      const scrollableHeight = contentHeight - windowHeight;

      if (scrollableHeight <= 0) {
        setWidth(100);
        return;
      }

      const progress = (scrollPosition / scrollableHeight) * 100;
      setWidth(Math.min(Math.max(progress, 0), 100));
    };

    calculateReadingProgress();
    window.addEventListener('scroll', calculateReadingProgress);
    window.addEventListener('resize', calculateReadingProgress);

    return () => {
      window.removeEventListener('scroll', calculateReadingProgress);
      window.removeEventListener('resize', calculateReadingProgress);
    };
  }, []);

  return (
    <div className="reading-progress">
      <div 
        className="reading-progress-bar" 
        style={{ width: `${width}%` }} 
      />
    </div>
  );
};

export default ReadingProgress;