// Message types
export interface Message {
  role: 'user' | 'assistant';
  content: string;
  type?: string;
  context?: string;
}

// Chat history types
export interface ChatHistory {
  content: string;
  date: string;
  stakeholder?: string;
}

// Value curve types
export interface ValueCurveRating {
  attribute: string;
  self: number;
  comp1: number;
  comp2: number;
}

// Chat bot ref type
export interface ChatBotRef {
  startStrategyAudit: () => void;
  startStrategyCreator: () => void;
  startOriginalStrategyAudit: () => void;
  startValueCurves: () => void;
  handleAskAI: (text: string, action?: string) => void;
}

// Props type
export interface ChatBotProps {
  ref: React.Ref<ChatBotRef>;
  onToggle: (isOpen: boolean) => void;
  onNavigate: (articleId: string) => void;
  currentArticleTitle: string;
  isHighlighterActive: boolean;
  onHighlighterToggle: (active: boolean) => void;
  onStrategyAudit?: () => void;
  onStrategyCreator?: () => void;
  onPageChange: (page: 'articles' | 'tools' | 'value-curves', tool?: 'audit' | 'creator') => void;
  onTriggerPDF?: () => void;
  setAuditHistory: React.Dispatch<React.SetStateAction<ChatHistory[]>>;
}

// State types
export interface ChatBotState {
  isOpen: boolean;
  messages: Message[];
  inputValue: string;
  isLoading: boolean;
  isChatHistoryOpen: boolean;
  chatHistory: ChatHistory[];
  valueCurveData?: {
    ratings: ValueCurveRating[];
    companyName: string;
    comp1Name: string;
    comp2Name: string;
  };
  showValueCurveChart: boolean;
  showValueCurveTable: boolean;
  showAnalysisButton: boolean;
}