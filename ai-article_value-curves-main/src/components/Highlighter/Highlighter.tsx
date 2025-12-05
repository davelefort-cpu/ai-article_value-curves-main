import React, { useEffect, useState } from 'react';
import { Highlighter as HighlighterIcon, Copy, Sparkles, X, HelpCircle, Layers, Share2 } from 'lucide-react';
import ShareModal from '../ShareModal/ShareModal';
import './Highlighter.css';
import { articles } from '../../data/articles';

interface HighlighterProps {
  isActive: boolean;
  onToggle: () => void;
  onAskAI: (text: string, action?: 'explain' | 'idea' | 'takeAction' | 'dive-deeper') => void;
  articleKey: string;
}

interface ContextMenuPosition {
  x: number;
  y: number;
  text: string;
}

const Highlighter: React.FC<HighlighterProps> = ({ isActive, onToggle, onAskAI, articleKey }) => {
  const [contextMenu, setContextMenu] = useState<ContextMenuPosition | null>(null);
  const [isMenuHovered, setIsMenuHovered] = useState(false);
  const [isTextHovered, setIsTextHovered] = useState(false);
  const [menuTimeout, setMenuTimeout] = useState<NodeJS.Timeout | null>(null);
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareText, setShareText] = useState('');
  const [highlightedText, setHighlightedText] = useState('');

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (contextMenu && !isMenuHovered && !(event.target as Element).closest('.highlight-context-menu')) {
        setContextMenu(null);
      }
    };

    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [contextMenu, isMenuHovered]);

const addHighlightListeners = (highlightSpan: HTMLElement) => {
  const handleMouseEnter = () => {
    if (menuTimeout) {
      clearTimeout(menuTimeout);
      setMenuTimeout(null);
    }
    setIsTextHovered(true);
    const rect = highlightSpan.getBoundingClientRect();
    setContextMenu({
      x: rect.left + rect.width / 2,
      y: rect.top,
      text: highlightSpan.dataset.highlightText || highlightSpan.textContent || ''
    });
  };

  const handleMouseLeave = () => {
    setIsTextHovered(false);
  };

  highlightSpan.addEventListener('mouseenter', handleMouseEnter);
  highlightSpan.addEventListener('mouseleave', handleMouseLeave);
};
  
  useEffect(() => {
    const articleContent = document.querySelector('.article-content');
    if (articleContent) {
      if (isActive) {
        articleContent.classList.add('highlighter-active');
      } else {
        articleContent.classList.remove('highlighter-active');
      }
    }
  }, [isActive]);

  useEffect(() => {
    if (!isMenuHovered && !isTextHovered && contextMenu) {
      const timeout = setTimeout(() => {
        setContextMenu(null);
      }, 300);
      setMenuTimeout(timeout);
      return () => clearTimeout(timeout);
    }
  }, [isMenuHovered, isTextHovered, contextMenu]);

  useEffect(() => {
  if (!isActive) return;  // Only attach the listener if active

  const handleSelection = () => {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed) return;

  const range = selection.getRangeAt(0);
  if (!range) return;

  const articleContent = document.querySelector('.article-content');

  // 🚨 Don't clear selection outside article content; just exit
  if (!articleContent?.contains(range.commonAncestorContainer)) {
    return; // Let browser handle text selection elsewhere naturally
  }

  // Highlighting logic (unchanged)
  // 1. Handle single-node selection
  if (range.startContainer === range.endContainer && range.startContainer.nodeType === Node.TEXT_NODE) {
    const span = document.createElement('span');
    span.className = 'highlighted-text';
    range.surroundContents(span);

    span.dataset.highlightText = span.textContent || '';
    addHighlightListeners(span);

    const rect = span.getBoundingClientRect();
    setContextMenu({
      x: rect.left + rect.width / 2,
      y: rect.top,
      text: span.textContent || ''
    });

    selection.removeAllRanges();
    return;
  }

  // Multi-node selection logic (unchanged)
  const walker = document.createTreeWalker(
    range.commonAncestorContainer,
    NodeFilter.SHOW_TEXT,
    {
      acceptNode: (node) => {
        const nodeRange = document.createRange();
        nodeRange.selectNodeContents(node);
        return nodeRange.compareBoundaryPoints(Range.END_TO_START, range) < 0 &&
               nodeRange.compareBoundaryPoints(Range.START_TO_END, range) > 0
               ? NodeFilter.FILTER_ACCEPT
               : NodeFilter.FILTER_REJECT;
      }
    }
  );

  const nodesToHighlight: Node[] = [];
  while (walker.nextNode()) {
    nodesToHighlight.push(walker.currentNode);
  }

  let accumulatedText = '';
  nodesToHighlight.forEach((node) => {
    const span = document.createElement('span');
    span.className = 'highlighted-text';
    const nodeRange = document.createRange();
    nodeRange.selectNodeContents(node);
    if (node === range.startContainer) nodeRange.setStart(node, range.startOffset);
    if (node === range.endContainer) nodeRange.setEnd(node, range.endOffset);
    nodeRange.surroundContents(span);
const parentTag = (node.parentElement?.tagName || '').toLowerCase();
const text = span.textContent?.trim() || '';

if (parentTag === 'p' || parentTag === 'h2' || parentTag === 'h3') {
  accumulatedText += text + '\n\n';  // Paragraph or heading → add double line break
} else {
  accumulatedText += text + ' ';     // Inline → add space
}
    span.dataset.highlightText = accumulatedText.trim();
    addHighlightListeners(span);
  });

    // 🔥 Add this here, right after the loop:
setHighlightedText(accumulatedText.trim());

  document.querySelectorAll('.highlighted-text').forEach((span) => {
    (span as HTMLElement).dataset.highlightText = accumulatedText.trim();
  });

  if (nodesToHighlight.length > 0) {
    const firstSpan = nodesToHighlight[0].parentNode as HTMLElement;
    const rect = firstSpan.getBoundingClientRect();
    setContextMenu({
      x: rect.left + rect.width / 2,
      y: rect.top,
      text: accumulatedText.trim()
    });
  }

  selection.removeAllRanges();
};

  document.addEventListener('mouseup', handleSelection);
  return () => document.removeEventListener('mouseup', handleSelection);
}, [isActive, menuTimeout]);

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setContextMenu(null);
      setIsMenuHovered(false);
    } catch (err) {
      console.error('Failed to copy text:', err);
    }
  };

  const handleShare = (text: string) => {
    setShareText(text);
    setShowShareModal(true);
    setContextMenu(null);
    setIsMenuHovered(false);
  };

  const handleClearHighlight = (text: string) => {
  const highlights = document.querySelectorAll('.highlighted-text');
  highlights.forEach(highlight => {
    const spanElement = highlight as HTMLElement;
    if (spanElement.dataset.highlightText === text) {
      const parent = highlight.parentNode;
      if (parent) {
        parent.replaceChild(document.createTextNode(highlight.textContent || ''), highlight);
      }
    }
  });
  setContextMenu(null);
  setIsMenuHovered(false);
};

  return (
    <>
      

      {contextMenu && (
        <div 
          className={`highlight-context-menu ${(!isMenuHovered && !isTextHovered) ? 'fade-out' : ''}`}
          style={{ 
            position: 'fixed',
            left: `${contextMenu.x - 140}px`,
            top: `${contextMenu.y - 40}px`
          }}
          onMouseEnter={() => {
            setIsMenuHovered(true);
            if (menuTimeout) {
              clearTimeout(menuTimeout);
              setMenuTimeout(null);
            }
          }}
          onMouseLeave={() => {
            setIsMenuHovered(false);
          }}
        >
          <button onClick={() => onAskAI(contextMenu.text)}>
            <Sparkles size={16} />
            Ask AI
          </button>
          <div className="menu-divider" />
          <button onClick={() => onAskAI(contextMenu.text, 'explain')}>
            <HelpCircle size={16} />
            Explain
          </button>
          <div className="menu-divider" />
          <button onClick={() => onAskAI(contextMenu.text, 'dive-deeper')}>
            <Layers size={16} />
            Dive Deeper
          </button>
          <div className="menu-divider" />
          <button onClick={() => handleShare(contextMenu.text)}>
            <Share2 size={16} />
            Share
          </button>
          <div className="menu-divider" />
          <button onClick={() => handleCopy(contextMenu.text)}>
            <Copy size={16} />
            Copy
          </button>
          <div className="menu-divider" />
          <button onClick={() => handleClearHighlight(contextMenu.text)}>
            <X size={16} />
            Clear
          </button>
        </div>
      )}

      {showShareModal && (
  <ShareModal 
    text={shareText}
    articleTitle={articles[articleKey].title}
    authorName={articles[articleKey].author}
    onClose={() => setShowShareModal(false)}
  />
)}
    </>
  );
};

export default Highlighter;