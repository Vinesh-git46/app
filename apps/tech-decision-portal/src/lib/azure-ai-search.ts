/**
 * Azure AI Search Service for Document Extraction
 * 
 * This service provides intelligent document extraction using Azure AI Search
 * to semantically match form questions with document content.
 * 
 * Key improvements:
 * - Parses entire document structure first
 * - Identifies sections and their content boundaries
 * - Uses multi-pass extraction with fallbacks
 * - Better pattern matching for numbers and text
 * - Post-processing to clean extracted text and remove boilerplate
 */

import { FORM_FIELD_QUESTIONS, type FormFieldKey } from './form-field-questions';

// Azure AI Search configuration
interface AzureAISearchConfig {
  endpoint: string;
  apiKey: string;
  indexName: string;
}

// Response types for Azure AI Search
interface SearchResult {
  '@search.score': number;
  content: string;
  metadata?: Record<string, unknown>;
}

interface SearchResponse {
  value: SearchResult[];
}

// Extraction result with confidence
export interface ExtractionResult {
  field: FormFieldKey;
  value: string | number | undefined;
  confidence: number; // 0-1 scale
  sourceSnippet?: string;
}

export interface DocumentExtractionResult {
  success: boolean;
  extractions: ExtractionResult[];
  documentText: string;
  processingTime: number;
  error?: string;
}

// Document section structure
interface DocumentSection {
  title: string;
  titleLower: string;
  content: string;
  startIndex: number;
  endIndex: number;
  level: number; // Heading level (1-6, or 0 for implied sections)
}

// Default configuration - should be set via environment variables in production
const DEFAULT_CONFIG: AzureAISearchConfig = {
  endpoint: import.meta.env.VITE_AZURE_SEARCH_ENDPOINT || '',
  apiKey: import.meta.env.VITE_AZURE_SEARCH_API_KEY || '',
  indexName: import.meta.env.VITE_AZURE_SEARCH_INDEX || 'documents',
};

/**
 * Azure AI Search Service class for document extraction
 */
export class AzureAISearchService {
  private config: AzureAISearchConfig;
  private isConfigured: boolean;

  constructor(config?: Partial<AzureAISearchConfig>) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.isConfigured = !!(this.config.endpoint && this.config.apiKey);
  }

  /**
   * Check if Azure AI Search is properly configured
   */
  isAvailable(): boolean {
    return this.isConfigured;
  }

  /**
   * Index a document for searching
   */
  async indexDocument(documentId: string, content: string, metadata?: Record<string, unknown>): Promise<boolean> {
    if (!this.isConfigured) {
      console.warn('Azure AI Search not configured, using fallback extraction');
      return false;
    }

    try {
      const response = await fetch(
        `${this.config.endpoint}/indexes/${this.config.indexName}/docs/index?api-version=2024-07-01`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'api-key': this.config.apiKey,
          },
          body: JSON.stringify({
            value: [
              {
                '@search.action': 'mergeOrUpload',
                id: documentId,
                content,
                ...metadata,
              },
            ],
          }),
        }
      );

      return response.ok;
    } catch (error) {
      console.error('Failed to index document:', error);
      return false;
    }
  }

  /**
   * Search the indexed document with a semantic query
   */
  async semanticSearch(query: string, documentId?: string): Promise<SearchResult[]> {
    if (!this.isConfigured) {
      return [];
    }

    try {
      const filter = documentId ? `id eq '${documentId}'` : undefined;
      
      const response = await fetch(
        `${this.config.endpoint}/indexes/${this.config.indexName}/docs/search?api-version=2024-07-01`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'api-key': this.config.apiKey,
          },
          body: JSON.stringify({
            search: query,
            searchMode: 'all',
            queryType: 'semantic',
            semanticConfiguration: 'default',
            filter,
            top: 5,
            select: 'content',
          }),
        }
      );

      if (!response.ok) {
        throw new Error(`Search failed: ${response.statusText}`);
      }

      const data: SearchResponse = await response.json();
      return data.value || [];
    } catch (error) {
      console.error('Semantic search failed:', error);
      return [];
    }
  }

  /**
   * Extract answers for all form fields from document text
   */
  async extractFormAnswers(documentText: string): Promise<DocumentExtractionResult> {
    const startTime = performance.now();

    // If Azure AI Search is not configured, use local extraction
    if (!this.isConfigured) {
      return this.localExtraction(documentText, startTime);
    }

    try {
      // Index the document temporarily
      const tempDocId = `temp-${Date.now()}`;
      await this.indexDocument(tempDocId, documentText);

      // Wait a moment for indexing to complete
      await new Promise(resolve => setTimeout(resolve, 500));

      const extractions: ExtractionResult[] = [];

      // Extract each field using semantic search
      for (const [fieldKey, question] of Object.entries(FORM_FIELD_QUESTIONS)) {
        const result = await this.extractFieldValue(
          fieldKey as FormFieldKey,
          question,
          documentText,
          tempDocId
        );
        if (result) {
          extractions.push(result);
        }
      }

      // Clean up temporary document
      await this.deleteDocument(tempDocId);

      return {
        success: true,
        extractions,
        documentText,
        processingTime: performance.now() - startTime,
      };
    } catch (error) {
      console.error('Azure AI extraction failed, falling back to local:', error);
      return this.localExtraction(documentText, startTime);
    }
  }

  /**
   * Extract a single field value using semantic search
   */
  private async extractFieldValue(
    fieldKey: FormFieldKey,
    question: { question: string; hints: string[]; type: string },
    documentText: string,
    documentId: string
  ): Promise<ExtractionResult | null> {
    // Build a comprehensive search query from the question and hints
    const searchQuery = `${question.question} ${question.hints.join(' ')}`;
    
    const results = await this.semanticSearch(searchQuery, documentId);

    if (results.length === 0) {
      // Fall back to local extraction for this field
      return this.localExtractField(fieldKey, question, documentText, [], new Map());
    }

    const topResult = results[0];
    const confidence = Math.min(topResult['@search.score'] / 10, 1); // Normalize score to 0-1

    // Extract the actual value from the result
    const value = this.parseFieldValue(fieldKey, topResult.content, question.type);

    if (value === undefined) {
      return null;
    }

    return {
      field: fieldKey,
      value,
      confidence,
      sourceSnippet: topResult.content.slice(0, 200),
    };
  }

  /**
   * Delete a document from the index
   */
  private async deleteDocument(documentId: string): Promise<void> {
    if (!this.isConfigured) return;

    try {
      await fetch(
        `${this.config.endpoint}/indexes/${this.config.indexName}/docs/index?api-version=2024-07-01`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'api-key': this.config.apiKey,
          },
          body: JSON.stringify({
            value: [
              {
                '@search.action': 'delete',
                id: documentId,
              },
            ],
          }),
        }
      );
    } catch (error) {
      console.error('Failed to delete document:', error);
    }
  }

  /**
   * Parse document into structured sections
   */
  private parseDocumentSections(documentText: string): DocumentSection[] {
    const sections: DocumentSection[] = [];
    const lines = documentText.split('\n');
    
    // Known section keywords that should always be recognized as headers
    const knownSectionKeywords = [
      'initiative title', 'project title', 'project name', 'title',
      'description', 'overview', 'executive summary', 'introduction', 'background',
      'problem statement', 'problem', 'challenge', 'issue',
      'solution', 'solution options', 'proposed solution', 'alternatives',
      'budget', 'cost', 'funding', 'investment', 'financial',
      'benefits', 'savings', 'roi', 'return on investment', 'value',
      'pilot', 'pilot duration', 'pilot project', 'timeline', 'duration',
      'stakeholders', 'stakeholder', 'communication', 'engagement',
      'training', 'training needs', 'education', 'learning',
      'deployment', 'implementation', 'rollout', 'go-live',
      'governance', 'governance structure', 'oversight',
      'change management', 'adoption', 'transition',
      'commercial model', 'business model', 'revenue',
      'iteration', 'iteration plan', 'continuous improvement',
      'risks', 'risk assessment', 'risk analysis',
    ];
    
    let currentSection: DocumentSection | null = null;
    let currentContent: string[] = [];
    let lineIndex = 0;
    
    for (const line of lines) {
      const trimmedLine = line.trim();
      
      // Skip empty lines but don't end section
      if (!trimmedLine) {
        if (currentContent.length > 0) {
          currentContent.push('');
        }
        lineIndex++;
        continue;
      }
      
      // Check if this line is a header
      let isHeader = false;
      let headerTitle = '';
      let headerLevel = 1;
      
      // Check against known section keywords first
      const trimmedLower = trimmedLine.toLowerCase().replace(/[:\-–—]+$/, '').trim();
      if (knownSectionKeywords.includes(trimmedLower) && trimmedLine.length < 60) {
        isHeader = true;
        headerTitle = trimmedLine.replace(/[:\-–—]+$/, '').trim();
      }
      
      // Check for numbered sections: "1. Title", "1.1 Title"
      if (!isHeader) {
        const numberedMatch = trimmedLine.match(/^(?:section\s+)?(\d+(?:\.\d+)*)\s*[:.)\-–]\s*(.+)/i);
        if (numberedMatch) {
          isHeader = true;
          headerTitle = numberedMatch[2].trim();
          headerLevel = numberedMatch[1].split('.').length;
        }
      }
      
      // Check for ALL CAPS headers
      if (!isHeader && /^[A-Z][A-Z\s]{2,}[A-Z]$/.test(trimmedLine) && trimmedLine.length < 60) {
        isHeader = true;
        headerTitle = trimmedLine;
      }
      
      // Check for "Label:" pattern at end of line indicating header
      if (!isHeader && /^[A-Za-z][A-Za-z\s]+:$/.test(trimmedLine) && trimmedLine.length < 50) {
        isHeader = true;
        headerTitle = trimmedLine.replace(/:$/, '').trim();
      }
      
      if (isHeader && headerTitle) {
        // Save previous section
        if (currentSection) {
          currentSection.content = currentContent.join('\n').trim();
          currentSection.endIndex = lineIndex - 1;
          if (currentSection.content) {
            sections.push(currentSection);
          }
        }
        
        // Start new section
        currentSection = {
          title: headerTitle,
          titleLower: headerTitle.toLowerCase(),
          content: '',
          startIndex: lineIndex,
          endIndex: lineIndex,
          level: headerLevel,
        };
        currentContent = [];
      } else {
        // Add to current content
        currentContent.push(trimmedLine);
      }
      
      lineIndex++;
    }
    
    // Don't forget the last section
    if (currentSection) {
      currentSection.content = currentContent.join('\n').trim();
      currentSection.endIndex = lineIndex;
      if (currentSection.content) {
        sections.push(currentSection);
      }
    }
    
    // If no sections found, treat entire document as one section
    if (sections.length === 0) {
      sections.push({
        title: 'Document',
        titleLower: 'document',
        content: documentText,
        startIndex: 0,
        endIndex: lineIndex,
        level: 0,
      });
    }
    
    return sections;
  }

  /**
   * Find content by looking for key-value patterns in the document
   * e.g., "Initiative Title: Smart Traffic System"
   */
  private extractKeyValuePairs(documentText: string): Map<string, string> {
    const pairs = new Map<string, string>();
    const lines = documentText.split('\n');
    
    // First pass: Look for "Key: Value" patterns on single lines
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      
      // Pattern: "Key: Value" or "Key - Value"
      const kvMatch = line.match(/^([A-Za-z][A-Za-z\s]{2,50}?)\s*[:\-–—]\s*(.+)$/);
      if (kvMatch) {
        const key = kvMatch[1].trim().toLowerCase();
        const value = kvMatch[2].trim();
        if (key && value && value.length > 2) {
          // Don't overwrite if we already have a longer value
          if (!pairs.has(key) || pairs.get(key)!.length < value.length) {
            pairs.set(key, value);
          }
        }
      }
    }
    
    // Second pass: Look for "Key:" followed by content on next lines
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      
      // Check if this line is just a label/key (ends with :)
      const labelMatch = line.match(/^([A-Za-z][A-Za-z\s]{2,50}?)\s*:?\s*$/);
      if (labelMatch && line.length < 60) {
        const key = labelMatch[1].trim().toLowerCase();
        
        // Collect content from following lines until we hit another label or empty line
        const contentLines: string[] = [];
        for (let j = i + 1; j < lines.length && j < i + 20; j++) {
          const nextLine = lines[j].trim();
          
          // Stop if we hit an empty line after collecting some content
          if (!nextLine && contentLines.length > 0) break;
          // Skip empty lines at the start
          if (!nextLine) continue;
          // Stop if we hit another label-like line
          if (nextLine.match(/^[A-Za-z][A-Za-z\s]{2,50}?\s*:?\s*$/) && nextLine.length < 60) break;
          // Stop if line looks like a new section
          if (nextLine.match(/^(\d+\.|[A-Z]{2,}:|[IVXLC]+\.)\s/)) break;
          
          contentLines.push(nextLine);
        }
        
        if (contentLines.length > 0) {
          const value = contentLines.join(' ').trim();
          if (value.length > 5 && (!pairs.has(key) || pairs.get(key)!.length < value.length)) {
            pairs.set(key, value);
          }
        }
      }
    }
    
    return pairs;
  }

  /**
   * Local extraction fallback when Azure AI Search is not available
   */
  private localExtraction(documentText: string, startTime: number): DocumentExtractionResult {
    const extractions: ExtractionResult[] = [];
    
    // Parse document structure first
    const sections = this.parseDocumentSections(documentText);
    const keyValuePairs = this.extractKeyValuePairs(documentText);
    
    // Extraction debugging (enable for troubleshooting)
    const DEBUG = false;
    if (DEBUG) {
      console.log('Document length:', documentText.length, 'Sections:', sections.length, 'KV pairs:', keyValuePairs.size);
    }

    for (const [fieldKey, question] of Object.entries(FORM_FIELD_QUESTIONS)) {
      const result = this.localExtractField(
        fieldKey as FormFieldKey,
        question,
        documentText,
        sections,
        keyValuePairs
      );
      
      if (result) {
        extractions.push(result);
      }
    }

    return {
      success: true,
      extractions,
      documentText,
      processingTime: performance.now() - startTime,
    };
  }

  /**
   * Extract a field value using improved local extraction
   */
  private localExtractField(
    fieldKey: FormFieldKey,
    question: { question: string; hints: string[]; type: string },
    documentText: string,
    sections: DocumentSection[] = [],
    keyValuePairs: Map<string, string> = new Map()
  ): ExtractionResult | null {
    const lowerText = documentText.toLowerCase();
    
    // Strategy 1: Check key-value pairs first (highest confidence)
    for (const hint of question.hints) {
      const hintLower = hint.toLowerCase();
      const kvValue = keyValuePairs.get(hintLower);
      if (kvValue) {
        const value = this.parseFieldValue(fieldKey, kvValue, question.type);
        if (value !== undefined) {
          return {
            field: fieldKey,
            value,
            confidence: 0.9, // High confidence for exact key-value match
            sourceSnippet: `${hint}: ${String(kvValue).slice(0, 200)}`,
          };
        }
      }
    }
    
    // Strategy 2: Find matching section by title
    for (const section of sections) {
      for (const hint of question.hints) {
        const hintLower = hint.toLowerCase();
        if (section.titleLower.includes(hintLower) || 
            hintLower.includes(section.titleLower)) {
          if (section.content && section.content.length > 5) {
            const value = this.parseFieldValue(fieldKey, section.content, question.type);
            if (value !== undefined) {
              return {
                field: fieldKey,
                value,
                confidence: 0.85, // High confidence for section title match
                sourceSnippet: section.content.slice(0, 200),
              };
            }
          }
        }
      }
    }
    
    // Strategy 3: Look for inline patterns "Hint: content" or "Hint - content"
    for (const hint of question.hints) {
      // Pattern: Look for "hint: " or "hint - " followed by content
      const pattern = new RegExp(
        `${this.escapeRegex(hint)}\\s*[:\\-–—]\\s*([^\\n]+(?:\\n(?![A-Z][a-z]+:|\\d+\\.|[A-Z]{2,}:)[^\\n]+)*)`,
        'i'
      );
      
      const match = documentText.match(pattern);
      if (match && match[1]) {
        const content = match[1].trim();
        if (content.length > 5 && content.length < 3000) {
          const value = this.parseFieldValue(fieldKey, content, question.type);
          if (value !== undefined) {
            return {
              field: fieldKey,
              value,
              confidence: 0.75,
              sourceSnippet: content.slice(0, 200),
            };
          }
        }
      }
    }
    
    // Strategy 4: Contextual search - find hint keyword and extract following content
    let bestMatch: { content: string; score: number; snippet: string } | null = null;
    
    for (const hint of question.hints) {
      const hintLower = hint.toLowerCase();
      let searchIndex = 0;
      
      while (true) {
        const keywordIndex = lowerText.indexOf(hintLower, searchIndex);
        if (keywordIndex === -1) break;
        
        searchIndex = keywordIndex + 1;
        
        // Extract content after the keyword
        const afterKeyword = documentText.slice(keywordIndex + hint.length);
        
        // Look for content following the keyword, stopping at next section or double newline
        const contentMatch = afterKeyword.match(/^[:\s\-–—]*([^]*?)(?=\n\n|\n[A-Z][a-z]+[:\s]|\n\d+\.|\n[A-Z]{3,}[:\s]|$)/);
        
        if (contentMatch && contentMatch[1]) {
          let content = contentMatch[1].trim();
          
          // Clean up the content
          content = content.replace(/^[:\-–—\s]+/, '').trim();
          
          // Skip if too short or too long
          if (content.length < 5 || content.length > 3000) continue;
          
          // Calculate match score
          const score = this.calculateMatchScore(hintLower, content, question.hints);
          
          if (!bestMatch || score > bestMatch.score) {
            bestMatch = {
              content,
              score,
              snippet: content.slice(0, 200),
            };
          }
        }
      }
    }
    
    if (bestMatch && bestMatch.score >= 0.4) {
      const value = this.parseFieldValue(fieldKey, bestMatch.content, question.type);
      if (value !== undefined) {
        return {
          field: fieldKey,
          value,
          confidence: bestMatch.score,
          sourceSnippet: bestMatch.snippet,
        };
      }
    }
    
    // Strategy 5: For specific fields, try pattern-based extraction
    const patternResult = this.extractByPattern(fieldKey, documentText);
    if (patternResult) {
      return patternResult;
    }

    return null;
  }

  /**
   * Escape special regex characters
   */
  private escapeRegex(str: string): string {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  /**
   * Extract specific fields using pattern matching
   */
  private extractByPattern(fieldKey: FormFieldKey, documentText: string): ExtractionResult | null {
    switch (fieldKey) {
      case 'budgetNeeded':
      case 'totalBenefits': {
        // Look for currency values with context
        const contextKeywords = fieldKey === 'budgetNeeded' 
          ? ['budget', 'cost', 'investment', 'funding', 'capital', 'estimate']
          : ['benefit', 'saving', 'roi', 'return', 'value', 'revenue'];
        
        for (const keyword of contextKeywords) {
          // Look for the keyword and nearby currency values
          const contextPattern = new RegExp(
            `${keyword}[^$\\d]*?(\\$\\s*[\\d,]+(?:\\.\\d+)?\\s*(?:million|m|billion|b)?|[\\d,]+(?:\\.\\d+)?\\s*(?:million|billion)?\\s*(?:dollars?|usd))`,
            'gi'
          );
          
          const match = documentText.match(contextPattern);
          if (match) {
            const numStr = match[0].replace(/[^\d.]/g, '');
            let num = parseFloat(numStr);
            
            // Handle multipliers
            if (/million|m\b/i.test(match[0])) num *= 1000000;
            if (/billion|b\b/i.test(match[0])) num *= 1000000000;
            if (/thousand|k\b/i.test(match[0])) num *= 1000;
            
            if (!isNaN(num) && num > 0) {
              return {
                field: fieldKey,
                value: num,
                confidence: 0.7,
                sourceSnippet: match[0].slice(0, 100),
              };
            }
          }
        }
        break;
      }
      
      case 'pilotDuration': {
        // Look for duration patterns
        const durationPatterns = [
          /(\d+)\s*(?:month|months)/i,
          /(\d+)\s*(?:week|weeks)/i,
          /(\d+)\s*(?:year|years)/i,
          /pilot\s*(?:duration|period|timeline)[:\s]*(\d+)\s*(?:month|week|year)?/i,
          /duration[:\s]*(\d+)\s*(?:month|week|year)?/i,
        ];
        
        for (const pattern of durationPatterns) {
          const match = documentText.match(pattern);
          if (match) {
            let duration = parseInt(match[1], 10);
            
            // Convert to months
            if (/week/i.test(match[0])) duration = Math.ceil(duration / 4);
            if (/year/i.test(match[0])) duration *= 12;
            
            if (duration > 0 && duration <= 60) { // Reasonable duration
              return {
                field: fieldKey,
                value: duration,
                confidence: 0.7,
                sourceSnippet: match[0],
              };
            }
          }
        }
        break;
      }
      
      case 'title': {
        // Try to find title at the very beginning of the document
        const firstLines = documentText.split('\n').slice(0, 5);
        for (const line of firstLines) {
          const trimmed = line.trim();
          // Title is likely a short line at the start, possibly in title case
          if (trimmed.length >= 5 && trimmed.length <= 100 && 
              !trimmed.includes(':') && /^[A-Z]/.test(trimmed)) {
            return {
              field: fieldKey,
              value: trimmed,
              confidence: 0.5,
              sourceSnippet: trimmed,
            };
          }
        }
        break;
      }
    }
    
    return null;
  }

  /**
   * Calculate match score for local extraction
   */
  private calculateMatchScore(primaryKeyword: string, content: string, allKeywords: string[]): number {
    const lowerContent = content.toLowerCase();
    let score = 0.35; // Base score for finding the primary keyword

    // Bonus for additional keywords found
    let keywordMatches = 0;
    for (const kw of allKeywords) {
      if (lowerContent.includes(kw.toLowerCase())) {
        keywordMatches++;
      }
    }
    score += Math.min(keywordMatches * 0.1, 0.3);

    // Bonus for reasonable content length
    if (content.length >= 20 && content.length <= 1500) {
      score += 0.15;
    } else if (content.length >= 10 && content.length <= 2500) {
      score += 0.1;
    }

    // Bonus for well-structured content (has sentences)
    if (/[.!?]\s/.test(content)) {
      score += 0.1;
    }

    // Penalty for looking like a header or label only
    if (content.length < 30 && !content.includes(' ')) {
      score -= 0.2;
    }

    return Math.max(0.1, Math.min(score, 0.95));
  }

  /**
   * Clean extracted text by removing unnecessary boilerplate and artifacts
   */
  private cleanExtractedText(text: string): string {
    let cleaned = text;
    
    // Remove common boilerplate phrases
    const boilerplatePhrases = [
      /^(the |this |our |we will |we are |this is |here is |below is |following is |as follows:|please see |see below |note:|notes?:|important:|fyi:|disclaimer:)/i,
      /copyright.*/i,
      /all rights reserved.*/i,
      /\d{4}\s*[-–]\s*\d{4}/g, // Year ranges like 2020-2024
      /page \d+ of \d+/gi,
      /^\d+\.?\s+/, // Leading numbering
      /\[.*?\]/g, // Bracketed references like [1] or [see appendix]
      /https?:\/\/[^\s]+/g, // URLs
      /\bwww\.[^\s]+/g, // www URLs
      /confidential|proprietary|internal use only/gi,
      /draft|version \d+(\.\d+)?/gi,
      /^\s*(appendix|annex|attachment|exhibit)\s*[a-z]?\s*[:\-–]?\s*/i,
      /\(see (page|section|appendix|figure|table)\s*\d*\s*\)/gi,
      /^(introduction|background|overview)\s*[:\-–]?\s*/i,
    ];
    
    for (const pattern of boilerplatePhrases) {
      cleaned = cleaned.replace(pattern, '');
    }
    
    // Remove repeated whitespace and clean up
    cleaned = cleaned
      .replace(/\s{2,}/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    
    // Remove trailing incomplete sentences (ending with common incomplete patterns)
    cleaned = cleaned.replace(/\s+(and|or|the|a|an|in|on|at|to|for|with|by|as|is|are|was|were|will|shall|may|can|could|would|should|must|but|if|then|when|where|which|that|this|these|those)\s*\.?\s*$/i, '');
    
    return cleaned.trim();
  }

  /**
   * Parse and validate the extracted value based on field type
   */
  private parseFieldValue(
    fieldKey: FormFieldKey,
    rawContent: string,
    fieldType: string
  ): string | number | undefined {
    const content = rawContent.trim();

    if (fieldType === 'number') {
      // Extract number from content - improved patterns
      const patterns = [
        // Currency: $1,234,567 or $1.5M
        /[$]\s*([\d,]+(?:\.\d+)?)\s*(?:million|m|billion|b|thousand|k)?/i,
        // Plain number with optional multiplier: 1,234,567 or 1.5 million
        /([\d,]+(?:\.\d+)?)\s*(?:million|billion|thousand)?/i,
      ];
      
      for (const pattern of patterns) {
        const match = content.match(pattern);
        if (match) {
          const numStr = match[1].replace(/,/g, '');
          let num = parseFloat(numStr);
          
          // Handle multipliers
          const multiplierMatch = match[0].toLowerCase();
          if (/million|m\b/.test(multiplierMatch)) num *= 1000000;
          if (/billion|b\b/.test(multiplierMatch)) num *= 1000000000;
          if (/thousand|k\b/.test(multiplierMatch)) num *= 1000;
          
          if (!isNaN(num) && num > 0) {
            // Special handling for pilotDuration - ensure reasonable range
            if (fieldKey === 'pilotDuration') {
              if (num > 60) {
                // Probably days, convert to months
                return Math.round(num / 30);
              }
              return Math.round(num);
            }
            return num;
          }
        }
      }
      return undefined;
    }

    // For text fields, clean and validate
    if (content.length < 5) {
      return undefined;
    }

    // Clean up common artifacts
    let cleaned = content
      .replace(/^\s*[:\-–—]\s*/, '') // Remove leading punctuation
      .replace(/\s+/g, ' ') // Normalize whitespace
      .trim();
    
    // Apply text cleaning to remove boilerplate
    cleaned = this.cleanExtractedText(cleaned);
    
    // If after cleaning the text is too short, it wasn't meaningful
    if (cleaned.length < 10) {
      return undefined;
    }

    // Limit very long content and try to end at a sentence
    if (cleaned.length > 2000) {
      cleaned = cleaned.slice(0, 2000);
      // Try to end at a sentence boundary
      const lastSentence = cleaned.lastIndexOf('.');
      if (lastSentence > 1500) {
        cleaned = cleaned.slice(0, lastSentence + 1);
      }
    }

    return cleaned;
  }
}

// Singleton instance
let searchServiceInstance: AzureAISearchService | null = null;

/**
 * Get the Azure AI Search service instance
 */
export function getAzureAISearchService(): AzureAISearchService {
  if (!searchServiceInstance) {
    searchServiceInstance = new AzureAISearchService();
  }
  return searchServiceInstance;
}

/**
 * Extract form answers from document content
 * This is the main function to call from components
 */
export async function extractFormAnswersFromDocument(
  documentText: string
): Promise<DocumentExtractionResult> {
  const service = getAzureAISearchService();
  return service.extractFormAnswers(documentText);
}
