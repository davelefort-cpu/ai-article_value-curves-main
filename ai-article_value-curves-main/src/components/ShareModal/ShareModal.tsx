import React, { useState, useRef, useEffect } from 'react';
import { X } from 'lucide-react';
import './ShareModal.css';

interface ShareModalProps {
  text: string;
  articleTitle: string;
  authorName: string;
  onClose: () => void;
}

const ShareModal: React.FC<ShareModalProps> = ({ text, articleTitle, authorName, onClose }) => {
const [shareText, setShareText] = useState(`${text}\n\n— ${authorName} (from HBR's "${articleTitle}")`);
const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const resizeTextarea = () => {
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto'; // reset
        textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, window.innerHeight * 0.6) + 'px';
      }
    };

    resizeTextarea(); // on mount
  }, [shareText]); // also runs when the text is updated

  const handleShare = (platform: 'facebook' | 'linkedin' | 'twitter') => {
  const encodedText = encodeURIComponent(shareText);
  const url = encodeURIComponent(window.location.href);

  let shareUrl = '';
  if (platform === 'facebook') {
    shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${url}`;
  } else if (platform === 'linkedin') {
    shareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${url}`;
  } else if (platform === 'twitter') {
    shareUrl = `https://twitter.com/intent/tweet?text=${encodedText}%20${url}`;
  }

  window.open(shareUrl, '_blank', 'width=600,height=400');
  onClose();
};

  return (
    <div className="share-modal-overlay" onClick={onClose}>
      <div className="share-modal" onClick={e => e.stopPropagation()}>
        <div className="share-modal-header">
          <h3 className="share-modal-title">Share Content</h3>
          <button className="close-button" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <div className="share-modal-content">
          <textarea
            ref={textareaRef}
            className="share-text-area"
            value={shareText}
            onChange={e => setShareText(e.target.value)}
            placeholder="Edit your text here..."
          />
        </div>
        <div className="share-buttons">
          <button className="share-button facebook" onClick={() => handleShare('facebook')}>
            Facebook
          </button>
          <button className="share-button linkedin" onClick={() => handleShare('linkedin')}>
            LinkedIn
          </button>
          <button className="share-button twitter" onClick={() => handleShare('twitter')}>
            X
          </button>
        </div>
      </div>
    </div>
  );
};

export default ShareModal;