import React from 'react';
import { Twitter, Linkedin, Share2, Bookmark, Download, Copy, Printer } from 'lucide-react';
import './ShareOptions.css';

const ShareOptions: React.FC = () => {
  return (
    <div className="share-options">
      <div className="share-option">
        <button className="share-button gift">
          <span className="gift-icon">🎁</span>
          <span className="button-text">Gift Article</span>
        </button>
      </div>
      
      <div className="share-option">
        <button className="share-button twitter">
          <Twitter size={18} />
          <span className="button-text">Post</span>
        </button>
      </div>
      
      <div className="share-option">
        <button className="share-button facebook">
          <span className="fb-icon">ƒ</span>
          <span className="button-text">Post</span>
        </button>
      </div>
      
      <div className="share-option">
        <button className="share-button linkedin">
          <Linkedin size={18} />
          <span className="button-text">Share</span>
        </button>
      </div>
      
      <div className="share-option">
        <button className="share-button save">
          <Bookmark size={18} />
          <span className="button-text">Save</span>
        </button>
      </div>
      
      <div className="share-option">
        <button className="share-button pdf">
          <Download size={18} />
          <span className="button-text">Get PDF</span>
        </button>
      </div>
      
      <div className="share-option">
        <button className="share-button buy">
          <Copy size={18} />
          <span className="button-text">Buy Copies</span>
        </button>
      </div>
      
      <div className="share-option">
        <button className="share-button print">
          <Printer size={18} />
          <span className="button-text">Print</span>
        </button>
      </div>
    </div>
  );
};

export default ShareOptions;