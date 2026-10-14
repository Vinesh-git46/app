import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useAtom } from 'jotai';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { 
  canonicalDocumentAtom, 
  uploadedDocumentAtom,
  type CanonicalDocument,
  type DocumentAnalysis,
  type DocumentSection,
} from '@/lib/submission-atoms';
import { parseDocument, cleanExtractedText } from '@/lib/document-parser';
import {
  Send,
  Bot,
  User,
  Sparkles,
  Loader2,
  BookOpen,
  Lightbulb,
  FileText,
  FileSearch,
  AlertCircle,
  Paperclip,
  X,
  Upload,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Eye,
} from 'lucide-react';

interface Citation {
  id: string;
  sectionTitle: string;
  excerpt: string;
  lineNumber: number;
  pageNumber?: number;
  confidence: number;
}

interface SuggestedFollowUp {
  text: string;
  category: string;
  icon: 'document' | 'phase' | 'explore' | 'detail';
  phase?: 'plan' | 'pilot' | 'implement';
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  isDocumentAnswer?: boolean;
  citations?: Citation[];
  suggestedFollowUps?: SuggestedFollowUp[];
}

const suggestedQuestions = [
  { text: 'What templates do I need?', icon: FileText },
  { text: 'How do I calculate ROI?', icon: Lightbulb },
  { text: 'Who can help with pilots?', icon: BookOpen },
];

const documentSuggestedQuestions = [
  { text: 'Summarize this document', icon: FileSearch },
  { text: 'What is the main problem or challenge?', icon: FileSearch },
  { text: 'What budget or costs are mentioned?', icon: FileSearch },
  { text: 'What are the key benefits or outcomes?', icon: FileSearch },
  { text: 'What risks are identified?', icon: FileSearch },
  { text: 'What is the timeline or schedule?', icon: FileSearch },
];

// Re-export types from atoms for internal use
// DocumentAnalysis and DocumentSection are now imported from submission-atoms

// Analyze the full document to understand its structure and content
const analyzeDocument = (text: string): DocumentAnalysis => {
  const words = text.split(/\s+/).filter(w => w.length > 0);
  const wordCount = words.length;
  
  // Extract sections based on common headers or patterns
  const sections: DocumentSection[] = [];
  const sectionPatterns = [
    /^(?:#{1,3}\s*)?(?:\d+\.?\s*)?([A-Z][A-Za-z\s]{2,50}):?$/gm,
    /^(?:#{1,3}\s*)?([A-Z][A-Z\s]{3,40})$/gm,
    /^(?:\*\*|__)([^*_]+)(?:\*\*|__)$/gm,
  ];
  
  const lines = text.split('\n');
  let currentSection: DocumentSection | null = null;
  let currentContent: string[] = [];
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    
    // Check if this line looks like a section header
    const isHeader = (
      (line.length > 3 && line.length < 60 && /^[A-Z]/.test(line) && !line.endsWith('.')) ||
      /^(?:#{1,3}|\*\*|\d+\.)\s*[A-Z]/.test(line) ||
      /^[A-Z][A-Z\s]{3,}$/.test(line)
    );
    
    if (isHeader && line.length > 3) {
      // Save previous section
      if (currentSection && currentContent.length > 0) {
        currentSection.content = currentContent.join('\n').trim();
        if (currentSection.content.length > 20) {
          sections.push(currentSection);
        }
      }
      // Start new section
      currentSection = {
        title: line.replace(/^[#*_\d.]+\s*/, '').replace(/[*_:]+$/, '').trim(),
        content: '',
        startIndex: i,
        lineNumber: i + 1, // 1-based line number
      };
      currentContent = [];
    } else if (line.length > 0) {
      currentContent.push(line);
    }
  }
  
  // Don't forget the last section
  if (currentSection && currentContent.length > 0) {
    currentSection.content = currentContent.join('\n').trim();
    if (currentSection.content.length > 20) {
      sections.push(currentSection);
    }
  }
  
  // If no sections found, create one from the whole document
  if (sections.length === 0) {
    sections.push({
      title: 'Document Content',
      content: text.slice(0, 2000),
      startIndex: 0,
      lineNumber: 1,
    });
  }
  
  // Extract key topics based on frequency and capitalization
  const topicCandidates: Record<string, number> = {};
  const capitalizedWords = text.match(/\b[A-Z][a-z]{3,}(?:\s+[A-Z][a-z]+)*\b/g) || [];
  
  for (const word of capitalizedWords) {
    const normalized = word.toLowerCase();
    if (!['the', 'this', 'that', 'with', 'from', 'have', 'been'].includes(normalized)) {
      topicCandidates[word] = (topicCandidates[word] || 0) + 1;
    }
  }
  
  const keyTopics = Object.entries(topicCandidates)
    .filter(([_, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([topic]) => topic);
  
  // Check for numbers and dates
  const hasNumbers = /\$[\d,]+|\d{1,3}(?:,\d{3})+|\d+%/.test(text);
  const hasDates = /\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2}/.test(text);
  
  // Generate a brief summary from the first few meaningful sentences
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 30).slice(0, 3);
  const summary = sentences.map(s => s.trim()).join('. ') + (sentences.length > 0 ? '.' : '');
  
  return {
    wordCount,
    sections,
    keyTopics,
    hasNumbers,
    hasDates,
    summary: summary.slice(0, 500),
  };
};

// Topic categories for intelligent matching
const TOPIC_CATEGORIES: Record<string, { keywords: string[]; aliases: string[] }> = {
  budget: {
    keywords: ['budget', 'cost', 'funding', 'expenditure', 'expense', 'investment', 'price', 'dollar', '$', 'financial', 'capital', 'money', 'spend', 'revenue', 'fee'],
    aliases: ['costs', 'pricing', 'finances', 'money', 'spending'],
  },
  benefit: {
    keywords: ['benefit', 'advantage', 'value', 'return', 'roi', 'savings', 'improvement', 'gain', 'outcome', 'impact', 'result', 'positive'],
    aliases: ['benefits', 'advantages', 'outcomes', 'results', 'gains'],
  },
  problem: {
    keywords: ['problem', 'issue', 'challenge', 'difficulty', 'obstacle', 'gap', 'need', 'pain', 'current', 'existing', 'limitation'],
    aliases: ['problems', 'issues', 'challenges', 'gaps', 'needs'],
  },
  solution: {
    keywords: ['solution', 'approach', 'strategy', 'method', 'plan', 'proposal', 'recommendation', 'initiative', 'project', 'program'],
    aliases: ['solutions', 'approaches', 'strategies', 'methods', 'plans'],
  },
  timeline: {
    keywords: ['timeline', 'schedule', 'duration', 'phase', 'milestone', 'deadline', 'time', 'period', 'month', 'year', 'week', 'date', 'when', 'start', 'end', 'complete'],
    aliases: ['schedule', 'milestones', 'deadlines', 'timing', 'dates'],
  },
  risk: {
    keywords: ['risk', 'threat', 'concern', 'mitigation', 'contingency', 'uncertainty', 'danger', 'potential', 'could', 'might', 'failure'],
    aliases: ['risks', 'threats', 'concerns', 'mitigations'],
  },
  stakeholder: {
    keywords: ['stakeholder', 'team', 'personnel', 'staff', 'department', 'organization', 'partner', 'user', 'customer', 'client', 'people', 'who'],
    aliases: ['stakeholders', 'teams', 'partners', 'users', 'customers'],
  },
  technology: {
    keywords: ['technology', 'system', 'software', 'hardware', 'platform', 'tool', 'application', 'app', 'digital', 'technical', 'tech'],
    aliases: ['technologies', 'systems', 'tools', 'platforms', 'applications'],
  },
  training: {
    keywords: ['training', 'education', 'learning', 'skills', 'development', 'onboarding', 'teach', 'learn', 'course', 'workshop'],
    aliases: ['trainings', 'courses', 'workshops', 'learning'],
  },
  deployment: {
    keywords: ['deployment', 'implementation', 'rollout', 'launch', 'operationalization', 'install', 'deploy', 'go-live', 'release'],
    aliases: ['deployments', 'implementations', 'rollouts', 'launches'],
  },
  governance: {
    keywords: ['governance', 'oversight', 'management', 'accountability', 'responsibility', 'policy', 'compliance', 'regulation', 'rule'],
    aliases: ['policies', 'regulations', 'rules', 'compliance'],
  },
};

// Phase-aligned question templates for the Plan/Pilot/Implement framework
const PHASE_QUESTIONS: Record<string, { questions: string[]; phase: 'plan' | 'pilot' | 'implement' }> = {
  plan: {
    questions: [
      'What problem does this solve?',
      'What are the expected benefits?',
      'What budget is required?',
      'What risks are identified?',
      'Who are the stakeholders?',
      'What are the strategic goals?',
    ],
    phase: 'plan',
  },
  pilot: {
    questions: [
      'Where should the pilot be conducted?',
      'What metrics will measure success?',
      'What governance is needed?',
      'How long should the pilot run?',
      'What resources are required for pilot?',
    ],
    phase: 'pilot',
  },
  implement: {
    questions: [
      'What is the deployment plan?',
      'What training is needed?',
      'What is the implementation timeline?',
      'How will change be managed?',
      'What are the operational requirements?',
    ],
    phase: 'implement',
  },
};

// Generate context-aware follow-up suggestions based on:
// - Document content (sections, topics discovered)
// - Conversation context (what was just asked/answered)
// - Plan/Pilot/Implement phase alignment
// This is non-destructive and reusable - no document reprocessing needed
const generateFollowUpSuggestions = (
  lastUserQuery: string,
  lastAssistantContent: string,
  documentAnalysis: DocumentAnalysis | null,
  allMessages: Message[],
  hasDocument: boolean
): SuggestedFollowUp[] => {
  const suggestions: SuggestedFollowUp[] = [];
  const lowerQuery = lastUserQuery.toLowerCase();
  const lowerContent = lastAssistantContent.toLowerCase();
  
  // Track what categories have been explored in conversation
  const exploredCategories = new Set<string>();
  for (const msg of allMessages) {
    if (msg.role === 'user') {
      const content = msg.content.toLowerCase();
      for (const [category, { keywords }] of Object.entries(TOPIC_CATEGORIES)) {
        if (keywords.some(kw => content.includes(kw))) {
          exploredCategories.add(category);
        }
      }
    }
  }
  
  // Determine which category was just discussed
  let currentCategory = '';
  for (const [category, { keywords }] of Object.entries(TOPIC_CATEGORIES)) {
    if (keywords.some(kw => lowerQuery.includes(kw) || lowerContent.includes(kw))) {
      currentCategory = category;
      break;
    }
  }
  
  // 1. Document-grounded suggestions (if document available)
  if (hasDocument && documentAnalysis) {
    // Suggest exploring unexplored document sections
    const documentSections = documentAnalysis.sections.map(s => s.title.toLowerCase());
    
    // Find sections that haven't been asked about yet
    const unexploredSections = documentAnalysis.sections.filter(section => {
      const sectionLower = section.title.toLowerCase();
      return !allMessages.some(msg => 
        msg.role === 'user' && msg.content.toLowerCase().includes(sectionLower.slice(0, 10))
      );
    });
    
    if (unexploredSections.length > 0) {
      const nextSection = unexploredSections[0];
      suggestions.push({
        text: `What does it say about ${nextSection.title.toLowerCase()}?`,
        category: 'document-section',
        icon: 'document',
      });
    }
    
    // Suggest based on document topics not yet explored
    const unexploredTopics = documentAnalysis.keyTopics.filter(topic => {
      const topicLower = topic.toLowerCase();
      return !allMessages.some(msg =>
        msg.role === 'user' && msg.content.toLowerCase().includes(topicLower)
      );
    });
    
    if (unexploredTopics.length > 0 && suggestions.length < 2) {
      suggestions.push({
        text: `Tell me about ${unexploredTopics[0]}`,
        category: 'document-topic',
        icon: 'document',
      });
    }
    
    // If document has numbers and budget wasn't explored, suggest it
    if (documentAnalysis.hasNumbers && !exploredCategories.has('budget') && currentCategory !== 'budget') {
      suggestions.push({
        text: 'What costs or budget are mentioned?',
        category: 'budget',
        icon: 'explore',
      });
    }
    
    // If document has dates and timeline wasn't explored, suggest it
    if (documentAnalysis.hasDates && !exploredCategories.has('timeline') && currentCategory !== 'timeline') {
      suggestions.push({
        text: 'What is the timeline or schedule?',
        category: 'timeline',
        icon: 'explore',
      });
    }
  }
  
  // 2. Conversation context suggestions (dig deeper into current topic)
  if (currentCategory) {
    const deepDiveQuestions: Record<string, string[]> = {
      budget: ['How are the costs broken down?', 'What is the ROI calculation?', 'What funding sources are identified?'],
      benefit: ['How will benefits be measured?', 'What is the expected timeline for benefits?', 'Who will benefit most?'],
      problem: ['What causes this problem?', 'Who is affected by this problem?', 'What has been tried before?'],
      solution: ['What alternatives were considered?', 'What makes this approach unique?', 'What dependencies exist?'],
      timeline: ['What are the key milestones?', 'What could delay the timeline?', 'When is the earliest start date?'],
      risk: ['How will risks be mitigated?', 'What is the highest priority risk?', 'Who is responsible for risk management?'],
      stakeholder: ['What are stakeholder responsibilities?', 'How will stakeholders be engaged?', 'Who makes final decisions?'],
      technology: ['What is the technology architecture?', 'What integrations are needed?', 'What is the technology roadmap?'],
      training: ['Who needs training?', 'How long will training take?', 'What training materials exist?'],
      deployment: ['What is the rollout strategy?', 'What environments are needed?', 'How will deployment be validated?'],
      governance: ['What oversight is required?', 'Who has approval authority?', 'What compliance requirements exist?'],
    };
    
    const categoryDeepDives = deepDiveQuestions[currentCategory] || [];
    const unusedDeepDive = categoryDeepDives.find(q => {
      const qLower = q.toLowerCase();
      return !allMessages.some(msg => msg.content.toLowerCase().includes(qLower.slice(0, 15)));
    });
    
    if (unusedDeepDive && suggestions.length < 4) {
      suggestions.push({
        text: unusedDeepDive,
        category: currentCategory,
        icon: 'detail',
      });
    }
  }
  
  // 3. Phase-aware suggestions (based on Plan/Pilot/Implement framework)
  // Determine which phase to suggest based on explored categories
  const planCategories = ['problem', 'solution', 'budget', 'benefit', 'risk', 'stakeholder'];
  const pilotCategories = ['timeline', 'stakeholder', 'governance'];
  const implementCategories = ['deployment', 'training', 'governance', 'technology'];
  
  const planExplored = planCategories.filter(c => exploredCategories.has(c)).length;
  const pilotExplored = pilotCategories.filter(c => exploredCategories.has(c)).length;
  const implementExplored = implementCategories.filter(c => exploredCategories.has(c)).length;
  
  // Suggest from least explored phase
  let suggestedPhase: 'plan' | 'pilot' | 'implement' = 'plan';
  if (planExplored > 2 && pilotExplored < 2) suggestedPhase = 'pilot';
  else if (pilotExplored > 1 && implementExplored < 2) suggestedPhase = 'implement';
  
  const phaseQuestions = PHASE_QUESTIONS[suggestedPhase].questions;
  const unusedPhaseQuestion = phaseQuestions.find(q => {
    const qLower = q.toLowerCase();
    return !allMessages.some(msg => msg.content.toLowerCase().includes(qLower.slice(0, 12)));
  });
  
  if (unusedPhaseQuestion && suggestions.length < 5) {
    suggestions.push({
      text: unusedPhaseQuestion,
      category: suggestedPhase,
      icon: 'phase',
      phase: suggestedPhase,
    });
  }
  
  // 4. Cross-topic exploration (suggest related categories not yet explored)
  const relatedCategories: Record<string, string[]> = {
    problem: ['solution', 'benefit', 'stakeholder'],
    solution: ['budget', 'timeline', 'risk'],
    budget: ['benefit', 'timeline', 'risk'],
    benefit: ['budget', 'stakeholder', 'timeline'],
    timeline: ['deployment', 'training', 'risk'],
    risk: ['governance', 'budget', 'stakeholder'],
    stakeholder: ['governance', 'training', 'benefit'],
    technology: ['deployment', 'training', 'budget'],
    training: ['deployment', 'stakeholder', 'timeline'],
    deployment: ['training', 'governance', 'timeline'],
    governance: ['stakeholder', 'risk', 'deployment'],
  };
  
  const related = relatedCategories[currentCategory] || [];
  const unexploredRelated = related.find(cat => !exploredCategories.has(cat));
  
  if (unexploredRelated && suggestions.length < 5) {
    const categoryQuestionMap: Record<string, string> = {
      problem: 'What is the core problem or challenge?',
      solution: 'What solution approach is proposed?',
      budget: 'What is the estimated budget?',
      benefit: 'What benefits are expected?',
      timeline: 'What is the expected timeline?',
      risk: 'What risks have been identified?',
      stakeholder: 'Who are the key stakeholders?',
      technology: 'What technology is involved?',
      training: 'What training will be required?',
      deployment: 'How will this be deployed?',
      governance: 'What governance is needed?',
    };
    
    suggestions.push({
      text: categoryQuestionMap[unexploredRelated] || `What about ${unexploredRelated}?`,
      category: unexploredRelated,
      icon: 'explore',
    });
  }
  
  // Limit to 3-5 suggestions, prioritizing diversity
  const uniqueSuggestions: SuggestedFollowUp[] = [];
  const seenCategories = new Set<string>();
  
  for (const suggestion of suggestions) {
    if (uniqueSuggestions.length >= 5) break;
    if (!seenCategories.has(suggestion.category)) {
      uniqueSuggestions.push(suggestion);
      seenCategories.add(suggestion.category);
    }
  }
  
  // Ensure at least 3 suggestions if possible
  if (uniqueSuggestions.length < 3 && suggestions.length > uniqueSuggestions.length) {
    for (const suggestion of suggestions) {
      if (uniqueSuggestions.length >= 3) break;
      if (!uniqueSuggestions.includes(suggestion)) {
        uniqueSuggestions.push(suggestion);
      }
    }
  }
  
  return uniqueSuggestions.slice(0, 5);
};

interface RelevantContentResult {
  found: boolean;
  excerpts: string[];
  sections: string[];
  confidence: number;
  citations: Citation[];
}

// Find relevant content from document based on query
const findRelevantContent = (
  documentText: string, 
  query: string,
  analysis: DocumentAnalysis
): RelevantContentResult => {
  const lowerQuery = query.toLowerCase();
  const citations: Citation[] = [];
  
  // Determine which categories the query relates to
  const matchedCategories: string[] = [];
  let searchKeywords: string[] = [];
  
  for (const [category, { keywords, aliases }] of Object.entries(TOPIC_CATEGORIES)) {
    const allTerms = [...keywords, ...aliases];
    if (allTerms.some(term => lowerQuery.includes(term))) {
      matchedCategories.push(category);
      searchKeywords.push(...keywords);
    }
  }
  
  // If no category match, use query words directly
  if (searchKeywords.length === 0) {
    searchKeywords = lowerQuery
      .split(/\s+/)
      .filter(w => w.length > 3 && !['what', 'where', 'when', 'which', 'how', 'does', 'this', 'that', 'with', 'from', 'about', 'tell', 'describe', 'explain'].includes(w));
  }
  
  // Search through sections for relevant content
  const sectionMatches: { section: DocumentSection; score: number }[] = [];
  
  for (const section of analysis.sections) {
    const lowerContent = section.content.toLowerCase();
    const lowerTitle = section.title.toLowerCase();
    let score = 0;
    
    // Check title matches (higher weight)
    for (const keyword of searchKeywords) {
      if (lowerTitle.includes(keyword)) {
        score += 3;
      }
    }
    
    // Check content matches
    for (const keyword of searchKeywords) {
      const matches = (lowerContent.match(new RegExp(keyword, 'gi')) || []).length;
      score += matches;
    }
    
    if (score > 0) {
      sectionMatches.push({ section, score });
    }
  }
  
  // Sort by score and get top matches
  sectionMatches.sort((a, b) => b.score - a.score);
  
  if (sectionMatches.length === 0) {
    // Fallback: search sentences directly
    const sentences = documentText.split(/[.!?]+/).filter(s => s.trim().length > 30);
    const sentenceMatches: { sentence: string; score: number; lineNum: number }[] = [];
    
    // Track approximate line numbers for fallback sentences
    let charCount = 0;
    const lineBreaks = documentText.split('\n').map(line => {
      charCount += line.length + 1;
      return charCount;
    });
    
    const getLineNumber = (text: string): number => {
      const pos = documentText.indexOf(text);
      if (pos === -1) return 1;
      let lineNum = 1;
      for (const breakPos of lineBreaks) {
        if (pos < breakPos) break;
        lineNum++;
      }
      return lineNum;
    };
    
    for (const sentence of sentences) {
      const lowerSentence = sentence.toLowerCase();
      let score = 0;
      for (const keyword of searchKeywords) {
        if (lowerSentence.includes(keyword)) {
          score++;
        }
      }
      if (score > 0) {
        sentenceMatches.push({ 
          sentence: sentence.trim(), 
          score, 
          lineNum: getLineNumber(sentence) 
        });
      }
    }
    
    sentenceMatches.sort((a, b) => b.score - a.score);
    
    if (sentenceMatches.length === 0) {
      return { found: false, excerpts: [], sections: [], confidence: 0, citations: [] };
    }
    
    const topSentences = sentenceMatches.slice(0, 4);
    
    // Create citations for fallback sentences
    topSentences.forEach((match, idx) => {
      citations.push({
        id: `cite-fallback-${idx}`,
        sectionTitle: 'Document',
        excerpt: match.sentence.slice(0, 200) + (match.sentence.length > 200 ? '...' : ''),
        lineNumber: match.lineNum,
        confidence: Math.min(0.8, match.score / 3),
      });
    });
    
    return {
      found: true,
      excerpts: topSentences.map(m => m.sentence),
      sections: [],
      confidence: Math.min(0.8, sentenceMatches[0].score / 3),
      citations,
    };
  }
  
  // Get excerpts from top matching sections
  const topSections = sectionMatches.slice(0, 3);
  const excerpts: string[] = [];
  const sectionNames: string[] = [];
  
  for (const { section, score } of topSections) {
    sectionNames.push(section.title);
    // Get the most relevant sentences from this section
    const sentences = section.content.split(/[.!?]+/).filter(s => s.trim().length > 20);
    const relevantSentences = sentences.filter(s => {
      const lower = s.toLowerCase();
      return searchKeywords.some(kw => lower.includes(kw));
    }).slice(0, 2);
    
    const selectedSentences = relevantSentences.length > 0 
      ? relevantSentences.map(s => s.trim())
      : sentences.length > 0 
        ? [sentences[0].trim()]
        : [];
    
    // Create citation for each excerpt from this section
    selectedSentences.forEach((sentence, idx) => {
      excerpts.push(sentence);
      citations.push({
        id: `cite-${section.startIndex}-${idx}`,
        sectionTitle: section.title,
        excerpt: sentence.slice(0, 250) + (sentence.length > 250 ? '...' : ''),
        lineNumber: section.lineNumber,
        confidence: Math.min(0.95, score / 4),
      });
    });
  }
  
  return {
    found: true,
    excerpts: excerpts.slice(0, 5),
    sections: sectionNames,
    confidence: Math.min(0.95, topSections[0].score / 4),
    citations: citations.slice(0, 5),
  };
};

interface DocumentAnswerResult {
  content: string;
  citations: Citation[];
}

// Generate comprehensive document-grounded answer with citations
const generateDocumentAnswer = (
  query: string, 
  documentText: string, 
  fileName: string,
  analysis: DocumentAnalysis
): DocumentAnswerResult => {
  const lowerQuery = query.toLowerCase();
  
  // Handle summarization requests - no citations needed for summary
  if (lowerQuery.includes('summar') || lowerQuery.includes('overview') || lowerQuery.includes('what is this') || lowerQuery.includes('about this') || lowerQuery.match(/^what.*document/)) {
    const sectionList = analysis.sections
      .slice(0, 5)
      .map((s, idx) => `• **${s.title}** [§${idx + 1}]`)
      .join('\n');
    
    const topicList = analysis.keyTopics.slice(0, 5).join(', ');
    
    let content = `📄 **Document Summary: ${fileName}**\n\n`;
    content += `This document contains approximately **${analysis.wordCount.toLocaleString()} words** `;
    content += analysis.hasNumbers ? 'with financial/numerical data' : '';
    content += analysis.hasDates ? ' and timeline information' : '';
    content += '.\n\n';
    
    if (analysis.summary) {
      content += `**Overview:**\n${analysis.summary}\n\n`;
    }
    
    if (analysis.sections.length > 1) {
      content += `**Key Sections Identified:**\n${sectionList}\n\n`;
    }
    
    if (topicList) {
      content += `**Key Topics:** ${topicList}\n\n`;
    }
    
    content += `*Ask me specific questions about any of these topics to get detailed information from the document.*`;
    
    // Create citations for each section in the summary
    const summaryCitations: Citation[] = analysis.sections.slice(0, 5).map((section, idx) => ({
      id: `cite-summary-${idx}`,
      sectionTitle: section.title,
      excerpt: section.content.slice(0, 200) + (section.content.length > 200 ? '...' : ''),
      lineNumber: section.lineNumber,
      confidence: 1.0,
    }));
    
    return { content, citations: summaryCitations };
  }
  
  // Find relevant content for the query
  const { found, excerpts, sections, confidence, citations } = findRelevantContent(documentText, query, analysis);
  
  if (!found || excerpts.length === 0) {
    // Provide helpful alternatives - no citations for failed search
    const availableSections = analysis.sections.slice(0, 4).map(s => s.title);
    let content = `🔍 I couldn't find specific information about "${query.slice(0, 50)}" in **${fileName}**.\n\n`;
    
    if (availableSections.length > 0) {
      content += `**Available sections I can search:**\n`;
      content += availableSections.map(s => `• ${s}`).join('\n');
      content += `\n\n`;
    }
    
    content += `**Try asking:**\n`;
    content += `• "Summarize this document"\n`;
    content += `• "What does the document say about [specific topic]?"\n`;
    content += `• Questions about the sections listed above\n\n`;
    content += `*I can only answer based on content in your uploaded document.*`;
    
    return { content, citations: [] };
  }
  
  // Format the response based on query type
  const icon = getQueryIcon(lowerQuery);
  const title = getQueryTitle(lowerQuery, fileName);
  
  let content = `${icon} **${title}**\n\n`;
  
  // Add section references if available
  if (sections.length > 0) {
    content += `📍 *Found in: ${sections.join(', ')}*\n\n`;
  }
  
  // Add excerpts with citation markers
  content += `**From the document:**\n\n`;
  
  excerpts.forEach((excerpt, idx) => {
    // Clean and format the excerpt
    const cleanExcerpt = excerpt.replace(/\s+/g, ' ').trim();
    if (cleanExcerpt.length > 0) {
      // Add citation marker [1], [2], etc.
      content += `> ${cleanExcerpt} **[${idx + 1}]**\n\n`;
    }
  });
  
  // Extract and highlight numbers if relevant
  if (lowerQuery.match(/budget|cost|price|money|dollar|spend|\$|amount|number|how much/)) {
    const allText = excerpts.join(' ');
    const numbers = allText.match(/\$[\d,]+(?:\.\d{2})?|\d{1,3}(?:,\d{3})+(?:\.\d{2})?|\d+%/g);
    if (numbers && numbers.length > 0) {
      const uniqueNumbers = [...new Set(numbers)];
      content += `**📊 Key figures:** ${uniqueNumbers.slice(0, 5).join(', ')}\n\n`;
    }
  }
  
  // Add confidence indicator
  const confidenceLabel = confidence >= 0.8 ? 'High' : confidence >= 0.5 ? 'Medium' : 'Low';
  const confidenceColor = confidence >= 0.8 ? '🟢' : confidence >= 0.5 ? '🟡' : '🟠';
  content += `${confidenceColor} *Relevance: ${confidenceLabel} (${Math.round(confidence * 100)}%)*`;
  
  return { content, citations };
};

// Helper to get appropriate icon for query type
const getQueryIcon = (query: string): string => {
  if (query.match(/budget|cost|price|money|dollar|spend|\$/)) return '💰';
  if (query.match(/benefit|advantage|value|gain|outcome|result/)) return '✅';
  if (query.match(/problem|challenge|issue|obstacle|gap/)) return '🎯';
  if (query.match(/risk|threat|concern|danger/)) return '⚠️';
  if (query.match(/timeline|schedule|when|deadline|date|duration/)) return '📅';
  if (query.match(/stakeholder|team|who|people|partner/)) return '👥';
  if (query.match(/solution|approach|strategy|method|how/)) return '💡';
  if (query.match(/technology|system|tool|platform/)) return '🔧';
  if (query.match(/training|learn|skill|education/)) return '📚';
  if (query.match(/deploy|implement|launch|rollout/)) return '🚀';
  return '📄';
};

// Helper to get appropriate title for query type
const getQueryTitle = (query: string, fileName: string): string => {
  if (query.match(/budget|cost|price|money|dollar|spend|\$/)) return `Budget & Cost Information`;
  if (query.match(/benefit|advantage|value|gain|outcome|result/)) return `Benefits & Outcomes`;
  if (query.match(/problem|challenge|issue|obstacle|gap/)) return `Problem Statement`;
  if (query.match(/risk|threat|concern|danger/)) return `Risk Information`;
  if (query.match(/timeline|schedule|when|deadline|date|duration/)) return `Timeline & Schedule`;
  if (query.match(/stakeholder|team|who|people|partner/)) return `Stakeholders & Team`;
  if (query.match(/solution|approach|strategy|method|how/)) return `Solution & Approach`;
  if (query.match(/technology|system|tool|platform/)) return `Technology Details`;
  if (query.match(/training|learn|skill|education/)) return `Training Information`;
  if (query.match(/deploy|implement|launch|rollout/)) return `Implementation Plan`;
  return `From ${fileName}`;
};

// Simulated responses based on keywords (for non-document queries)
const getSimulatedResponse = (query: string): string => {
  const lowerQuery = query.toLowerCase();

  if (lowerQuery.includes('template') || lowerQuery.includes('document')) {
    return `For your submission, I recommend these templates:\n\n📄 **Problem Statement Template** - Start with defining your challenge clearly\n📊 **Cost-Benefit Analysis Worksheet** - Essential for the budget section\n📋 **Risk Assessment Matrix** - Helps identify and categorize risks\n\nYou can find these in the Templates section of the Knowledge Hub. Would you like me to explain how to use any of them?`;
  }

  if (lowerQuery.includes('roi') || lowerQuery.includes('return') || lowerQuery.includes('benefit')) {
    return `To calculate ROI for your technology initiative:\n\n**ROI Formula:**\n\`(Total Benefits - Total Costs) / Total Costs × 100\`\n\n**Tips:**\n• Include all lifecycle costs (implementation, training, O&M)\n• Quantify soft benefits where possible (time savings, safety improvements)\n• Use the Cost-Benefit Analysis template for consistency\n• Consider a 5-10 year projection period\n\nThe system will automatically calculate your ROI estimate once you enter budget and benefits figures.`;
  }

  if (lowerQuery.includes('pilot') || lowerQuery.includes('test') || lowerQuery.includes('corridor')) {
    return `For pilot program assistance, here are your key contacts:\n\n👤 **Jennifer Thompson** - Pilot Project Coordinator\n   📧 jthompson@example.gov\n\n👤 **David Kim** - Innovation Lead\n   📧 dkim@example.gov\n\n**Available Corridors:**\n• I-85 North Corridor\n• Atlanta Beltline\n• SR-400 Express Lanes\n\nWould you like more details about any specific corridor?`;
  }

  if (lowerQuery.includes('goal') || lowerQuery.includes('strategic') || lowerQuery.includes('alignment')) {
    return `Strategic alignment is crucial for approval. Consider these goals:\n\n🎯 **Safety Enhancement** - Reducing accidents and incidents\n🎯 **Mobility Improvement** - Reducing congestion and travel times\n🎯 **Environmental Sustainability** - Reducing emissions and environmental impact\n🎯 **Economic Development** - Supporting regional growth\n\nSelect the goal that best aligns with your initiative's primary outcome. Multi-goal alignment strengthens your submission.`;
  }

  if (lowerQuery.includes('program') || lowerQuery.includes('technology') || lowerQuery.includes('existing')) {
    return `Before proposing new technology, check if similar solutions exist:\n\n🚗 **Autonomous Vehicles** - Connected and automated vehicle initiatives\n🚦 **Smart Traffic Signals** - Adaptive signal control systems\n🚌 **Electric Bus Fleet** - Zero-emission transit programs\n🛡️ **C-V2X** - Vehicle-to-everything communication\n\nBrowse the Programs tab in Knowledge Hub to see all 9 active programs. This helps avoid duplicate investments!`;
  }

  if (lowerQuery.includes('risk') || lowerQuery.includes('assessment')) {
    return `Common risks to consider for technology initiatives:\n\n⚠️ **Technical Risks**\n• Integration challenges with legacy systems\n• Technology maturity concerns\n\n⚠️ **Operational Risks**\n• Staff training and adoption\n• Maintenance requirements\n\n⚠️ **Financial Risks**\n• Budget overruns\n• Delayed ROI realization\n\nUse the Risk Assessment Matrix template to document and rate each risk.`;
  }

  if (lowerQuery.includes('help') || lowerQuery.includes('contact') || lowerQuery.includes('who')) {
    return `Here are your key contacts:\n\n👤 **Sarah Martinez** - Technology Program Manager\n   Best for: Overall guidance and approval process\n\n👤 **David Kim** - Innovation Lead\n   Best for: New technology evaluation\n\n👤 **Jennifer Thompson** - Pilot Project Coordinator\n   Best for: Pilot setup and corridor selection\n\n👤 **Michael Chen** - Strategic Planning Analyst\n   Best for: Strategic alignment and analysis\n\nAll contacts are available in the Contacts tab.`;
  }

  // Default response
  return `I can help you with your technology submission! Here are some things I can assist with:\n\n• Finding the right **templates** and documents\n• Understanding **ROI calculations** and cost-benefit analysis\n• Identifying **strategic goals** alignment\n• Connecting you with **subject matter experts**\n• Explaining existing **programs and technologies**\n• Guidance on **pilot project** setup\n\nWhat would you like to know more about?`;
};

const ACCEPTED_EXTENSIONS = ['.docx', '.txt', '.doc', '.pdf'];

// Component to render message content with interactive citations
interface MessageContentProps {
  content: string;
  citations?: Citation[];
  onCitationClick: (citation: Citation) => void;
}

function MessageContent({ content, citations, onCitationClick }: MessageContentProps) {
  // If no citations, just render the content as-is
  if (!citations || citations.length === 0) {
    return <div className="whitespace-pre-wrap">{content}</div>;
  }

  // Parse content to find citation markers like [1], [2], etc. and make them clickable
  const parts: React.ReactNode[] = [];
  const citationPattern = /\*\*\[(\d+)\]\*\*/g;
  let lastIndex = 0;
  let match;

  while ((match = citationPattern.exec(content)) !== null) {
    // Add text before the citation
    if (match.index > lastIndex) {
      parts.push(
        <span key={`text-${lastIndex}`}>
          {content.slice(lastIndex, match.index)}
        </span>
      );
    }

    // Get the citation number (1-indexed)
    const citationNum = parseInt(match[1], 10);
    const citation = citations[citationNum - 1];

    if (citation) {
      // Add clickable citation badge
      parts.push(
        <button
          key={`cite-${citationNum}`}
          onClick={() => onCitationClick(citation)}
          className="inline-flex items-center justify-center min-w-[1.25rem] h-5 px-1 mx-0.5 text-xs font-semibold bg-chart-2/20 text-chart-2 rounded-full hover:bg-chart-2/30 transition-colors cursor-pointer align-baseline"
          title={`View source: ${citation.sectionTitle}`}
        >
          {citationNum}
        </button>
      );
    } else {
      // Fallback: just render the text
      parts.push(<span key={`cite-fallback-${citationNum}`}>{match[0]}</span>);
    }

    lastIndex = match.index + match[0].length;
  }

  // Add remaining text
  if (lastIndex < content.length) {
    parts.push(
      <span key={`text-end`}>
        {content.slice(lastIndex)}
      </span>
    );
  }

  return <div className="whitespace-pre-wrap">{parts}</div>;
}

// Citation preview panel component
interface CitationPreviewProps {
  citation: Citation;
  onClose: () => void;
  fileName: string;
}

function CitationPreview({ citation, onClose, fileName }: CitationPreviewProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 10, scale: 0.95 }}
      className="absolute bottom-full left-0 right-0 mb-2 mx-3 z-10"
    >
      <div className="bg-card border border-chart-2/30 rounded-xl shadow-lg overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-3 py-2 bg-chart-2/10 border-b border-chart-2/20">
          <div className="flex items-center gap-2">
            <div className="size-5 rounded-full bg-chart-2/20 flex items-center justify-center">
              <FileText className="size-3 text-chart-2" />
            </div>
            <div>
              <p className="text-xs font-semibold text-chart-2">Source Citation</p>
              <p className="text-[10px] text-muted-foreground">{fileName}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-chart-2/20 rounded-full transition-colors"
          >
            <X className="size-3.5 text-muted-foreground" />
          </button>
        </div>
        
        {/* Content */}
        <div className="p-3 space-y-2">
          {/* Section & line info */}
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant="outline" className="text-xs bg-chart-2/5 border-chart-2/20 text-chart-2">
              📍 {citation.sectionTitle}
            </Badge>
            <Badge variant="outline" className="text-xs">
              Line ~{citation.lineNumber}
            </Badge>
            <Badge 
              variant="outline" 
              className={cn(
                "text-xs",
                citation.confidence >= 0.8 
                  ? "bg-green-500/10 border-green-500/20 text-green-700" 
                  : citation.confidence >= 0.5 
                    ? "bg-yellow-500/10 border-yellow-500/20 text-yellow-700"
                    : "bg-orange-500/10 border-orange-500/20 text-orange-700"
              )}
            >
              {citation.confidence >= 0.8 ? '🟢' : citation.confidence >= 0.5 ? '🟡' : '🟠'} {Math.round(citation.confidence * 100)}% match
            </Badge>
          </div>
          
          {/* Excerpt */}
          <div className="text-sm text-muted-foreground bg-muted/50 rounded-lg p-3 border-l-2 border-chart-2/40">
            <p className="italic">"{citation.excerpt}"</p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// Follow-up suggestions component with phase-aware styling
interface FollowUpSuggestionsProps {
  suggestions: SuggestedFollowUp[];
  onSelectSuggestion: (text: string) => void;
  isLastMessage: boolean;
}

function FollowUpSuggestions({ suggestions, onSelectSuggestion, isLastMessage }: FollowUpSuggestionsProps) {
  if (!suggestions || suggestions.length === 0 || !isLastMessage) return null;
  
  const getIconForSuggestion = (suggestion: SuggestedFollowUp) => {
    switch (suggestion.icon) {
      case 'document':
        return <FileText className="size-3" />;
      case 'phase':
        return suggestion.phase === 'plan' 
          ? <Lightbulb className="size-3" />
          : suggestion.phase === 'pilot'
            ? <Eye className="size-3" />
            : <CheckCircle2 className="size-3" />;
      case 'detail':
        return <FileSearch className="size-3" />;
      case 'explore':
      default:
        return <Sparkles className="size-3" />;
    }
  };
  
  const getStyleForSuggestion = (suggestion: SuggestedFollowUp) => {
    // Phase-aware coloring
    if (suggestion.phase === 'plan') {
      return 'bg-primary/10 hover:bg-primary/20 text-primary border-primary/20';
    }
    if (suggestion.phase === 'pilot') {
      return 'bg-chart-2/10 hover:bg-chart-2/20 text-chart-2 border-chart-2/20';
    }
    if (suggestion.phase === 'implement') {
      return 'bg-chart-3/10 hover:bg-chart-3/20 text-chart-3 border-chart-3/20';
    }
    
    // Category-based coloring
    if (suggestion.icon === 'document') {
      return 'bg-chart-3/10 hover:bg-chart-3/20 text-chart-3 border-chart-3/20';
    }
    if (suggestion.icon === 'detail') {
      return 'bg-chart-2/10 hover:bg-chart-2/20 text-chart-2 border-chart-2/20';
    }
    
    return 'bg-muted hover:bg-muted/80 border-muted-foreground/10';
  };
  
  const getPhaseBadge = (suggestion: SuggestedFollowUp) => {
    if (!suggestion.phase) return null;
    
    const phaseLabels = {
      plan: 'Plan',
      pilot: 'Pilot',
      implement: 'Implement',
    };
    
    const phaseColors = {
      plan: 'bg-primary/20 text-primary',
      pilot: 'bg-chart-2/20 text-chart-2',
      implement: 'bg-chart-3/20 text-chart-3',
    };
    
    return (
      <span className={cn(
        'ml-1 px-1.5 py-0.5 text-[10px] font-medium rounded-sm',
        phaseColors[suggestion.phase]
      )}>
        {phaseLabels[suggestion.phase]}
      </span>
    );
  };
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3, duration: 0.3 }}
      className="mt-3 pt-3 border-t border-dashed border-muted-foreground/20"
    >
      <p className="text-xs text-muted-foreground mb-2 flex items-center gap-1.5">
        <Sparkles className="size-3 text-primary" />
        Follow-up questions:
      </p>
      <div className="flex flex-wrap gap-1.5">
        {suggestions.map((suggestion, idx) => (
          <motion.button
            key={`${suggestion.text}-${idx}`}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.4 + idx * 0.1 }}
            onClick={() => onSelectSuggestion(suggestion.text)}
            className={cn(
              'flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-full transition-all border',
              'hover:shadow-sm active:scale-95',
              getStyleForSuggestion(suggestion)
            )}
          >
            {getIconForSuggestion(suggestion)}
            <span className="max-w-[200px] truncate">{suggestion.text}</span>
            {getPhaseBadge(suggestion)}
          </motion.button>
        ))}
      </div>
    </motion.div>
  );
}

export function CopilotChat() {
  // Use canonical document for persistent, pre-analyzed document context
  const [canonicalDocument, setCanonicalDocument] = useAtom(canonicalDocumentAtom);
  // Keep legacy atom for backward compatibility with other components
  const [uploadedDocument, setUploadedDocument] = useAtom(uploadedDocumentAtom);
  
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content: "Hi! 👋 I'm your Knowledge Hub assistant. I can help you find resources, templates, and answer questions while you complete your submission.\n\n📎 **Tip:** Upload a document and I can answer unlimited questions about its content - no need to re-upload!",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [showDocumentPreview, setShowDocumentPreview] = useState(false);
  const [selectedCitation, setSelectedCitation] = useState<Citation | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previousDocRef = useRef<string | null>(null);
  
  // Use pre-computed analysis from canonical document (no reprocessing per question)
  // Falls back to computing from uploadedDocument for backward compatibility
  const documentAnalysis = useMemo(() => {
    // Prefer canonical document (already analyzed)
    if (canonicalDocument?.analysis) {
      return canonicalDocument.analysis;
    }
    // Fallback: analyze uploadedDocument if no canonical version exists
    if (uploadedDocument?.content) {
      return analyzeDocument(uploadedDocument.content);
    }
    return null;
  }, [canonicalDocument?.analysis, uploadedDocument?.content]);
  
  // Get the raw document text for Q&A (from canonical or uploaded)
  const documentText = canonicalDocument?.rawContent || uploadedDocument?.content || null;
  const documentFileName = canonicalDocument?.fileName || uploadedDocument?.fileName || null;

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Add message when document is uploaded with analysis (canonical or legacy)
  // Track by fileName to avoid duplicate messages
  useEffect(() => {
    const currentFileName = documentFileName;
    if (currentFileName && currentFileName !== previousDocRef.current && documentAnalysis) {
      previousDocRef.current = currentFileName;
      
      // Build a rich welcome message with document analysis
      const sectionList = documentAnalysis.sections
        .slice(0, 4)
        .map(s => `• ${s.title}`)
        .join('\n');
      
      let content = `📄 **Document Loaded: ${currentFileName}**\n\n`;
      content += `✅ Document canonicalized and ready for multi-turn Q&A!\n\n`;
      content += `**Document Stats:**\n`;
      content += `• ${documentAnalysis.wordCount.toLocaleString()} words\n`;
      content += `• ${documentAnalysis.sections.length} sections identified\n`;
      
      if (documentAnalysis.keyTopics.length > 0) {
        content += `\n**Key Topics:** ${documentAnalysis.keyTopics.slice(0, 5).join(', ')}\n`;
      }
      
      if (documentAnalysis.sections.length > 1) {
        content += `\n**Sections Found:**\n${sectionList}\n`;
      }
      
      content += `\n💬 Ask unlimited questions about this document! For example:\n`;
      content += `• "Summarize this document"\n`;
      content += `• "What problems are described?"\n`;
      content += `• "What budget or costs are mentioned?"\n`;
      content += `\n*Document is stored in session - no reprocessing needed.*`;
      
      const docMessage: Message = {
        id: `doc-${Date.now()}`,
        role: 'assistant',
        content,
        timestamp: new Date(),
        isDocumentAnswer: true,
      };
      setMessages((prev) => [...prev, docMessage]);
    }
  }, [documentFileName, documentAnalysis]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim(),
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 600 + Math.random() * 500));

    let responseContent: string;
    let isDocumentAnswer = false;
    let responseCitations: Citation[] = [];

    // Check if we should answer from the document
    // Uses canonicalized document stored in session memory - NO reprocessing
    if (documentText && documentAnalysis) {
      // Keywords that indicate the user wants knowledge hub help, not document Q&A
      const knowledgeHubKeywords = ['template', 'contact', 'who can help', 'who should', 'where can i find', 'form help'];
      const lowerInput = input.toLowerCase();
      const isKnowledgeHubQuery = knowledgeHubKeywords.some(kw => lowerInput.includes(kw));
      
      if (!isKnowledgeHubQuery) {
        // Answer from the stored document - uses pre-computed analysis (no reprocessing)
        const docAnswer = generateDocumentAnswer(
          input, 
          documentText, 
          documentFileName || 'document', 
          documentAnalysis
        );
        responseContent = docAnswer.content;
        responseCitations = docAnswer.citations;
        isDocumentAnswer = true;
      } else {
        // Use knowledge hub responses for template/contact questions
        responseContent = getSimulatedResponse(input);
      }
    } else {
      responseContent = getSimulatedResponse(input);
    }

    // Generate context-aware follow-up suggestions
    // This uses pre-computed document analysis - NO reprocessing needed
    const currentMessages = [...messages, userMessage];
    const suggestedFollowUps = generateFollowUpSuggestions(
      input,
      responseContent,
      documentAnalysis,
      currentMessages,
      hasDocument
    );

    const assistantMessage: Message = {
      id: (Date.now() + 1).toString(),
      role: 'assistant',
      content: responseContent,
      timestamp: new Date(),
      isDocumentAnswer,
      citations: responseCitations,
      suggestedFollowUps,
    };

    setMessages((prev) => [...prev, assistantMessage]);
    setIsLoading(false);
  };

  const handleSuggestedQuestion = (question: string) => {
    setInput(question);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // File upload handling
  const validateFile = (file: File): boolean => {
    const extension = '.' + file.name.split('.').pop()?.toLowerCase();
    
    if (!ACCEPTED_EXTENSIONS.includes(extension)) {
      setUploadError(`Unsupported file type. Please upload ${ACCEPTED_EXTENSIONS.join(', ')} files.`);
      return false;
    }
    if (file.size > 10 * 1024 * 1024) {
      setUploadError('File size exceeds 10MB limit.');
      return false;
    }
    return true;
  };

  const processFile = async (file: File) => {
    setIsUploading(true);
    setUploadError(null);
    
    try {
      const result = await parseDocument(file);
      
      if (!result.success) {
        throw new Error(result.error || 'Failed to parse document');
      }
      
      const cleanedText = cleanExtractedText(result.text);
      
      if (!cleanedText || cleanedText.length < 50) {
        throw new Error('Could not extract meaningful text from the document.');
      }
      
      // Canonicalize the document - stored once, reused for all Q&A
      // This ensures NO reprocessing happens for subsequent questions
      setCanonicalDocument({
        fileName: file.name,
        rawContent: cleanedText,
        processedAt: new Date(),
        metadata: {
          originalSize: file.size,
          textLength: cleanedText.length,
        },
      });
      
      // Also update legacy atom for backward compatibility
      setUploadedDocument({
        fileName: file.name,
        content: cleanedText,
        uploadedAt: new Date(),
      });
      
    } catch (error) {
      console.error('Document processing error:', error);
      setUploadError(
        error instanceof Error 
          ? error.message 
          : 'Failed to process the document.'
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && validateFile(file)) {
      processFile(file);
    }
    // Reset input so same file can be selected again
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    
    const file = e.dataTransfer.files[0];
    if (file && validateFile(file)) {
      processFile(file);
    }
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const removeDocument = () => {
    // Clear both canonical and legacy document atoms
    setCanonicalDocument(null);
    setUploadedDocument(null);
    previousDocRef.current = null;
  };

  // Show document-specific suggestions if document is loaded (check canonical first)
  const hasDocument = Boolean(canonicalDocument || uploadedDocument);
  const currentSuggestions = hasDocument ? documentSuggestedQuestions : suggestedQuestions;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-3 border-b bg-gradient-to-r from-primary/10 to-chart-2/10">
        <div className="flex items-center gap-2">
          <div className="size-8 rounded-lg bg-primary/20 flex items-center justify-center">
            <Sparkles className="size-4 text-primary" />
          </div>
          <div className="flex-1">
            <p className="font-medium text-sm">Copilot Assistant</p>
            <p className="text-xs text-muted-foreground">Ask anything about your submission</p>
          </div>
        </div>
        
        {/* Document indicator with preview toggle - shows canonical document status */}
        {hasDocument && documentAnalysis && (
          <div className="mt-2 space-y-2">
            <div 
              className="flex items-center gap-2 p-2 bg-chart-3/10 border border-chart-3/20 rounded-lg cursor-pointer hover:bg-chart-3/15 transition-colors"
              onClick={() => setShowDocumentPreview(!showDocumentPreview)}
            >
              <CheckCircle2 className="size-4 text-chart-3" />
              <span className="text-xs text-chart-3 font-medium truncate flex-1">
                {documentFileName}
              </span>
              <Badge variant="outline" className="text-xs bg-chart-3/10 text-chart-3 border-chart-3/30">
                {documentAnalysis.wordCount.toLocaleString()} words
              </Badge>
              {canonicalDocument && (
                <Badge variant="outline" className="text-xs bg-primary/10 text-primary border-primary/30">
                  Multi-turn Q&A
                </Badge>
              )}
              <button
                onClick={(e) => { e.stopPropagation(); setShowDocumentPreview(!showDocumentPreview); }}
                className="p-0.5 hover:bg-chart-3/20 rounded transition-colors"
                title={showDocumentPreview ? 'Hide preview' : 'Show preview'}
              >
                {showDocumentPreview ? <ChevronUp className="size-3.5 text-chart-3" /> : <ChevronDown className="size-3.5 text-chart-3" />}
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); removeDocument(); }}
                className="p-0.5 hover:bg-destructive/20 rounded transition-colors"
                title="Remove document"
              >
                <X className="size-3.5 text-chart-3 hover:text-destructive" />
              </button>
            </div>
            
            {/* Expandable document preview */}
            <AnimatePresence>
              {showDocumentPreview && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="p-3 bg-muted/50 rounded-lg border border-muted-foreground/10 text-xs space-y-2">
                    {/* Document sections */}
                    {documentAnalysis.sections.length > 0 && (
                      <div>
                        <p className="font-semibold text-muted-foreground mb-1">Sections ({documentAnalysis.sections.length}):</p>
                        <div className="flex flex-wrap gap-1">
                          {documentAnalysis.sections.slice(0, 6).map((section, i) => (
                            <Badge key={i} variant="outline" className="text-xs py-0">
                              {section.title.slice(0, 25)}{section.title.length > 25 ? '...' : ''}
                            </Badge>
                          ))}
                          {documentAnalysis.sections.length > 6 && (
                            <Badge variant="outline" className="text-xs py-0 text-muted-foreground">
                              +{documentAnalysis.sections.length - 6} more
                            </Badge>
                          )}
                        </div>
                      </div>
                    )}
                    
                    {/* Key topics */}
                    {documentAnalysis.keyTopics.length > 0 && (
                      <div>
                        <p className="font-semibold text-muted-foreground mb-1">Key Topics:</p>
                        <p className="text-muted-foreground">{documentAnalysis.keyTopics.slice(0, 8).join(', ')}</p>
                      </div>
                    )}
                    
                    {/* Document features */}
                    <div className="flex gap-2 pt-1">
                      {documentAnalysis.hasNumbers && (
                        <Badge variant="secondary" className="text-xs py-0">
                          📊 Contains numbers
                        </Badge>
                      )}
                      {documentAnalysis.hasDates && (
                        <Badge variant="secondary" className="text-xs py-0">
                          📅 Contains dates
                        </Badge>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1" ref={scrollRef}>
        <div className="p-3 space-y-4">
          <AnimatePresence initial={false}>
            {messages.map((message) => (
              <motion.div
                key={message.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className={cn(
                  'flex gap-2',
                  message.role === 'user' ? 'justify-end' : 'justify-start'
                )}
              >
                {message.role === 'assistant' && (
                  <div className={cn(
                    'size-6 rounded-full flex items-center justify-center shrink-0 mt-0.5',
                    message.isDocumentAnswer ? 'bg-chart-3/10' : 'bg-primary/10'
                  )}>
                    {message.isDocumentAnswer ? (
                      <FileSearch className="size-3.5 text-chart-3" />
                    ) : (
                      <Bot className="size-3.5 text-primary" />
                    )}
                  </div>
                )}
                <div
                  className={cn(
                    'max-w-[85%] rounded-2xl px-3 py-2 text-sm',
                    message.role === 'user'
                      ? 'bg-primary text-primary-foreground rounded-br-md'
                      : message.isDocumentAnswer
                        ? 'bg-chart-3/10 border border-chart-3/20 rounded-bl-md'
                        : 'bg-muted rounded-bl-md'
                  )}
                >
                  <MessageContent 
                    content={message.content} 
                    citations={message.citations}
                    onCitationClick={setSelectedCitation}
                  />
                  {/* Citations footer */}
                  {message.citations && message.citations.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-chart-2/10 flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs text-muted-foreground">Sources:</span>
                      {message.citations.map((citation, idx) => (
                        <button
                          key={citation.id}
                          onClick={() => setSelectedCitation(citation)}
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 text-xs bg-chart-2/10 text-chart-2 rounded-md hover:bg-chart-2/20 transition-colors"
                          title={`View: ${citation.sectionTitle}`}
                        >
                          <FileText className="size-2.5" />
                          [{idx + 1}]
                        </button>
                      ))}
                    </div>
                  )}
                  {/* Context-aware follow-up suggestions (only on last assistant message) */}
                  {message.role === 'assistant' && message.suggestedFollowUps && (
                    <FollowUpSuggestions
                      suggestions={message.suggestedFollowUps}
                      onSelectSuggestion={handleSuggestedQuestion}
                      isLastMessage={message.id === messages[messages.length - 1]?.id}
                    />
                  )}
                </div>
                {message.role === 'user' && (
                  <div className="size-6 rounded-full bg-chart-2/10 flex items-center justify-center shrink-0 mt-0.5">
                    <User className="size-3.5 text-chart-2" />
                  </div>
                )}
              </motion.div>
            ))}
          </AnimatePresence>

          {/* Loading indicator */}
          {isLoading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex gap-2"
            >
              <div className={cn(
                'size-6 rounded-full flex items-center justify-center shrink-0',
                uploadedDocument ? 'bg-chart-3/10' : 'bg-primary/10'
              )}>
                {uploadedDocument ? (
                  <FileSearch className="size-3.5 text-chart-3" />
                ) : (
                  <Bot className="size-3.5 text-primary" />
                )}
              </div>
              <div className="bg-muted rounded-2xl rounded-bl-md px-4 py-2">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="size-3.5 animate-spin" />
                  {uploadedDocument ? 'Searching document...' : 'Thinking...'}
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </ScrollArea>

      {/* Suggested Questions (show only if few messages) */}
      {messages.length <= 4 && !isLoading && (
        <div className="px-3 pb-2">
          <p className="text-xs text-muted-foreground mb-2">
            {uploadedDocument ? '💬 Ask about your document:' : '✨ Suggested questions:'}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {currentSuggestions.slice(0, 4).map((q) => (
              <button
                key={q.text}
                onClick={() => handleSuggestedQuestion(q.text)}
                className={cn(
                  'flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-full transition-colors',
                  uploadedDocument
                    ? 'bg-chart-3/10 hover:bg-chart-3/20 text-chart-3 border border-chart-3/20'
                    : 'bg-muted hover:bg-muted/80'
                )}
              >
                <q.icon className="size-3" />
                {q.text}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* No document notice */}
      {!uploadedDocument && messages.length <= 2 && (
        <div className="px-3 pb-2">
          <div className="p-2 bg-chart-2/10 border border-chart-2/20 rounded-lg flex items-start gap-2">
            <AlertCircle className="size-4 text-chart-2 shrink-0 mt-0.5" />
            <p className="text-xs text-chart-2">
              <strong>Tip:</strong> Upload a document using the "Import Doc" button to enable document Q&A!
            </p>
          </div>
        </div>
      )}

      {/* Input */}
      <div 
        className={cn(
          "p-3 border-t bg-card transition-colors relative",
          isDragging && "bg-primary/5 border-primary"
        )}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
      >
        {/* Citation Preview */}
        <AnimatePresence>
          {selectedCitation && uploadedDocument && (
            <CitationPreview
              citation={selectedCitation}
              onClose={() => setSelectedCitation(null)}
              fileName={uploadedDocument.fileName}
            />
          )}
        </AnimatePresence>
        {/* Upload error */}
        {uploadError && (
          <div className="mb-2 p-2 bg-destructive/10 border border-destructive/20 rounded-lg flex items-center gap-2 text-xs text-destructive">
            <AlertCircle className="size-3.5 shrink-0" />
            <span className="flex-1">{uploadError}</span>
            <button onClick={() => setUploadError(null)} className="hover:bg-destructive/10 rounded p-0.5">
              <X className="size-3" />
            </button>
          </div>
        )}
        
        {/* Uploading indicator */}
        {isUploading && (
          <div className="mb-2 p-2 bg-primary/10 border border-primary/20 rounded-lg flex items-center gap-2 text-xs text-primary">
            <Loader2 className="size-3.5 animate-spin" />
            <span>Processing document...</span>
          </div>
        )}
        
        {/* Drag overlay hint */}
        {isDragging && (
          <div className="mb-2 p-3 bg-primary/10 border-2 border-dashed border-primary rounded-lg flex items-center justify-center gap-2 text-sm text-primary">
            <Upload className="size-4" />
            <span>Drop file to upload</span>
          </div>
        )}
        
        <div className="flex gap-2">
          {/* File upload button */}
          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPTED_EXTENSIONS.join(',')}
            onChange={handleFileSelect}
            className="hidden"
          />
          <Button
            size="icon"
            variant="outline"
            onClick={() => fileInputRef.current?.click()}
            disabled={isLoading || isUploading}
            className={cn(
              "shrink-0 transition-colors",
              uploadedDocument && "text-chart-3 border-chart-3/30 hover:bg-chart-3/10"
            )}
            title={uploadedDocument ? `Document loaded: ${uploadedDocument.fileName}` : "Upload a document"}
          >
            {isUploading ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Paperclip className="size-4" />
            )}
          </Button>
          
          <Input
            ref={inputRef}
            placeholder={uploadedDocument ? 'Ask about the document...' : 'Ask a question...'}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isLoading || isUploading}
            className="text-sm"
          />
          <Button
            size="icon"
            onClick={handleSend}
            disabled={!input.trim() || isLoading || isUploading}
            className={uploadedDocument ? 'bg-chart-3 hover:bg-chart-3/90' : ''}
          >
            <Send className="size-4" />
          </Button>
        </div>
        
        {/* File type hint when no document */}
        {!uploadedDocument && !isUploading && !isDragging && (
          <p className="text-xs text-muted-foreground mt-2 text-center">
            <Paperclip className="size-3 inline mr-1" />
            Drag & drop or click <span className="text-primary cursor-pointer hover:underline" onClick={() => fileInputRef.current?.click()}>attach</span> to upload a document
          </p>
        )}
      </div>
    </div>
  );
}
