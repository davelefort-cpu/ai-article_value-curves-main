import React, { useState, useRef, useEffect, forwardRef, useImperativeHandle } from 'react';
import { Sparkles, Send, ChevronDown, Clipboard, Copy, FileDown, Circle } from 'lucide-react';
import OpenAI from 'openai';
import Highlighter from '../Highlighter/Highlighter';
import './ChatBot.css';
import { generateStrategyBrief } from '../../utils/pdfGenerator.ts';
import ValueCurveTable from '../ValueCurvesPage/ValueCurveTable';
import { Line } from 'react-chartjs-2';
import ValueCurveChart from '../ValueCurvesPage/ValueCurveChart';
import { useMemo } from 'react';
import { generateValueCurvePDF }  from '../../utils/pdfGenerator';
import { saveAs } from 'file-saver';
import Fuse from 'fuse.js';


import {
  Chart as ChartJS,
  LineElement,
  PointElement,
  LinearScale,
  Title,
  CategoryScale,
  Tooltip,
  Legend
} from 'chart.js';

ChartJS.register(
  LineElement,
  PointElement,
  LinearScale,
  Title,
  CategoryScale,
  Tooltip,
  Legend
);

import { registerCharts } from '../../utils/chartSetup';
registerCharts();

type CurveHistoryItem = {
  chartDataURL: string;
  summary: string;
  date: string;
  pdfURL: string;      // ← new
  display: string;
};



const valueCurvesFlow = {
  welcome: "The goal here is to help you visually compare your offerings against competitors across key attributes that matter most to customers.\n\n*Ready to get started?*",
  steps: {
    chooseBusiness: "Great — let's get started with the value curves exercise.\n\n-----\n\n**Step 1: Choose a Line of Business**\n\nWhat *line of business* would you like to focus on for this exercise? This could be a *product* category, a *service* offering, or a *business unit* — whatever makes most sense strategically.",
    clarifyBusiness: async (business: string, response: string, openai: OpenAI) => {
      const parsePrompt = `Given this business description: "${response}", generate a clarifying question that:
      1. Acknowledges their response with "Excellent — we're focusing on *[their focus area]*"
      2. Asks for more specific details about their business
      3. Provides relevant examples to guide their response
      4. Ends with "Once you're ready, we can move on to identifying the key customer attributes."

      Example 1:
      Input: "corporate learning"
      Output: "Excellent — we're focusing on *corporate learning*.\n\nTo get a clearer sense of what you mean, could you briefly describe what aspect of corporate learning you're involved in? For example, is it leadership training, technical upskilling, compliance, soft skills, or something else?\n\nOnce you're ready, we can move on to identifying the key customer attributes."

      Example 2:
      Input: "jewelry making"
      Output: "Excellent — we're focusing on *jewelry making*.\n\nCould you tell me more about your specific niche in jewelry making? For example, is it fine jewelry, costume jewelry, custom pieces, or something else?\n\nOnce you're ready, we can move on to identifying the key customer attributes."`;

      const completion = await openai.chat.completions.create({
        model: "gpt-4.1",
        messages: [
          { role: "system", content: "You are a business strategy consultant helping clients analyze their business." },
          { role: "user", content: parsePrompt }
        ],
        temperature: 0.7,
        max_tokens: 200
      });

      return completion.choices[0]?.message?.content || "Could you tell me more about your specific focus in this area?";
    },
    identifyFactors: async (business: string, response: string, openai: OpenAI) => {
      const parsePrompt = `Given these responses about a business:
      Initial description: "${business}"
      Clarifying details: "${response}"

      Generate a response that:
      1. Starts with "Perfect — you're focused on *[concise business description]*"
      2. Introduces Step 2 about identifying key attributes
      3. Lists 7 specific, relevant attributes that customers in this business typically care about
      4. Asks what seven attributes their customers care most about

      Example 1:
      Input: Business = "corporate learning", Details = "leadership development programs"
      Output: "Perfect — you're focused on *Leadership Development*.\n\n-----\n\n**Step 2: Identify Key Attributes**\n\nNow, let's identify the seven most important attributes that customers consider when choosing leadership development providers. These might include:\n\n• Program customization\n• Trainer expertise\n• Delivery format flexibility\n• Measurable outcomes\n• Post-program support\n• Price per participant\n• Brand reputation\n\nWhat *seven attributes* do your customers care most about when deciding among providers?"

      Example 2:
      Input: Business = "jewelry making", Details = "handmade fine jewelry using ethically sourced gems"
      Output: "Perfect — you're focused on *Ethical Fine Jewelry*.\n\n**Step 2: Identify Key Attributes**\n\nNow, let's identify the seven most important attributes that customers consider when choosing fine jewelry providers. These might include:\n\n• Gem quality/sourcing\n• Craftsmanship\n• Design uniqueness\n• Customization options\n• Price/value ratio\n• Brand story/ethics\n• Customer service\n\nWhat *seven attributes* do your customers care most about when deciding among providers?"`;

      const completion = await openai.chat.completions.create({
        model: "gpt-4.1",
        messages: [
          { role: "system", content: "You are a business strategy consultant helping clients analyze their competitive position." },
          { role: "user", content: parsePrompt }
        ],
        temperature: 0.7,
        max_tokens: 400
      });

      return completion.choices[0]?.message?.content || "Could you identify the seven most important attributes for your customers?";
    },
    ratePerformance: async (biz: string, attributes: string[], openai: OpenAI) => {
  const intro = `Perfect — we’ll use the following **seven attributes** for your focus on *${biz}*:\n`;
  const list = Array.isArray(attributes)
  ? attributes.map((attr, i) => `${i + 1}. ${attr}`).join('\n')
  : '⚠️ No valid attributes provided.';

  const getCompetitorExamples = async (): Promise<string> => {
    const lowerBiz = biz.toLowerCase();
    if (lowerBiz.includes('jewelry') || lowerBiz.includes('diy')) {
      return "major platforms (like Etsy or Michaels), specialty craft stores, or influential YouTubers";
    }
    if (lowerBiz.includes('education') || lowerBiz.includes('training') || lowerBiz.includes('learning')) {
      return "large online platforms (like Coursera or LinkedIn Learning), niche providers, or university partners";
    }
    if (lowerBiz.includes('software') || lowerBiz.includes('saas')) {
      return "competitors like Atlassian, Notion, or early-stage startups";
    }

    // OpenAI fallback for unknown categories
    const prompt = `The user is analyzing their business in this category: "${biz}". Suggest 2–3 types of competitors that are common in this space. 
Return them as a short phrase suitable for an assistant prompt, e.g.: 
"direct competitors (like X or Y), niche players, or marketplaces."`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4.1",
      messages: [
        { role: "system", content: "You are a business strategist suggesting competitor types based on a given industry or business type." },
        { role: "user", content: prompt }
      ],
      temperature: 0.7,
      max_tokens: 80
    });

    return completion.choices[0]?.message?.content?.trim() || "other providers in this space";
  };

  const examples = await getCompetitorExamples();

  const prompt = `\n\n-----\n\n**Step 3: Identify Two Key Competitors**\n\nNext, who are your *two most important competitors* in the *${biz}* space?\n\nThese could be direct businesses, ${examples}.`;

  return `${intro}\n${list}${prompt}`;
},
    compareCompetitors: (
  biz: string,
  comp1: string,
  comp2: string,
  attribute: string,
  company: string
) => {
  return `Great — we’ll compare your *${biz}* business to *${comp1}* and *${comp2}*.\n\n` +
    `-----\n\n*Step 4: Evaluate Performance*\n\n` +
    `Now, let’s rate how *${company}*, *${comp1}*, and *${comp2}* perform on each attribute, from 1 (poor) to 5 (excellent).\n\n` +
    `Let’s start with *${attribute}*.\n\n` +
    `How would you rate:\n\n` +
    `• ${company}:\n• ${comp1}:\n• ${comp2}:`;
},
    identifyOpportunities: "*Nice work!* Take a look at your value curve. Where do you score *significantly higher* than your competitors? Consider your current *strengths* and potential *unique selling points* to emphasize in marketing, sales, and customer conversations.\n\n-----\n\n**Step 5: Analyze the data + generate a report**\n\nNow, review the system's analysis to better understand a set of *Strategic Implications* to consider.",
    developActions: (attributes: string[]) => {
  const bullets = attributes.map(a => `• ${a}`).join("\n");
  return [
    "-----\n",
    "**Step 6: Develop Action Plan**",
    "",
    "Let's explore how you might *reshape your curve* for more strategic advantage. Based on this analysis, please answer the two questions below.",
    "",
    "**Keep in mind your key attributes:**\n",
    bullets,
  ].join("\n");
},
    adjustCurve:
      "-----\n\n**Step 7: Curve Adjustments + Recommendations**\n\n" +
      "Take a look at the table below and **make any necessary adjustments** based on your reallocation responses.\n\n" +
      "When you're done, click the \"Optimize\" button to receive an updated set of Value Curves, summary information, " +
      "and **recommendations for initiatives** to pursue."
  }
};


/*           ⬇ 1.  FULL props type ⬇          */
interface ChatBotProps {
  /* — layout / navigation — */
  onToggle: (isOpen: boolean) => void;
  onNavigate?: (articleId: string) => void;
  onPageChange: (
    page: 'articles' | 'tools' | 'value-curves',
    tool?: 'audit' | 'creator'
  ) => void;

  /* — article context — */
  currentArticleTitle: string;

  /* — highlighter (article page) — */
  isHighlighterActive: boolean;
  onHighlighterToggle: (active: boolean) => void;

  /* — tool launchers — */
  onStrategyAudit?: () => void;
  onStrategyCreator?: () => void;

  /* — PDF helper (strategy‑audit) — */
  onTriggerPDF?: () => void;

  /* — Strategy‑Audit history — */
  setAuditHistory: React.Dispatch<
    React.SetStateAction<{ content: string; date: string }[]>
  >;

  /* — ⭐ NEW: Value‑Curve history (lives in App.tsx) — */
  setCurveHistory: React.Dispatch<
    React.SetStateAction<
      CurveHistoryItem[]
    >
  >;
}


interface Message {
  role: 'user' | 'assistant';
  content: string;          // keep plain text for normal messages
  context?: string;
  type?: 'chart';           // ← add
  chartData?: {             // ← add (only when type === 'chart')
    attributeRatings: { attribute: string; self: number; comp1: number; comp2: number }[];
    companyName: string;
    comp1Name: string;
    comp2Name: string;
  };
}


interface ChatHistory {
  id: string;
  title: string;
  messages: Message[];
  articleId: string;
  createdAt: string;
  type: 'article' | 'tool';
  toolType?: 'audit' | 'creator';
}

interface ValueCurveTableProps {
  ratings: { attribute: string; self: string | number; comp1: string | number; comp2: string | number }[];
  comp1Name: string;
  comp2Name: string;
  editable?: boolean;                    // new
  onChange?: (idx: number, field: 'self' | 'comp1' | 'comp2', value: string) => void;  // new
}

const openai = new OpenAI({
  apiKey: import.meta.env.VITE_OPENAI_API_KEY,
  dangerouslyAllowBrowser: true
});

const formatDate = (date: string) => {
  return new Date(date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const formatTalkingPoints = (content: string) => {
  const talkingPointsRegex = /(talking points)/gi;

  return content.split(talkingPointsRegex).map((part, index) => {
    if (/talking points/i.test(part)) {
      return (
        <span key={index} className="talking-points-text">
          {part}
        </span>
      );
    }
    return part;
  });
};

const formatMessageContent = (content: string) => {
  const highlightRegex = /(TALKING POINTS|FINAL REFLECTION|EXECUTIVE SUMMARY)/gi;
  const phraseParts = content.split(highlightRegex);

  let currentSection: string | null = null;
  let sectionText: string = '';

  const formattedContent = phraseParts.map((part, index) => {
    const trimmedPart = part.trim();

    if (/^TALKING POINTS$/i.test(trimmedPart)) {
      currentSection = 'talking-points';
      sectionText = '';
      return (
        <span key={`section-${index}`} className="talking-points-text">
          {trimmedPart}
        </span>
      );
    }
    if (/^EXECUTIVE SUMMARY$/i.test(trimmedPart)) {
      currentSection = 'executive-summary';
      sectionText = '';
      return (
        <span key={`section-${index}`} className="executive-summary-text">
          {trimmedPart}
        </span>
      );
    }
    if (/^FINAL REFLECTION$/i.test(trimmedPart)) {
      currentSection = 'final-reflection';
      sectionText = '';
      return (
        <span key={`section-${index}`} className="final-reflection-text">
          {trimmedPart}
        </span>
      );
    }

    if (currentSection) {
      sectionText += part + '\n';
    }

    const questionHeaderRegex = /(Question\s*\d+\/\d+\s*\[[^\]]+\])/g;
    const questionParts = part.split(questionHeaderRegex);

    const processedParts = questionParts.map((part, subIndex) => {
      if (questionHeaderRegex.test(part)) {
        return (
          <span key={`q-header-${index}-${subIndex}`} className="question-header">
            {part}
          </span>
        );
      }

      const boldParts = part.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/);
      return boldParts.map((boldPart, boldIndex) => {
        if ((boldPart.startsWith('*') && boldPart.endsWith('*')) || (boldPart.startsWith('**') && boldPart.endsWith('**'))) {
          const cleanText = boldPart.replace(/^\*+|\*+$/g, '');
          return <strong key={`b-${index}-${subIndex}-${boldIndex}`}>{cleanText}</strong>;
        }
        return <span key={`t-${index}-${subIndex}-${boldIndex}`}>{boldPart}</span>;
      });
    });

    return (
      <div key={`body-${index}`} className={`section-content ${currentSection || ''}`}>
        {processedParts}
      </div>
    );
  });

  return (
    <>
      <div className="content-wrapper">
        {formattedContent}
      </div>
      {currentSection && (
        <div className="copy-button-wrapper">
          <button
            className="clipboard-button-outside"
            onClick={() => navigator.clipboard.writeText(sectionText.trim())}
          >
            <Copy size={16} /> Copy
          </button>
        </div>
      )}
    </>
  );
};

const generateChatId = (title: string, timestamp: string): string => {
  return `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${new Date(timestamp).getTime()}`;
};

type ChatBotHandle = {
  startStrategyAudit: () => void;
  startStrategyCreator: () => void;
  startOriginalStrategyAudit: () => void;
  startValueCurves: () => void;
  handleAskAI: (text: string, action?: string) => void;
};

/* ---------- ⬇ 2.  UNPACK the props ⬇ ---------- */
const ChatBot = forwardRef((props: ChatBotProps, ref) => {
  const {
    /* layout / navigation */
    onToggle,
    onNavigate,
    onPageChange,

    /* article context */
    currentArticleTitle,

    /* highlighter */
    isHighlighterActive,
    onHighlighterToggle,

    /* tool launchers */
    onStrategyAudit,
    onStrategyCreator,

    /* pdf helper */
    onTriggerPDF,

    /* history setters */
    setAuditHistory,
    setCurveHistory      //  ← ←  ⭐ DON’T forget this!
  } = props;
  // All existing hook declarations and logic remain unchanged here
  // For example:
  const [isOpen, setIsOpen] = useState(true);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [awaitingAttributeConfirmation, setAwaitingAttributeConfirmation] = useState(false);
  const [selectedContext, setSelectedContext] = useState<string | null>(null);
  const [chatHistory, setChatHistory] = useState<Record<string, ChatHistory>>({});
  const [isHistoryExpanded, setIsHistoryExpanded] = useState(false);
  const [previousTitle, setPreviousTitle] = useState(currentArticleTitle);
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [isNavigating, setIsNavigating] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [questionCount, setQuestionCount] = useState(0);
  const [hasAskedForPDF, setHasAskedForPDF] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [awaitingAudience, setAwaitingAudience] = useState(false);
  const [completedQuestions, setCompletedQuestions] = useState<number>(0);
  const [latestAssessment, setLatestAssessment] = useState<string | null>(null);
  const [hasGivenAdvice, setHasGivenAdvice] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [companyName, setCompanyName] = useState('');
  const [bizConfirmation, setBizConfirmation] = useState('');
  const [selectedAttributes, setSelectedAttributes] = useState<string[]>([]);
  const [currentAttributeIndex, setCurrentAttributeIndex] = useState<number | null>(null);
  const [competitors, setCompetitors] = useState<{ comp1: string; comp2: string } | null>(null);
  const [businessChoice, setBusinessChoice] = useState('');
  const [initialBusiness, setInitialBusiness] = useState('');
  const [businessLabel, setBusinessLabel] = useState('');
  const [hasPromptedFirstAttribute, setHasPromptedFirstAttribute] = useState(false);
  const [attributeRatings, setAttributeRatings] = useState<
  { attribute: string; self: number; comp1: number; comp2: number }[]
>([]);
  const [showChart, setShowChart] = useState(false);
  const [showStep6Prompt, setShowStep6Prompt] = useState(false);
  const [showStep7Prompt, setShowStep7Prompt] = useState(false);


  const [awaitingAuditConfirmation, setAwaitingAuditConfirmation] = useState(false);

  const [step6Add, setStep6Add] = useState('');
  const [step6Remove, setStep6Remove] = useState('');
  const [highlightedAttributes, setHighlightedAttributes] = useState<string[]>([]);

    // above your handleActionPlanSubmit()
  const [addedAttrs,   setAddedAttrs]   = useState<string[]>([]);
  const [removedAttrs, setRemovedAttrs] = useState<string[]>([]);


  // ───────────── reset all Value‑Curve state ─────────────
const resetValueCurveSession = () => {
  /* 1.  chat window  */
  setMessages([{               // only the opening prompt
    role: 'assistant',
    content: valueCurvesFlow.welcome,
  }]);

  /* 2.  progress flags  */
  setCurrentStep(0);
  setAwaitingAttributeConfirmation(false);
  setCurrentAttributeIndex(null);
  setAnalysisReady(false);
  setShowChart(false);
  setShowStep6Prompt(false);

  /* 3.  business + attribute data  */
  setCompanyName('');
  setInitialBusiness('');
  setBusinessLabel('');
  setSelectedAttributes([]);

  /* 4.  competitor + ratings  */
  setCompetitors(null);
  setRatingInputs([]);
  setAttributeRatings([]);

  /* 5.  misc  */
  setHasPromptedFirstAttribute(false);
};

  /* NEW ─ editable ratings while the user is in Step 4 */
const [ratingInputs, setRatingInputs] = useState<
  { attribute: string; self: string; comp1: string; comp2: string }[]
>([]);

/* ✅ validation helper  ───────────────────────────────────────── */
const allRatingsValid = useMemo(() => {
  if (currentStep !== 4) return false;                       // only matters in Step 4
  if (ratingInputs.length !== selectedAttributes.length) return false;

  return ratingInputs.every(r =>
    ['self', 'comp1', 'comp2'].every(f =>
      /^[1-5]$/.test((r as any)[f]?.toString().trim() || '')
    )
  );
}, [ratingInputs, selectedAttributes.length, currentStep]);
/* ────────────────────────────────────────────────────────────── */


  /* ✨ validation helper ─ only for Step 7 Optimize */
const allOptimizeValid = useMemo(() => {
  if (!showStep7Prompt) return false;                   // only when Optimize UI is showing
  if (ratingInputs.length !== selectedAttributes.length) return false;
  return ratingInputs.every(r =>
    ['self','comp1','comp2'].every(f =>
      /^[1-5]$/.test((r as any)[f]?.toString().trim() || '')
    )
  );
}, [ratingInputs, selectedAttributes.length, showStep7Prompt]);
  
  
  const [analysisReady, setAnalysisReady] = useState(false);

  
  /* ───────── helpers for the Step‑4 table ───────── */
const handleRatingInputChange = (
  idx: number,
  field: 'self' | 'comp1' | 'comp2',
  value: string
) => {
  setRatingInputs(prev => {
    const next = [...prev];
    next[idx] = { ...next[idx], [field]: value };
    return next;
  });
};


/** ----- Optimizer Button ----- **/  

  // inside ChatBot, alongside handleShowAnalysis, handleRatingsSubmit, etc.
/** ----- Optimizer Button ----- **/  
// inside ChatBot, alongside handleShowAnalysis, handleRatingsSubmit, etc.
const handleOptimize = async () => {
  if (!competitors) return;

  // 1) Parse inputs into numbers
  const updatedRatings = ratingInputs.map(r => ({
    attribute: r.attribute,
    self:   Number(r.self),
    comp1:  Number(r.comp1),
    comp2:  Number(r.comp2),
  }));
  setAttributeRatings(updatedRatings);
  setShowStep7Prompt(false); // hide editable table while processing

  // Build chart snapshot info (we’ll use this later)
  const canvas = document.querySelector(
    '.value-curve-chart-container canvas'
  ) as HTMLCanvasElement | null;
  const chartDataURL = canvas?.toDataURL('image/png') || '';

  // Build PDF title metadata now so it’s ready
  const lineOfBusiness = businessLabel || initialBusiness || 'Business';
  const baseTitle = `Value Curve – ${companyName} – ${lineOfBusiness}`;
  const d = new Date();
  const day = String(d.getDate()).padStart(2, '0');
  const month = d.toLocaleString('en-US', { month: 'short' }).toUpperCase();
  const year = d.getFullYear();
  const formattedDate = `${day}-${month}-${year}`;

  // 2) Call the LLM
  setIsLoading(true);
  try {
    const fullPrompt = `
You are a senior strategy consultant.

Here are the updated 1–5 ratings for *${companyName}* vs *${competitors.comp1}* and *${competitors.comp2}*:
${JSON.stringify(updatedRatings, null,2)}

The user also decided to:
• Add resources: ${step6Add}
• Remove resources: ${step6Remove}


**Formatting instructions (important):**  
- The headers: "Executive Summary", "Strategic Implications", "Suggestions for Initiatives", and "HBR Resources to Dive Deeper" should all display in bold
- The first line of each bulleted implication should be bolded. The rest of the bulleted implications text should be in plain text.
- The first line of each numbered suggestion should be bolded. The rest of the numbered suggestions text should be in plain text.



Please respond in four sections:

1. Executive Summary - 3 to 5 sentences displayed in plain text.  
2. Strategic Implications - 3 to 5 insightful points about strategic implications an executive would appreciate given the data provided.  
3. Suggestions for Initiatives – 3 to 5 concrete ideas they could pursue, based on the new curve and their resource shifts.
4. HBR Resource to go deeper: always the same one (Value Innovation: The Strategic Logic of High Growth). Italicize the article title.

Here's is how an example of how the system response might look: 

Executive Summary\n\nYour offering stands out strongly for flavor variety and portion value but significantly underperforms competitors in customer service and location convenience. Quality and breadth of dietary options, store ambience, and ingredient quality are all on par with the competition. Resource adjustments have yet to be specified, so recommendations focus on leveraging core strengths and addressing critical weaknesses.\n\n
**Strategic Implications**\n\n  
**Differentiation on Core Strengths**:\nYour business leads in flavor uniqueness and value, creating strong appeal for customers seeking new experiences and generous portions. This differentiation should be protected and promoted to maintain a competitive edge.\n\n 
**Critical Weaknesses**:\nCustomer service and location convenience are severe vulnerabilities; both are at the lowest rating and lag competitors. These factors could drive customer attrition and limit market reach, regardless of product strengths.\n\n 
**Parity Areas**:\nIngredient quality, dietary options, and ambience are currently not differentiators. While not weaknesses, they represent areas where incremental improvements may not yield significant gains unless competitors shift.\n\n
**Suggestions for Initiatives**\n\n  
1. **Customer Service Turnaround Program**:\nInvest in staff training, introduce standardized service protocols, and implement regular feedback loops (e.g., post-purchase surveys) to rapidly elevate the customer experience to at least match competitors.\n\n  
2. **Pop-up or Mobile Outlets**:\nAddress location convenience by piloting pop-up stores, kiosks, or mobile units in high-traffic areas, expanding access without heavy fixed investment.\n\n
3. **Signature Flavor Campaign**:\nLaunch limited-time or seasonal flavors, amplifying your lead in variety and uniqueness through creative marketing and partnerships (e.g., local influencers, food festivals).\n\n
**HBR Resources to Dive Deeper**\n\n
Value Innovation: The Strategic Logic of High Growth\n
High-growth companies focus on “value innovation”—creating new value for customers and making competitors irrelevant—rather than trying to beat rivals. They challenge industry norms and rethink what customers truly want, as seen with Accor and Virgin Atlantic.
`;


    const resp = await openai.chat.completions.create({
      model: 'gpt-4.1',
      messages: [
        { role: 'system', content: 'You produce clear, structured strategic advice.' },
        { role: 'user',   content: fullPrompt }
      ],
      temperature: 0.7,
      max_tokens: 800
    });
    const assistantText = resp.choices[0]?.message?.content ?? '— no response —';

    // 3) Now that we have the text, push chart + summary together
    const toHighlight = highlightedAttributes;
    const chartMsg: Message = {
      role: 'assistant',
      type: 'chart',
      content: '',
      chartData: {
        attributeRatings: updatedRatings,
        companyName,
        comp1Name: competitors.comp1,
        comp2Name: competitors.comp2,
        optimized: true,
        highlightedAttributes: toHighlight,
      }
    };
    const summaryMsg: Message = {
      role: 'assistant',
      content: assistantText
    };

    setMessages(msgs => [
      ...msgs,
      chartMsg,
      summaryMsg
    ]);

    // 4) build & save the optimized PDF
    const pdfDocOptimized = generateValueCurvePDF({
      chartDataURL,
      summary: assistantText,
      companyName
    });
    const blobOptimized = pdfDocOptimized.output('blob');
    const pdfBlobURL = URL.createObjectURL(blobOptimized);
    const optimizedDisplay = `${baseTitle} – Optimized (${formattedDate})`;
    setCurveHistory(prev => [
      {
        chartDataURL,
        summary: assistantText,
        date: d.toISOString(),
        pdfURL: pdfBlobURL,
        display: optimizedDisplay
      },
      ...prev
    ]);

  } catch (err) {
    console.error(err);
    setMessages(msgs => [
      ...msgs,
      { role: 'assistant', content: 'Sorry—could not generate optimized insights.' }
    ]);
  } finally {
    setIsLoading(false);
  }
};


/**
 * Pulls step6Add/step6Remove through GPT‐4 to find
 * which of our selectedAttributes the user is referring to,
 * then seeds Step 7.
 */
const handleActionPlanSubmit = async () => {
  // 1) Echo the raw user replies
  setMessages(prev => [
    ...prev,
    { role: 'user',   content: `Add resources: ${step6Add}` },
    { role: 'user',   content: `Remove resources: ${step6Remove}` },
    { role: 'assistant', content: valueCurvesFlow.steps.adjustCurve }
  ]);

  // 2) Build a single, zero-temp JSON‐mapping prompt
  const prompt = `
We have exactly these seven attributes:
${selectedAttributes.map((a,i) => `${i+1}. ${a}`).join('\n')}

The user wrote:
  Add resources: "${step6Add}"
  Remove resources: "${step6Remove}"

Please output a JSON object with exactly two keys, "add" and "remove", 
each an array of zero or more of those exact attribute names above. 
Match any synonyms or paraphrases back to the exact names. 
Example:
{
  "add": ["Price/value", "Flavor profile"],
  "remove": ["Health benefits/claims", "Brand reputation/trustworthiness"]
}
`;

  setIsLoading(true);
  let mapping: { add: string[]; remove: string[] } = { add: [], remove: [] };

  try {
    const res = await openai.chat.completions.create({
      model:   'gpt-4',
      messages: [
        { role: 'system', content: 'You are an expert at mapping free-text back to a fixed list of labels.' },
        { role: 'user',   content: prompt }
      ],
      temperature: 0
    });
    mapping = JSON.parse(res.choices[0].message.content);
  } catch (err) {
    console.warn('GPT mapping failed, falling back to fuzzy match', err);
  } finally {
    setIsLoading(false);
  }

  // 3) Now parse out every phrase the user typed, split on commas/and/&/;
  const extractPhrases = (text: string) =>
    text
      .split(/,|and|&|;/i)
      .map(s => s.trim())
      .filter(Boolean);

  const addPhrases    = extractPhrases(step6Add);
  const removePhrases = extractPhrases(step6Remove);

  // 4) Fuse‐match any unmapped phrase
  const fuse = new Fuse(selectedAttributes, {
    threshold: 0.3,
    ignoreLocation: true,
    minMatchCharLength: 2
  });

  addPhrases.forEach(phrase => {
    // if GPT didn't already map it
    if (!mapping.add.includes(phrase) && !mapping.add.find(a => selectedAttributes.includes(a))) {
      const best = fuse.search(phrase)[0];
      if (best) mapping.add.push(best.item);
    }
  });
  removePhrases.forEach(phrase => {
    if (!mapping.remove.includes(phrase) && !mapping.remove.find(a => selectedAttributes.includes(a))) {
      const best = fuse.search(phrase)[0];
      if (best) mapping.remove.push(best.item);
    }
  });

  // 5) Dedupe & clamp
  mapping.add    = Array.from(new Set(mapping.add)).filter(a => selectedAttributes.includes(a));
  mapping.remove = Array.from(new Set(mapping.remove)).filter(a => selectedAttributes.includes(a));

  // 6) Save into state
  setAddedAttrs(mapping.add);
  setRemovedAttrs(mapping.remove);

  // 7) Advance to Step 7
  setShowStep6Prompt(false);
  setStep6Add('');
  setStep6Remove('');
  setShowStep7Prompt(true);
  setRatingInputs(
    attributeRatings.map(r => ({
      attribute: r.attribute,
      self:   r.self.toString(),
      comp1:  r.comp1.toString(),
      comp2:  r.comp2.toString(),
    }))
  );
};
  
  
/** ───────── build Step‑5 insights ───────── */
const generateCurveInsights = async (
  ratings: typeof attributeRatings,
  coName: string,
  comp1: string,
  comp2: string
): Promise<string> => {
  const prompt = `
You are a senior strategy consultant.

The table below shows 1‑5 ratings (5 = best) for *${coName}* versus *${comp1}* and *${comp2}*:

${JSON.stringify(ratings, null, 2)}

1. Start with an Executive Summary paragraph (≈ 3 sentences) **in plain text (no asterisks, no markdown).**
2. Then write specific insights. Bold the header line of each specific insight. The rest of the text should be in plain text.

This is an example of what should display:

*Executive Summary*\n\nHBP is currently positioned as a high-touch, premium brand in corporate learning, with standout strength in customer service, translation options, and brand reputation. However, it lags behind key competitors in perceived quality, integration capabilities, and pricing competitiveness—areas increasingly important for enterprise buyers.

**Double down on premium service positioning**
**${coName}** leads on customer service, translation support, and brand strength—differentiators valued by global enterprise clients. These should be emphasized in messaging and potentially bundled into tiered offerings to justify premium pricing.\n\n
**Address integration and platform weaknesses**
HBP scores lowest on integration capabilities, while LinkedIn dominates here. For large organizations seeking seamless learning tech stacks, this is a critical gap. Strategic partnerships, platform upgrades, or API development could help close this gap.\n\n
**Reassess value proposition on price and quality**
HBP offers lower price-value on quality compared to both Skillsoft and LinkedIn. This may signal a perception gap or actual delivery issue. Either clarify what “quality” means in HBP’s context (e.g., thought leadership content) or invest in improving user experience and instructional design.
`;

  const resp = await openai.chat.completions.create({
    model: 'gpt-4.1',              // or any model you prefer
    temperature: 0.7,
    messages: [
      { role: 'system', content: 'You produce concise strategic insights.' },
      { role: 'user', content: prompt }
    ],
  });

  return resp.choices[0]?.message?.content ?? '‑ insights unavailable ‑';
};

  const handleShowAnalysis = async () => {
  if (!competitors) {
    console.warn('Cannot run analysis: no competitors selected yet');
    return;
  }
    setIsLoading(true);

  try {
    // 1. generate the written insights
    const text = await generateCurveInsights(
      attributeRatings,
      companyName,
      competitors!.comp1,
      competitors!.comp2
    );

    // 2. show the analysis AND immediately move into Step 6
    setMessages(prev => [
      ...prev,
      { role: 'assistant', content: text },
      { role: 'assistant', content: valueCurvesFlow.steps.developActions(selectedAttributes) }
    ]);
    setAnalysisReady(true);

    // ←—— **NEW**: show your two text‐fields for Step 6
    setShowStep6Prompt(true);

    // 3. snapshot the current chart for the “Recent Curves” list
    if (attributeRatings.length) {
      const canvas = document.querySelector(
        '.value-curve-chart-container canvas'
      ) as HTMLCanvasElement | null;

      const chartURL = canvas?.toDataURL('image/png') ?? '';

      const lineOfBusiness = businessLabel || initialBusiness || 'Business';
  const friendlyDate   = new Date().toLocaleDateString(
        'en-US', { month: 'short', day: 'numeric', year: 'numeric' }
  );
  const displayTitle   =
        `Value Curve – ${companyName} – ${lineOfBusiness} (${friendlyDate})`;


      
      /* build the PDF, but don’t auto-download */
    const pdf = generateValueCurvePDF({
      chartDataURL: chartURL,
      summary: text,
      companyName,
    });
    const pdfBlob = pdf.output('blob');
    const pdfBlobURL = URL.createObjectURL(pdfBlob);


      setCurveHistory(prev => [
   { chartDataURL: chartURL, summary: text, date: new Date().toISOString(),
     pdfURL: pdfBlobURL, display: displayTitle },
   ...prev,
 ]);
      
    }
  } catch (err) {
    setMessages(prev => [
      ...prev,
      { role: 'assistant', content: 'Sorry — could not generate the analysis.' }
    ]);
  } finally {
    setIsLoading(false);
  }
};


  
const handleRatingsSubmit = async () => {
  // 1) validate
  if (!competitors) {
    alert('Please choose two competitors before generating your curves.');
    return;
  }
  if (
    ratingInputs.some(r =>
      ![r.self, r.comp1, r.comp2].every(v => /^[1-5]$/.test(v.trim()))
    )
  ) {
    alert('Please enter numbers 1–5 for every cell.');
    return;
  }

  // 2) persist numbers
  const numeric = ratingInputs.map(r => ({
    attribute: r.attribute,
    self: Number(r.self),
    comp1: Number(r.comp1),
    comp2: Number(r.comp2),
  }));
  setAttributeRatings(numeric);

  setRatingInputs([]);        // hides the <input> table
  setAnalysisReady(false);
  setCurrentStep(5);
  
  // 3) chart + Step‑5 blurb
  const chartMessage: Message = {
    role: 'assistant',
    type: 'chart',
    content: '',
    chartData: {
      attributeRatings: numeric,
      companyName,
      comp1Name: competitors!.comp1,
      comp2Name: competitors!.comp2,
    },
  };
  const step5Message: Message = {
    role: 'assistant',
    content: valueCurvesFlow.steps.identifyOpportunities,
  };
  setMessages(prev => [...prev, chartMessage, step5Message]);

  
};





  const [hasClickedGenerateCurve, setHasClickedGenerateCurve] = useState(false);
  const handlePerformAnalysis = async () => {
  setHasClickedAnalysis(true);

  const analysisPrompt = `Given the following ratings for the company "${companyName}" compared to competitors "${competitors?.comp1}" and "${competitors?.comp2}" across these attributes:\n\n${JSON.stringify(attributeRatings, null, 2)}\n\nWhat strategic insights, strengths, weaknesses, and improvement opportunities do you observe? Provide a clear, professional analysis.`;

  const completion = await openai.chat.completions.create({
    model: 'gpt-4.1',
    messages: [
      {
        role: 'system',
        content: 'You are a strategic advisor helping a business interpret their value curve data to guide strategic decisions.',
      },
      {
        role: 'user',
        content: analysisPrompt,
      }
    ],
    temperature: 0.7,
  });

  const analysis = completion.choices[0]?.message?.content;

  setMessages(prev => [
    ...prev,
    {
      role: 'assistant',
      content: analysis || 'Analysis not available.',
    }
  ]);
};

  
  const [hasClickedAnalysis, setHasClickedAnalysis] = useState(false);


  const [auditAnswers, setAuditAnswers] = useState({
    primaryCustomer: '',
    coreValues: '',
    performanceVariables: '',
    boundaries: '',
    creativeTension: '',
    commitment: '',
    uncertainties: ''
  });

  const latestAssessmentIndex = messages
    .map((msg, idx) => (msg.type === 'assessment' ? idx : -1))
    .filter(idx => idx !== -1)
    .pop();

  useEffect(() => {
    onToggle(isOpen);
  }, [isOpen, onToggle]);

  const getContentType = (title: string): 'article' | 'tool' => {
    return title.includes('Strategy Audit') || title.includes('Strategy Creator') ? 'tool' : 'article';
  };

  const getToolType = (title: string): 'audit' | 'creator' | undefined => {
    if (title.includes('Strategy Audit')) return 'audit';
    if (title.includes('Strategy Creator')) return 'creator';
    return undefined;
  };

  useImperativeHandle(ref, () => ({
    startStrategyAudit: () => {
      setIsOpen(true);
      onToggle(true);
      setHasInteracted(true);
      setMessages([{
        role: 'assistant',
        content: "Welcome to the Strategy Audit tool. I'll help you evaluate your strategy using Robert Simons' 7 Questions framework.\n\nLet's start with the first question about your *primary customer*. Who is the customer that matters most to your organization's success? Please describe them in detail, including:\n\n1. Their key characteristics\n2. Why they are crucial to your success\n3. How you prioritize them over other potential customers"
      }]);

      setTimeout(() => {
        inputRef.current?.focus();
      }, 100);

      if (onStrategyAudit) {
        onStrategyAudit();
      }
    },
    startStrategyCreator: () => {
      setIsOpen(true);
      onToggle(true);
      setHasInteracted(true);
      setMessages([{
        role: 'assistant',
        content: "Welcome to the Strategy Creator tool. I'll help you develop a comprehensive strategy for your organization.\n\nLet's begin by understanding your organization's current situation. Please tell me:\n\n1. What is your organization's main purpose or mission?\n2. What industry do you operate in?\n3. What are your key products or services?"
      }]);
      if (onStrategyCreator) {
        onStrategyCreator();
      }
    },
    startOriginalStrategyAudit: () => {
      setIsOpen(true);
      onToggle(true);
      setHasInteracted(true);
      setMessages([{
        role: 'assistant',
        content: "The goal here is to push your thinking a bit, not to grade your answers but to help you find the blind spots that might exist in your strategic thinking.\n\n*Ready to get started?*"
      }]);
      setAwaitingAuditConfirmation(true);
      setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
    },
    handleAskAI: async (text: string, action?: 'explain' | 'idea' | 'takeAction' | 'dive-deeper' | 'apply' | 'talking-points') => {
      setIsOpen(true);
      onToggle(true);
      setHasInteracted(true);

      if (!currentChatId) {
        const timestamp = new Date().toISOString();
        const chatId = generateChatId(currentArticleTitle, timestamp);
        setCurrentChatId(chatId);

        setChatHistory(prev => ({
          ...prev,
          [chatId]: {
            id: chatId,
            title: currentArticleTitle,
            messages: [],
            articleId: getArticleId(currentArticleTitle),
            createdAt: timestamp,
            type: getContentType(currentArticleTitle),
            toolType: getToolType(currentArticleTitle)
          }
        }));
      }

      if (action === 'apply') {
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: "*Let's Apply the Concepts*\n\nI'll help you connect ideas from this article to your specific situation. To provide the most relevant advice, could you please briefly describe your *current role* and the *key challenge* you're facing?"
        }]);

        setTimeout(() => {
          if (inputRef.current) {
            inputRef.current.focus();
          }
        }, 100);

        return;
      }

      setMessages(prev => [...prev, {
        role: 'assistant',
        content: text
      }]);
    },
    startValueCurves: (isRestart: boolean = false) => {
  if (isRestart) {
    resetValueCurveSession();     // ← the helper you created
    return;
  }
  setIsOpen(true);
  onToggle(true);
  setHasInteracted(true);
  setMessages([
    {
      role: 'assistant',
      content: valueCurvesFlow.welcome
    }
  ]);
  setCurrentStep(0);  // We’ll handle company name input here
  setTimeout(() => {
    inputRef.current?.focus();
  }, 100);
},
  focusInput: () => {
    setIsOpen(true);
    setTimeout(() => {
      inputRef.current?.focus();
    }, 100);
  },
}));

  const saveCurrentChat = () => {
    if (messages.length > 0 && hasInteracted && currentChatId) {
      setChatHistory(prev => ({
        ...prev,
        [currentChatId]: {
          ...prev[currentChatId],
          messages: [...messages]
        }
      }));
    }
  };

  const findExistingChat = (title: string, type: 'article' | 'tool'): ChatHistory | undefined => {
    return Object.values(chatHistory).find(history => {
      if (type === 'article') {
        return history.type === 'article' && history.title === title;
      }
      return history.type === 'tool' &&
        typeof history.title === 'string' &&
        !history.title.startsWith(title.split(' (')[0]);
    });
  };

  useEffect(() => {
    if (currentArticleTitle !== previousTitle && !isNavigating) {
      saveCurrentChat();

      const currentType = getContentType(currentArticleTitle);
      const existingHistory = findExistingChat(currentArticleTitle, currentType);

      if (existingHistory) {
        setMessages([...existingHistory.messages]);
        setCurrentChatId(existingHistory.id);
        setHasInteracted(true);
      } else {
        setMessages([]);
        setCurrentChatId(null);
        setHasInteracted(false);
      }

      setPreviousTitle(currentArticleTitle);
    }
    setIsNavigating(false);
  }, [currentArticleTitle, previousTitle, isNavigating]);

  useEffect(() => {
    if (currentChatId && messages.length > 0 && hasInteracted) {
      saveCurrentChat();
    }
  }, [messages, currentChatId, hasInteracted]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

useEffect(() => {
  if (messages.length === 0) return;
  const lastMessage = messages[messages.length - 1];
  if (lastMessage.role === 'assistant' && inputRef.current) {
    inputRef.current.focus();
  }
}, [messages]);
  
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const getArticleId = (title: string): string => {
    switch (title) {
      case "The Discipline of Innovation":
        return "discipline-of-innovation";
      case "Stress-Test Your Strategy: The 7 Questions to Ask":
        return "stress-test";
      case "Strategy Audit":
      case "Strategy Creator":
        return title.toLowerCase().replace(/\s+/g, '-');
      default:
        if (title.startsWith('Strategy Audit')) {
          return "strategy-audit";
        }
        if (title.startsWith('Strategy Creator')) {
          return "strategy-creator";
        }
        return "";
    }
  };

  const generateCommunicationAdvice = (audience: string): string => {
    if (audience.toLowerCase().includes('executive')) {
      return `For *executives*, focus on key strategic implications and ROI. Highlight how your strategy addresses their priorities. Keep it concise and outcome-focused.`;
    } else if (audience.toLowerCase().includes('team')) {
      return `For *teams*, emphasize how the strategy impacts their day-to-day work and fosters collaboration. Focus on clarity and shared goals.`;
    } else if (audience.toLowerCase().includes('customers')) {
      return `For *customers*, frame the strategy around the value and improvements they will experience. Focus on benefits and trust-building.`;
    } else {
      return `Tailor your communication by focusing on what's most relevant for *${audience}*. Consider their concerns, interests, and what outcomes matter most to them.`;
    }
  };

  const handleAskAI = async (text: string, action?: 'explain' | 'idea' | 'takeAction' | 'dive-deeper') => {
    setIsOpen(true);
    onToggle(true);
    setHasInteracted(true);

    if (!currentChatId) {
      const timestamp = new Date().toISOString();
      const chatId = generateChatId(currentArticleTitle, timestamp);
      setCurrentChatId(chatId);

      setChatHistory(prev => ({
        ...prev,
        [chatId]: {
          id: chatId,
          title: currentArticleTitle,
          messages: [],
          articleId: getArticleId(currentArticleTitle),
          createdAt: timestamp,
          type: getContentType(currentArticleTitle),
          toolType: getToolType(currentArticleTitle)
        }
      }));
    }

    if (action) {
      setIsLoading(true);
      let prompt = '';

      switch (action) {
        case 'explain':
          prompt = `Explain this text in simple terms that a 12-year-old would understand:\n\n${text}`;
          break;
        case 'dive-deeper':
          prompt = `Based on this text: "${text}", suggest 2 relevant Harvard Business Review articles that would help the reader learn more about these concepts. For each article include:
1. Article Title
2. Article URL
3. A brief description of why it's relevant
4. The key insights they'll gain


*Can You Say What Your Strategy Is?* \n
https://hbr.org/1996/11/what-is-strategy\n\n
*Relevance:* This article helps leaders clarify and communicate their strategy, building on Drucker's insight about asking the right questions. It focuses on the importance of having a clear, actionable strategy that everyone in the organization understands.\n\n  
*Key insights:* Readers learn how to distill their strategy into a simple, clear statement, the pitfalls of vague strategic plans, and how clarity drives execution across the company.\n\n`;
          break;
        default:
          return;
      }

      try {
        const completion = await openai.chat.completions.create({
          model: "gpt-4.1",
          messages: [
            {
              role: "system",
              content: `You are an AI assistant helping to explain the article "${currentArticleTitle}". Format your responses in a clear, direct style using *asterisks* for emphasis. Keep responses focused and concise.`
            },
            { role: "user", content: prompt }
          ],
          temperature: 0.7,
          max_tokens: 4096
        });

        const response = completion.choices[0]?.message?.content || "I apologize, but I couldn't generate a response.";

        setMessages(prev => [
          ...prev,
          {
            role: 'user',
            content: action === 'explain' ? 'Please explain.' : 'Additional resources to go deeper.',
            context: text
          },
          {
            role: 'assistant',
            content: response
          }
        ]);
      } catch (error) {
        console.error('Error:', error);
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: "I apologize, but I encountered an error while processing your request. Please try again."
        }]);
      } finally {
        setIsLoading(false);
        setTimeout(() => {
          if (inputRef.current) {
            inputRef.current.focus();
          }
        }, 100);
      }
    } else {
      setSelectedContext(text);
      setTimeout(() => {
        if (inputRef.current) {
          inputRef.current.focus();
        }
      }, 100);
    }
  };

  const handleArticleNavigation = (chatId: string) => {
    if (!chatHistory[chatId]) return;

    const history = chatHistory[chatId];
    setIsNavigating(true);

    if (history.type === 'tool') {
      onPageChange('tools', history.toolType);
    } else if (onNavigate) {
      onNavigate(history.articleId);
    }

    setIsHistoryExpanded(false);
    setMessages([...history.messages]);
    setCurrentChatId(chatId);
    setHasInteracted(true);
  };

  // — anywhere above handleSubmit inside ChatBot.tsx —

function looksLikeHelpRequest(text: string): boolean {
  return /^(how|what|why|help|explain|suggest|recommend)\b/i.test(text);
}

async function isHelpByLLM(openai: OpenAI, text: string): Promise<boolean> {
  const res = await openai.chat.completions.create({
    model: "gpt-4.1",
    temperature: 0,
    max_tokens: 1,
    messages: [
      { role: "system", content: "You are an intent classifier; reply only 'yes' or 'no'." },
      { role: "user", content: `Is this asking for help or guidance? "${text}"` }
    ]
  });
  return res.choices[0].message.content.trim().toLowerCase() === "yes";
}


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setHasInteracted(true);

if (currentArticleTitle === "Value Curves" &&
    currentStep > 0 &&
    (looksLikeHelpRequest(userMessage) || await isHelpByLLM(openai, userMessage))
) {
  // 1) render the user’s question
  setMessages(ms => [
    ...ms,
    { role: "user", content: userMessage }
  ]);

  const helpPrompt = `
    I’m on Step 3 of the Value Curves flow for ${businessLabel}.  
    My attributes: ${selectedAttributes.join(', ')}.  
    Suggest two real competitors in Products & Services (e.g., for oil: Shell, ExxonMobil), then end with "Ready to choose your two competitors?"
  `;

  let coachInstruction = currentStep === 3
    ? `Suggest 2–3 types of competitors… then end with "Ready to identify your two competitors?"`
    : `Answer in 1–2 sentences, no fluff. End with "Ready to move on?"`;

  setIsLoading(true);
  const helpResp = await openai.chat.completions.create({
    model: "gpt-4.1",
    messages: [
      { role: "system", content: `You are a concise expert coach. ${coachInstruction}` },
      { role: "user",   content: helpPrompt }
    ],
    temperature: 0.3,
    max_tokens: 60
  });
  setMessages(ms => [
    ...ms,
    { role: "assistant", content: helpResp.choices[0].message.content! }
  ]);
  setIsLoading(false);
  return;
}



    // ── START AUDIT CONFIRMATION GUARD ──
if (awaitingAuditConfirmation) {
  const quickYes = /^(y(?:es)?|sure|sounds good|ready)\b/i.test(userMessage);
  const llm = await openai.chat.completions.create({
    model: 'gpt-4.1',
    messages: [{ role: 'system', content: `Classify if this is a "yes": "${userMessage}"` }],
    max_tokens: 1,
    temperature: 0,
  });
  const isYes = quickYes || llm.choices[0].message.content.trim().toLowerCase() === 'yes';

  setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
  setAwaitingAuditConfirmation(false);

  if (isYes) {
    setMessages(prev => [...prev, {
      role: 'assistant',
      content:    
`Question 1/7 [Primary Customer]

*Who is your primary customer?*

This isn't about listing all your customer segments—it's about *choosing one* that gets prioritized when resources are tight. This customer should shape how you allocate resources across the business.

• Who gets *first claim* on your time, money, and innovation?

• Are you clear enough that someone outside your org could guess the answer?`
      }]);
    } else {
      // reproach or re-prompt
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'No problem—whenever you’re ready, just let me know by saying “ready.”'
      }]);
    }
    return;  // bail out so none of the other flows run
  }
  // ── END AUDIT CONFIRMATION GUARD ──


    const isAffirmativeResponse = async (openai: OpenAI, message: string): Promise<boolean> => {
  const prompt = `You are an intent classifier. The user message is:

"${message}"

Does this message express **affirmative confirmation** (e.g., yes, sure, that works, looks good)? Reply with only "yes" or "no".`;

  const result = await openai.chat.completions.create({
    model: 'gpt-4.1',
    messages: [{ role: 'system', content: prompt }],
    max_tokens: 1,
    temperature: 0,
  });

  return result.choices[0]?.message?.content.trim().toLowerCase() === 'yes';
};


const vcWelcomePresent = messages.some(
  msg => msg.role === 'assistant' &&
    msg.content.includes("Ready to get started?") &&
    msg.content.includes("visually compare your offerings")
);

const isAffirmative = await isAffirmativeResponse(openai, userMessage);
const isStartingVCFlow = currentStep === 0 && isAffirmative && vcWelcomePresent;

if (currentStep === 0.5) {
  // FIRST: capture company name
  setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
  setCompanyName(userMessage);

  setMessages(prev => [...prev, {
    role: 'assistant',
    content: valueCurvesFlow.steps.chooseBusiness
  }]);
  setCurrentStep(1);
  return;
}

if (isStartingVCFlow) {
  // THEN: prompt for company name
  setMessages(prev => [
    ...prev,
    { role: 'user', content: userMessage },
    { role: 'assistant', content: "Great — to start, what’s the *name of your company or business*?" }
  ]);
  setCurrentStep(0.5);
  return;
}
    if (awaitingAttributeConfirmation) {
  setMessages(prev => [...prev, { role: 'user', content: userMessage }]);

  /** -----------------------------------------------------------
   *  1️⃣  Quick regex pass (cheap) ➜ if inconclusive, ask the LLM
   * --------------------------------------------------------- */
  const quickYes = /^(y(?:es)?|sure|sounds good|looks (good|right)|works|okay|alright|great|exactly|correct|affirmative|absolutely)\b/i
      .test(userMessage.trim());

  const isAffirmative = quickYes
      ? true
      : await isAffirmativeResponse(openai, userMessage);   // existing helper


  const cleanBiz = initialBusiness;

  if (isAffirmative) {
    const stepThreeMessage = await valueCurvesFlow.steps.ratePerformance(businessLabel || initialBusiness, selectedAttributes, openai);

    setMessages(prev => [...prev, {
      role: 'assistant',
      content: stepThreeMessage
    }]);

    setCurrentStep(3);
    setAwaitingAttributeConfirmation(false);
    setIsLoading(false);
    return;
  } else {
    // 🔄 Parse edits like "remove first, third" and "add trust, flexibility"
    try {
  const editPrompt = `The user originally provided this list of attributes:\n${selectedAttributes.map((a, i) => `${i + 1}. ${a}`).join('\n')}\n\nThey then wrote:\n"${userMessage}"\n\nPlease interpret their message and return a revised list of exactly seven customer-facing attributes that they likely intend to use instead. Keep each attribute short and clear. Return the list only, numbered from 1 to 7.`;

  const editResponse = await openai.chat.completions.create({
    model: "gpt-4.1",
    messages: [
      { role: "system", content: "You are an expert in product strategy and customer insight. Help revise a list of 7 customer attributes based on user edits." },
      { role: "user", content: editPrompt }
    ],
    temperature: 0.7,
    max_tokens: 200
  });

  const rawOutput = editResponse.choices[0]?.message?.content || '';
  const parsedAttributes = rawOutput
    .split('\n')
    .map(line => line.replace(/^[-•\d.\s]+/, '').trim())
    .filter(Boolean);

  if (parsedAttributes.length !== 7) {
    return setMessages(prev => [
      ...prev,
      {
        role: 'assistant',
        content: `Hmm — that revision resulted in *${parsedAttributes.length} attributes*. I need exactly *seven*. Could you try rephrasing or adjusting the list?`
      }
    ]);
  }

  setSelectedAttributes(parsedAttributes);
  const updatedDisplay = `Got it — here's your updated list of **seven attributes**:\n\n${parsedAttributes.map((a, i) => `${i + 1}. ${a}`).join('\n')}\n\n*Does this look right?*`;
  setMessages(prev => [...prev, { role: 'assistant', content: updatedDisplay }]);
  return;

} catch (err) {
  console.error('Attribute revision error:', err);
  setMessages(prev => [...prev, {
    role: 'assistant',
    content: "Sorry, I couldn’t process that revision. Could you try rephrasing your changes?"
  }]);
  return;
}
  }
}
    if (currentStep > 0 && currentStep < Object.keys(valueCurvesFlow.steps).length + 1) {
  setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
  setIsLoading(true);

  try {
    if (currentStep === 1) {
      setInitialBusiness(userMessage);
      const clarifyingQuestion = await valueCurvesFlow.steps.clarifyBusiness(userMessage, userMessage, openai);
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: clarifyingQuestion
      }]);
      setCurrentStep(2);
    } else if (currentStep === 2) {
      const nextStepContent = await valueCurvesFlow.steps.identifyFactors(initialBusiness, userMessage, openai);

      const lines = nextStepContent.split('\n').map(line => line.trim()).filter(Boolean);
      const confirmationLine = lines[0];
      const attributes = lines
        .filter(line => /^[-•\d]/.test(line))
        .map(line => line.replace(/^[-•\d.\s]+/, '').trim());

      setBizConfirmation(confirmationLine);

      // Extract "Bulk Oil Sales by the Gallon" from: Perfect — you're focused on *Bulk Oil Sales by the Gallon*.
      const match = confirmationLine.match(/\*(.*?)\*/);
      if (match) {
        setBusinessLabel(match[1]);
      }
      setSelectedAttributes(attributes);

      const promptWithConfirmation = nextStepContent + '\n\n*Does this look right?*';
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: promptWithConfirmation
      }]);

      setAwaitingAttributeConfirmation(true);
      return;
    } 
    
    /* STEP‑3: grab competitors & show the table UI */
else if (currentStep === 3) {
  // 1) echo the user’s answer
  setMessages(prev => [
    ...prev,
    { role: "user", content: userMessage }
  ]);

  // 2) strip leading “got it”, “okay”, etc.
  const answer = userMessage
    .replace(/^(got it|okay|sure)[\.\!\s]*/i, "")
    .trim();

  // 3) split on comma/and/&/|
  const parts = answer
    .split(/\s*(?:,|and|&|\|)\s*/i)
    .map(p => p.trim())
    .filter(Boolean);

  // 4) pick your two competitors (default second to “Competitor B”)
  const [comp1, comp2] =
    parts.length >= 2 ? [parts[0], parts[1]] : [parts[0], "Competitor B"];

  setCompetitors({ comp1, comp2 });

  // 5) start Step 4
  const intro = `
Great — we’ll compare your *${businessLabel || initialBusiness}* business to *${comp1}* and *${comp2}*.

-----  

*Step 4: Evaluate Performance*

Enter 1–5 ratings for all seven attributes in the table below, then click **Generate Value Curves**.
  `.trim();

  setRatingInputs(
    selectedAttributes.map(attr => ({
      attribute: attr,
      self: "",
      comp1: "",
      comp2: ""
    }))
  );

  setMessages(prev => [
    ...prev,
    { role: "assistant", content: intro }
  ]);

  setCurrentStep(4);
  return;
}


/* STEP‑4: we no longer parse line‑by‑line answers, so just ignore here */

    else if (currentStep === 4) {

  const index = currentAttributeIndex ?? 0;
  const attr = selectedAttributes[index];
  const ratingMatch = userMessage.match(/(\d)[, ]+(\d)[, ]+(\d)/);

  if (!ratingMatch) {
    setMessages(prev => [...prev, {
      role: 'assistant',
      content: `Please enter ratings as three numbers separated by commas or spaces (e.g., "3, 4, 2").`
    }]);
    return;
  }

  const self = parseInt(ratingMatch[1]);
  const comp1Rating = parseInt(ratingMatch[2]);
  const comp2Rating = parseInt(ratingMatch[3]);

  setAttributeRatings(prev => [
    ...prev,
    { attribute: attr, self, comp1: comp1Rating, comp2: comp2Rating }
  ]);

  const nextIndex = index + 1;

  const comp1Name = competitors?.comp1 || 'Competitor A';
  const comp2Name = competitors?.comp2 || 'Competitor B';

  const confirmationMsg = `✅ \u00A0\u00A0*You*: ${self}  /  *${comp1Name}*: ${comp1Rating}  /  *${comp2Name}*: ${comp2Rating}\n\n-----`;

  if (nextIndex >= selectedAttributes.length) {
  const chartMessage: Message = {
  role: 'assistant',
  type: 'chart',
  content: '',        // not used, but required by the interface
  chartData: {
    attributeRatings,
    companyName,
    comp1Name: competitors!.comp1,
    comp2Name: competitors!.comp2,
  },
};

    setMessages(prev => [
  ...prev,
  chartMessage
]);

setCurrentStep(5);                  // still in Step 5 until the user clicks the button

    
  // inside the  if (nextIndex >= selectedAttributes.length)  block
setMessages(prev => [
  ...prev,
  { role: 'assistant', content: confirmationMsg }, // ✅ closes Step‑4
  chartMessage,                                    // ✅ renders the chart
  { role: 'assistant', content: valueCurvesFlow.steps.identifyOpportunities } // ✅ Step‑5 copy BELOW the chart
]);


return;
}



  const nextAttr = selectedAttributes[nextIndex];
  const nextPrompt = `\n\nNow, let’s rate *${nextAttr}*.\n\n• ${companyName || "Your Company"}:\n• ${comp1Name}:\n• ${comp2Name}:`;

  setMessages(prev => [
    ...prev,
    { role: 'assistant', content: confirmationMsg + nextPrompt }
  ]);

  setCurrentAttributeIndex(nextIndex);
  return;
}
      

    // 🔽 DEFAULT case — other steps
    else {
      const stepKeys = Object.keys(valueCurvesFlow.steps);
      const nextStepContent = valueCurvesFlow.steps[stepKeys[currentStep - 1] as keyof typeof valueCurvesFlow.steps];

      if (typeof nextStepContent === 'function') {
        const content = await nextStepContent(businessChoice, userMessage, openai);
        setMessages(prev => [...prev, {
          role: 'assistant',
          content
        }]);
      } else {
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: nextStepContent
        }]);
      }
      setCurrentStep(currentStep + 1);
    }

  } catch (error) {
    console.error('Error processing step:', error);
    setMessages(prev => [...prev, {
      role: 'assistant',
      content: "I apologize, but I encountered an error while processing your response. Please try again."
    }]);
  } finally {
    setIsLoading(false);
  }

  setTimeout(() => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, 100);
  return;
    }

    if (awaitingAudience) {
      setIsLoading(true);
      setMessages(prev => [...prev, { role: 'user', content: userMessage }]);

      try {
        let stakeholderLabel = '';

        const labelPrompt = `The user described their audience as: "${userMessage}". Return a short 1–3 word label that summarizes this audience. Capitalize Each Word. Examples: "Marketing Team", "Executives", "IT", "Skeptical Stakeholders", "Frontline Staff". Do not include punctuation or quotes. Return only the label.`;

        const labelResponse = await openai.chat.completions.create({
          model: 'gpt-4.1',
          messages: [
            { role: 'system', content: 'You are an assistant that extracts short, professional labels from audience descriptions.' },
            { role: 'user', content: labelPrompt }
          ],
          temperature: 0.3,
          max_tokens: 10
        });

        stakeholderLabel = labelResponse.choices[0]?.message?.content.trim() || '';

        if (latestAssessment) {
          const communicationPrompt = `Rewrite the following strategy assessment for a ${userMessage} audience. Adjust the tone, language, and key points so it helps the executive frame the assessment in a way that aligns with what this audience values most.
      
      - For Executives, emphasize strategic implications, ROI, and high-level outcomes.
      - For Leaders, consider the discipline of the team they lead, and emphasize strategic implications, ROI, and high-level outcomes.
      - For Large Teams and the broader organization, highlight day-to-day relevance, collaboration, and shared goals.
      - For Customers, focus on benefits, trust-building, and value.

Assessment to rewrite:
\n\nAssessment:\n${latestAssessment}`;

          const completion = await openai.chat.completions.create({
            model: 'gpt-4.1',
            messages: [
              { role: "system", content: "You are an expert in executive communication. Rewrite the assessment for the intended audience." },
              { role: "user", content: communicationPrompt }
            ],
            temperature: 0.7,
            max_tokens: 1024
          });

          const adviceResponse = completion.choices[0]?.message?.content || 'Error generating communication advice.';
          setMessages(prev => [...prev, { role: 'assistant', content: adviceResponse }]);
          setLatestAssessment(adviceResponse);
          setHasGivenAdvice(true);

          setAuditHistory(prev => [
            ...prev,
            {
              content: adviceResponse,
              date: new Date().toISOString(),
              stakeholder: stakeholderLabel || undefined
            }
          ]);
        }

      } catch (err) {
        console.error(err);
        setMessages(prev => [...prev, { role: 'assistant', content: "Sorry, something went wrong." }]);
      } finally {
        setAwaitingAudience(false);
        setIsLoading(false);
        scrollToBottom();
      }

      return;
    }

    if (userMessage.toLowerCase() === 'peach' && onTriggerPDF) {
      onTriggerPDF();
      return;
    }

    if (hasAskedForPDF && userMessage.toLowerCase() === 'yes' && onTriggerPDF) {
      setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
      onTriggerPDF();
      return;
    }

    if (!currentChatId) {
      const timestamp = new Date().toISOString();
      const chatId = generateChatId(currentArticleTitle, timestamp);
      setCurrentChatId(chatId);

      setChatHistory(prev => ({
        ...prev,
        [chatId]: {
          id: chatId,
          title: currentArticleTitle,
          messages: [],
          articleId: getArticleId(currentArticleTitle),
          createdAt: timestamp,
          type: getContentType(currentArticleTitle),
          toolType: getToolType(currentArticleTitle)
        }
      }));
    }

    const newMessage: Message = {
      role: 'user',
      content: userMessage,
      context: selectedContext || undefined
    };

    setMessages(prev => [...prev, newMessage]);
    updateAuditAnswers();
    setIsLoading(true);

    try {
      let systemPrompt = `You are an AI assistant helping with "${currentArticleTitle}". `;

      if (currentArticleTitle.includes('Strategy Audit')) {
        systemPrompt += `You are a leadership and strategy coach helping the user audit their strategy using Robert Simons' 7 Questions framework.

Key guidelines:
- Keep responses focused and direct
- Use *asterisks* to bold key words or phrases for emphasis
- Never use headings or section titles
- Maintain a professional but conversational tone
- Ask follow-up questions when needed
- Keep track of which of the 7 questions have been covered
- Once the user sufficienty responds to one of the 7 key questions, confirm and move to the next question
- When the user confirms they are ready, finish the audit by providing the user an assessment of their responses along with practical next steps and HBR resources to dig deeper

Here are the 7 key questions the user needs to answer:

1. Who is your primary customer? 
2. How do your core values rank customers, employees, and shareholders? 
3. What key metrics are you tracking? 
4. What boundaries have you set? 
5. How are you creating creative tension? 
6. How committed are employees to helping each other? 
7. What uncertainties keep you up at night? 

Start with this statement, "The goal here is to push your thinking a bit, not to grade your answers but to help you find the blind spots that might exist in your strategic thinking.\n\n*Ready to get started?*"

Once the user confirms they are ready, ask this question "Question 1/7 [Primary Customer]\n\n*Who is your primary customer?*\n\nThis isn't about listing all your customer segments—it's about *choosing one* that gets prioritized when resources are tight. This customer should shape how you allocate resources across the business.\n\n • Who gets *first claim* on your time, money, and innovation?\n\n• Are you clear enough that someone outside your org could guess the answer?"

Don't ask a Key question until the user confirms they are ready to move on.

For each question, start the answer with a clear header in brackets (i.e., [Primary Customer], [Core Values], [Performance Variables], [Strategic Boundaries], [Creative Tension], [Commitment], [Strategic Uncertainties]). Ask follow up questions when needed, continuing to add the header in brackets until moving onto the key question. Put space between bullets in follow ups. When you are ready to move onto the next question, clarify your understanding of their cumulative responses on the Key question and confirm with the user if the user has anything to add. This ensures clean extraction.

After all questions are answered perform an assessment:
- Summarize 2-3 weakest areas
- Provide specific recommendations for improvement
- Suggest 2 relevant HBR articles

A sample audit assessment might look like this:

[Strategy Audit Recap]\n

Here is where you *shine*:\n

• *Primary Customer*:\nYou have a clear focus—CLOs and L&D buyers at very large organizations, and purchasing power is your north star.\n
• *Core values*:\nCustomers come first, with a clear ranking over stakeholders and employees, and you act accordingly.\n
• *Performance Variables*:\nNPS, renewals, and usage—strong signals that you watch what matters for loyalty and growth.\n
• *Strategic Boundaries*:\nExplicitly no SMBs—everyone understands who *not* to serve.\n
• *Collaboration*:\nThe team is "super collaby," with strong cross-functional help and visible daily support.\n

Here is where you could *strengthen*:\n

1. *Creative Tension* (Daily Contests):\n\nWhile daily cash-prize contests are energizing, it's not totally clear if they are directly tied to customer outcomes or strategic goals. If contests are too generic, creativity may not align with what CLOs actually need.
• Tie at least some contests directly to *real customer pain points* e.g., "How might we reduce CLO onboarding time by 30%?"
• Occasionally invite *customer feedback* on contest results to keep the pressure market-driven.\n

2. *Strategic Uncertainties* (AI/Publishing):\n\nYou're aware of AI and publishing disruptions but don't mention structured monitoring or proactive experiments.
• Assign *ownership* for tracking AI trends and publishing shifts (monthly internal briefings, pilot projects, or competitor watch).
• Run a *quarterly scenario planning* session: "If OpenAI or Pearson launches X, what's our response?"\n

HBR resources to *go deeper*:\n

*Competing in the Age of AI* 
https://hbr.org/2020/01/competing-in-the-age-of-ai
Great for understanding how AI might reshape your competitive set.

*How to Build a Culture of Originality*
https://hbr.org/2016/03/how-to-build-a-culture-of-originality
Tips for making sure your creative processes translate to strategic advantage.

---

Let me know if you would like to reframe this for a particular audience.

The user's audit assessment should always have the phrase "[Strategy Audit Recap]" at the top, and it should use those exact categories of "Here is where you shine;", "Hereis where you could strengthen:", and "HBR resources to go deeper:". The last line should always be, "Let me know if you would like to reframe this for a particular audience."
`;

        if (currentArticleTitle.includes('Strategy Audit')) {
          setQuestionCount(prev => prev + 1);
        }
      } else {
        const lastMessage = messages[messages.length - 1]?.content;
        if (lastMessage?.includes("describe your current role and the key challenge")) {
          systemPrompt += `You are helping the user apply concepts from the article to their specific situation. After they describe their situation:
1. Acknowledge their challenge
2. Identify 2-3 relevant concepts from the article
3. Provide a practical 3-5 point action plan
4. Suggest one specific metric to track progress`;
        } else {
          systemPrompt += `Format your responses in a clear, direct style:
- Start with a concise answer that directly addresses the question
- If providing an example, write it in italics without any preceding symbols
- Use *asterisks* around important terms or phrases to make them bold
- Keep responses focused and to the point
- Do not use headings or section titles
- Maintain a professional but conversational tone`;
        }
      }

      if (selectedContext) {
        systemPrompt += `\n\nContext from the article:\n"${selectedContext}"\n\nFocus your response specifically on this context and how it relates to the user's question. Do not bring in information from other parts of the article unless directly relevant to understanding this context.`;
      }

      const articleContent = document.querySelector('.article-content');
      if (articleContent) {
        systemPrompt += `\n\nArticle content available for reference:\n${articleContent.textContent}`;
      }

      const completion = await openai.chat.completions.create({
        model: "gpt-4.1",
        messages: [
          { role: "system", content: systemPrompt },
          ...messages.map(msg => ({
            role: msg.role,
            content: msg.content
          })),
          { role: "user", content: userMessage }
        ],
        temperature: 0.7,
        max_tokens: 4096
      });

      const response = completion.choices[0]?.message?.content || "I apologize, but I couldn't generate a response.";

      const isCoreQuestion = response.includes("Let's move to Question");

      if (currentArticleTitle.includes('Strategy Audit') && isCoreQuestion) {
        setCompletedQuestions(prev => {
          const updated = prev + 1;
          console.log("Completed questions:", updated);
          return updated;
        });
      }

      if (currentArticleTitle.includes('Strategy Audit') && isCoreQuestion && completedQuestions + 1 === 7 && !hasAskedForPDF) {
        console.log("Setting hasAskedForPDF");
        setHasAskedForPDF(true);
      }

      setMessages(prev => [...prev, {
        role: 'assistant',
        content: response,
        type: isCoreQuestion && completedQuestions + 1 === 7 ? 'assessment' : undefined
      }]);

      if (isCoreQuestion && completedQuestions + 1 === 7) {
        setLatestAssessment(response);
      }

      const isAssessmentGenerated = response.includes('[Strategy Audit Recap]') || response.includes('Here is where you shine');

      if (isAssessmentGenerated) {
        setLatestAssessment(response);

        setAuditHistory(prev => [
          ...prev,
          {
            content: response,
            date: new Date().toISOString(),
            stakeholder: undefined
          }
        ]);
      }

      if (isCoreQuestion && completedQuestions + 1 === 7) {
        console.log("Assessment message added");
      }
      setSelectedContext(null);
    } catch (error) {
      console.error('Error:', error);
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: "I apologize, but I encountered an error while processing your request. Please try again."
      }]);
    } finally {
      setIsLoading(false);
      setTimeout(() => {
        if (inputRef.current) {
          inputRef.current.focus();
        }
      }, 100);
    }
  };

  const extractAnswerForSection = (header: string, text: string) => {
    const regex = new RegExp(`\\[${header}\\]\\s*(.*?)\\.(\\s|\\n)`, 'is');
    const match = text.match(regex);
    return match ? match[1].trim() : '';
  }; 

  const handleLLMResponse = async (prompt: string): Promise<string> => {
  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4.1',
      messages: [
        {
          role: 'system',
          content: `You are a strategy advisor helping users interpret value curve charts and identify strategic opportunities. Provide clear, structured summaries.`
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: 0.7,
      max_tokens: 1024
    });

    return completion.choices[0]?.message?.content || 'Sorry, I could not generate insights.';
  } catch (err) {
    console.error('handleLLMResponse error:', err);
    return 'Sorry, I encountered an error while generating strategic insights.';
  }
};

  
  const updateAuditAnswers = () => {
    if (!currentArticleTitle.includes('Strategy Audit')) return;

    


    
    const latestAssistantMessage = [...messages].reverse().find(msg => msg.role === 'assistant')?.content || '';

    setAuditAnswers(prev => ({
      ...prev,
      primaryCustomer: extractAnswerForSection('Primary Customer', latestAssistantMessage),
      coreValues: extractAnswerForSection('Core Values', latestAssistantMessage),
      performanceVariables: extractAnswerForSection('Performance Variables', latestAssistantMessage),
      boundaries: extractAnswerForSection('Strategic Boundaries', latestAssistantMessage),
      creativeTension: extractAnswerForSection('Creative Tension', latestAssistantMessage),
      commitment: extractAnswerForSection('Commitment', latestAssistantMessage),
      uncertainties: extractAnswerForSection('Strategic Uncertainties', latestAssistantMessage),
    }));
  };

  const otherArticles = Object.entries(chatHistory)
    .filter(([_, history]) => {
      if (history.type === 'article') {
        return history.title !== currentArticleTitle;
      }
      return typeof history.title === 'string' &&
        typeof currentArticleTitle === 'string' &&
        !history.title.startsWith(currentArticleTitle.split(' (')[0]);
    })
    .map(([chatId, history]) => ({
      chatId,
      title: history.title,
      messages: [...history.messages],
      articleId: history.articleId,
      createdAt: history.createdAt,
      type: history.type,
      toolType: history.toolType
    }))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const handleCommunicationAdvice = (assessmentContent: string) => {
    setIsLoading(true);
    setMessages(prev => [
      ...prev,
      {
        role: 'assistant',
        content: "I can provide you *tips* on how communicate this audit most effectively. Please identify the *audience* you have in mind, and provide any additional context you care to share."
      }
    ]);
    setAwaitingAudience(true);
    setLatestAssessment(assessmentContent);
    setIsLoading(false);
    scrollToBottom();

    setTimeout(() => {
      inputRef.current?.focus();
    }, 100);
  };

  const syncLatestAssessment = () => {
    const lastAssessment = messages
      .filter(msg => msg.type === 'assessment')
      .pop();

    if (lastAssessment) {
      setLatestAssessment(lastAssessment.content);
    }
  };

  const handleGeneratePDF = () => {
    const lastAssessment = messages
      .filter(msg => msg.type === 'assessment' || msg.content.includes('Strategy Audit Recap'))
      .pop();

    if (!lastAssessment || !lastAssessment.content.trim()) {
      alert("No assessment data available to generate a PDF.");
      return;
    }

    const doc = generateStrategyBrief({ summary: lastAssessment.content });
    doc.save('Strategy_Assessment.pdf');
  };

  return (
    <div className="chatbot-container">
      <div className="header-tools">
        <Highlighter
          isActive={isHighlighterActive}
          onToggle={onHighlighterToggle}
          onAskAI={handleAskAI}
          articleKey={getArticleId(currentArticleTitle)}
        />
        <button
          className="jump-to-assessment-icon"
          onClick={() => {
            setIsLoading(true);

            const sampleAssessment = `[Strategy Audit Recap]

Here is where you *shine*:

• *Primary Customer*:
You have a clear focus—CLOs and L&D buyers at very large organizations, and purchasing power is your north star.

• *Core Values*:
Customers come first, with a clear ranking over stakeholders and employees, and you act accordingly.

• *Performance Variables*:
NPS, renewals, and usage—strong signals that you watch what matters for loyalty and growth.

• *Strategic Boundaries*:
Explicitly no SMBs—everyone understands who *not* to serve.

• *Collaboration*:
The team is "super collaby," with strong cross-functional help and visible daily support.

Here is where you could *strengthen*:

1. *Creative Tension* (Daily Contests):

While daily cash-prize contests are energizing, it's not totally clear if they are directly tied to customer outcomes or strategic goals. If contests are too generic, creativity may not align with what CLOs actually need.

• Tie at least some contests directly to *real customer pain points* e.g., "How might we reduce CLO onboarding time by 30%?"
• Occasionally invite *customer feedback* on contest results to keep the pressure market-driven.

2. *Strategic Uncertainties* (AI/Publishing):

You're aware of AI and publishing disruptions but don't mention structured monitoring or proactive experiments.

• Assign *ownership* for tracking AI trends and publishing shifts (monthly internal briefings, pilot projects, or competitor watch).
• Run a *quarterly scenario planning* session: "If OpenAI or Pearson launches X, what's our response?"

HBR resources to *go deeper*:

*Competing in the Age of AI*  
https://hbr.org/2020/01/competing-in-the-age-of-ai

*How to Build a Culture of Originality*  
https://hbr.org/2016/03/how-to-build-a-culture-of-originality

---

Let me know if you would like to reframe this for a particular audience.`;

            setAuditHistory(prev => [
              ...prev,
              {
                content: sampleAssessment,
                date: new Date().toISOString(),
                stakeholder: '[Sample]'
              }
            ]);

            setMessages(prev => [...prev, {
              role: 'assistant',
              content: sampleAssessment,
              type: 'assessment'
            }]);
            setLatestAssessment(sampleAssessment);
            setHasAskedForPDF(true);
            setIsLoading(false);
            scrollToBottom();
          }}
          title="Jump to Assessment"
        >
          <div style={{ transform: 'translateX(-10px)' }}>
            <Circle size={16} color="green" opacity=".1" strokeWidth={1.5} />
          </div>
        </button>

        {/* …existing green audit‐sample button… */}
<button
  className="jump-to-valuecurve-icon"
  onClick={() => {
    // 1) sample ratings data
    const sampleRatings = [
      { attribute: 'Price',              self: 2, comp1: 4, comp2: 4 },
      { attribute: 'Brand reputation',   self: 5, comp1: 2, comp2: 3 },
      { attribute: 'Quality',            self: 4, comp1: 2, comp2: 2 },
      { attribute: 'Customization',      self: 1, comp1: 3, comp2: 3 },
      { attribute: 'Translation options',self: 1, comp1: 4, comp2: 5 },
      { attribute: 'Customer service',   self: 4, comp1: 3, comp2: 3 },
      { attribute: 'Integration capabilities', self: 2, comp1: 4, comp2: 5 },
    ];

    // 2) render the chart in the chat
    const chartMessage: Message = {
      role: 'assistant',
      type: 'chart',
      content: '',
      chartData: {
        attributeRatings: sampleRatings,
        companyName: 'HBP',
        comp1Name: 'Skillsoft',
        comp2Name: 'LinkedIn'
      }
    };

    // 3) a canned strategic‐insights summary
    const sampleInsights = 
      
      `Executive Summary
      
HBP is positioned as a mid-market corporate learning provider with particular strengths in customer service, translation options, and brand reputation. However, it scores below peers on price/value, quality, and integration capabilities—areas critical for scaling in large enterprises.
      
**Double down on premium support and localization**
HBP leads on customer service and translation support—differentiators to emphasize in your value proposition. Consider bundling white-glove onboarding or multilingual training packages to justify a premium.
      
**Invest in platform integration**
HBP lags on integration capabilities versus LinkedIn. Strategic API partnerships or low-code connectors will be key to winning enterprise deals.
      
**Reassess pricing vs. quality messaging**
Lower perceived quality/price ratios may signal a communications gap. Clarify what “quality” means (e.g., expert-led, research-based content) or invest in UX enhancements to close that perception gap.`;

    // 4) push both into state
    setMessages(msgs => [...msgs, chartMessage, { role: 'assistant', content: sampleInsights }]);

    // 5) build and snapshot a real PDF blob URL into history
const now = new Date().toISOString();
const pdfDoc = generateValueCurvePDF({
  chartDataURL: '',         // capture real toDataURL if desired
  summary:   sampleInsights,
  companyName: 'HBP'
});
const pdfBlob = pdfDoc.output('blob');
const pdfBlobURL = URL.createObjectURL(pdfBlob);
setCurveHistory(h => [
  {
    chartDataURL: '',        // capture real toDataURL if desired
    summary: sampleInsights,
    date: now,
    pdfURL: pdfBlobURL,      // ← now points to a valid PDF blob
    display: `[Sample] Value Curve – HBP – Corporate Learning (${new Date(now).toLocaleDateString()})`
  },
  ...h
]);
  }}
  title="Sample Value Curve Analysis"
>
  <div style={{ transform: 'translateX(-10px)' }}>
    <Circle size={16} color="#F69348" opacity=".1" strokeWidth={1.5} />
  </div>
</button>


      
        
      </div>

      <div className={`chatbot-panel ${isOpen ? 'open' : ''}`}>
        <div className="chatbot-header">
          <h3>AI Assistant</h3>
          <div className="article-title">{currentArticleTitle}</div>
        </div>
        <div className="chatbot-content" ref={contentRef}>
          <div className="messages-container">
            {messages.map((msg, idx) => {
              const lastRecapIndex = messages
                .map((m, i) => (m.content.includes('Strategy Audit Recap') ? i : -1))
                .filter(i => i !== -1)
                .pop();

              if (msg.type === 'chart' && msg.chartData) {
      const { attributeRatings, companyName, comp1Name, comp2Name } = msg.chartData;

      return (
        <div key={idx} className="chart-message">
          <div className="value-curve-chart-container">
            <ValueCurveChart
              attributeRatings={attributeRatings}
              comp1Name={comp1Name}
              comp2Name={comp2Name}
              companyName={companyName}
              optimized={msg.chartData.optimized}
            />

            
          </div>
        </div>
      );
    }

              const saveAuditToHistory = () => {
                const lastAssessment = messages
                  .filter(msg => msg.type === 'assessment' || msg.content.includes('Strategy Audit Recap'))
                  .pop();

                if (lastAssessment) {
                  setAuditHistory(prev => [
                    ...prev,
                    { content: lastAssessment.content, date: new Date().toISOString() }
                  ]);
                }
              };

              const isAssessment = msg.content.includes('Strategy Audit Recap') || msg.content.includes('Absolutely!') || msg.content.includes('Strategy Audit Debrief') || msg.content.includes('https://hbr.org/');

              return (
                <React.Fragment key={idx}>
                  <div className={`message ${msg.role}`}>
                    {msg.context && (
                      <div className="message-context">
                        <strong>Selected text:</strong>
                        <blockquote>{msg.context}</blockquote>
                      </div>
                    )}
                    {formatMessageContent(msg.content)}
                  </div>

                  {isAssessment && idx === messages.length - 1 && (
                    <div className="communication-actions">
                      <div className="left-buttons">
                        <button onClick={() => handleCommunicationAdvice(msg.content)}>
                          {hasGivenAdvice ? 'Customize to Another Audience' : 'Adapt for Stakeholders'}
                        </button>
                      </div>
                      <button
                        onClick={() => navigator.clipboard.writeText(msg.content)}
                        className="clipboard-button"
                        title="Copy Assessment"
                      >
                        <Copy size={16} /> Copy
                      </button>
                    </div>
                  )}
                </React.Fragment>
              );
            })}
            
            
{currentStep === 4 && ratingInputs.length > 0 && competitors && (
  <>
    <ValueCurveTable
      ratings={ratingInputs.filter(r => r.attribute.trim() !== "")}
      comp1Name={competitors.comp1}
      comp2Name={competitors.comp2}
      editable
      highlighted={highlightedAttributes}
      onChange={handleRatingInputChange}
    />
    <div className="generate-curves-button">
      <button
  onClick={handleRatingsSubmit}
  disabled={!allRatingsValid}
  className={!allRatingsValid ? 'disabled' : ''}
>
  Generate Value Curves
</button>

    </div>
  </>
)}


{currentStep === 4 && attributeRatings.length > 0 && competitors && (
  <>
    <ValueCurveTable
      ratings={attributeRatings}
      comp1Name={competitors.comp1}
      comp2Name={competitors.comp2}
    />
    
    {showChart && (
  <div
    style={{ height: `${attributeRatings.length * 30}px` }}
    className="value-curve-chart-container"
  >
    {/* the actual line‑chart */}
    <ValueCurveChart
      attributeRatings={attributeRatings}
      comp1Name={competitors.comp1}
      comp2Name={competitors.comp2}
      companyName={companyName}
    />

    
  </div>
)}

  </>
)}

{currentStep === 5 && !analysisReady && !isLoading && (
  <div className="show-analysis-button">
    <button onClick={handleShowAnalysis} disabled={!competitors}>
      Show Analysis
    </button>
  </div>
)}

            {/* ←── Insert your Step 6 form here ──→ */}
  {showStep6Prompt && !isLoading && (
  <div className="step6-form">
    <div className="step6-field">
      <strong>Where are you going to add more resources?</strong>
      <label>
        {valueCurvesFlow.steps.askAddResources}
      </label>
      <textarea
        rows={3}
        value={step6Add}
        onChange={e => setStep6Add(e.target.value)}
        placeholder="e.g. invest in customer support…"
      />
    </div>
    <div className="step6-field">
      <strong>Where are you going to take resources away?</strong><label>
        {valueCurvesFlow.steps.askRemoveResources}
      </label>
      <textarea
        rows={3}
        value={step6Remove}
        onChange={e => setStep6Remove(e.target.value)}
        placeholder="e.g. reduce spend on low-traffic channels…"
      />
    </div>
    <button
      className="submit-step6"
      onClick={handleActionPlanSubmit}
      disabled={!step6Add.trim() || !step6Remove.trim()}
    >
      Submit Actions
    </button>
  </div>
)}


            {/* …after your Step 6 form… */}
{showStep7Prompt && (
  <>
    
    <ValueCurveTable
      ratings={ratingInputs}
      comp1Name={competitors.comp1}
      comp2Name={competitors.comp2}
      editable
      onChange={handleRatingInputChange}
      addedAttributes={addedAttrs}     // e.g. ['Accessibility', ...]
      removedAttributes={removedAttrs} // e.g. ['Price', ...]
    />

    <div className="generate-curves-button">
      <button 
        onClick={handleOptimize}
        disabled={!allOptimizeValid}
        className={!allOptimizeValid ? 'disabled' : ''}
        >
        Optimize
      </button>
    </div>
  </>
)}


            
            {isLoading && (
              <div className="loading-indicator">
                <span>Processing</span>
                <div className="loading-dots">
                  <div className="loading-dot"></div>
                  <div className="loading-dot"></div>
                  <div className="loading-dot"></div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {otherArticles.length > 0 && (
            <div className="chat-history">
              <div className="chat-history-header" onClick={() => setIsHistoryExpanded(!isHistoryExpanded)}>
                <div className="chat-history-title">
                  <span>Chat History</span>
                  <ChevronDown
                    size={16}
                    className={`chat-history-icon ${isHistoryExpanded ? 'expanded' : ''}`}
                  />
                </div>
              </div>

              <div className={`chat-history-list ${isHistoryExpanded ? 'expanded' : ''}`}>
                {otherArticles.map((history) => (
                  <div
                    key={history.chatId}
                    className="chat-history-item"
                    onClick={() => handleArticleNavigation(history.chatId)}
                  >
                    <div className="chat-history-item-content">
                      <div className="chat-history-item-title">
                        {history.title}
                      </div>
                      <div className="chat-history-item-date">
                        {formatDate(history.createdAt)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="chat-input">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={selectedContext ? "Ask about the highlighted text..." : "Type your question..."}
              disabled={isLoading}
            />
            <button
              type="submit"
              className="send-button"
              disabled={isLoading || !input.trim()}
            >
              <Send size={16} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
});

export default ChatBot as React.ForwardRefExoticComponent<
  ChatBotProps & React.RefAttributes<ChatBotHandle>
>;