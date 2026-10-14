/**
 * Document Parser Utilities - Universal Document Converter
 * 
 * Converts ANY uploaded file to a structured text format (like Word):
 * - TXT: Direct text reading
 * - DOCX: XML extraction from ZIP archive (no external dependencies)
 * - DOC: Binary text extraction (best-effort)
 * - PDF: Text extraction using browser APIs
 * - RTF: Rich text format parsing
 * - CSV/TSV: Tabular data conversion
 * - JSON/XML: Structured data extraction
 * 
 * Key improvements:
 * - Better handling of document structure preservation
 * - Intelligent section detection and formatting
 * - Robust encoding handling
 * - Fallback strategies for corrupted files
 */

/**
 * Result of document parsing
 */
export interface ParseResult {
  success: boolean;
  text: string;
  format: string;
  sections?: DocumentSection[];
  metadata?: DocumentMetadata;
  error?: string;
}

/**
 * Structured document section for better extraction
 */
export interface DocumentSection {
  type: 'heading' | 'paragraph' | 'list' | 'table' | 'quote' | 'code';
  level?: number;
  content: string;
  children?: DocumentSection[];
}

/**
 * Document metadata when available
 */
export interface DocumentMetadata {
  title?: string;
  author?: string;
  subject?: string;
  keywords?: string[];
  createdDate?: string;
  modifiedDate?: string;
}

/**
 * Extract text content from a DOCX file
 * DOCX files are ZIP archives containing XML documents
 */
async function extractTextFromDocx(file: File): Promise<ParseResult> {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const blob = new Blob([arrayBuffer]);
    
    // Create a Response to use the built-in decompression
    // DOCX is a ZIP file, so we need to extract the XML content
    const zipBlob = await blob.arrayBuffer();
    
    // Find and parse the document.xml from the ZIP
    const uint8Array = new Uint8Array(zipBlob);
    
    // Try to extract document properties first
    const metadata = await extractDocxMetadata(uint8Array);
    const documentXml = await extractDocumentXmlFromZip(uint8Array);
    
    if (!documentXml) {
      // Try alternative extraction method
      const fallbackText = await extractTextFromDocxFallback(uint8Array);
      if (fallbackText && fallbackText.length > 10) {
        return {
          success: true,
          text: fallbackText,
          format: 'docx',
          metadata,
        };
      }
      
      return {
        success: false,
        text: '',
        format: 'docx',
        error: 'Could not find document content in the DOCX file. The file may be corrupted or use an unsupported format.',
      };
    }
    
    // Parse XML and extract text with structure
    const { text, sections } = extractTextFromWordXml(documentXml);
    
    if (!text || text.length < 10) {
      return {
        success: false,
        text: '',
        format: 'docx',
        error: 'The document appears to be empty or contains only images/formatting.',
      };
    }
    
    return {
      success: true,
      text,
      format: 'docx',
      sections,
      metadata,
    };
  } catch (error) {
    console.error('DOCX parsing error:', error);
    return {
      success: false,
      text: '',
      format: 'docx',
      error: 'Failed to parse DOCX file. Please try copying the text into a .txt file and uploading that instead.',
    };
  }
}

/**
 * Extract DOCX metadata from core.xml
 */
async function extractDocxMetadata(data: Uint8Array): Promise<DocumentMetadata | undefined> {
  try {
    const coreXml = await extractFileFromZip(data, 'docProps/core.xml');
    if (!coreXml) return undefined;
    
    const parser = new DOMParser();
    const doc = parser.parseFromString(coreXml, 'text/xml');
    
    const getValue = (tagName: string): string | undefined => {
      const elements = doc.getElementsByTagName(tagName);
      if (elements.length > 0) {
        return elements[0].textContent || undefined;
      }
      // Try with dc: prefix
      const dcElements = doc.getElementsByTagName(`dc:${tagName}`);
      if (dcElements.length > 0) {
        return dcElements[0].textContent || undefined;
      }
      // Try with cp: prefix
      const cpElements = doc.getElementsByTagName(`cp:${tagName}`);
      if (cpElements.length > 0) {
        return cpElements[0].textContent || undefined;
      }
      return undefined;
    };
    
    return {
      title: getValue('title'),
      author: getValue('creator') || getValue('lastModifiedBy'),
      subject: getValue('subject'),
      keywords: getValue('keywords')?.split(',').map(k => k.trim()),
      createdDate: getValue('created'),
      modifiedDate: getValue('modified'),
    };
  } catch {
    return undefined;
  }
}

/**
 * Fallback text extraction for DOCX files
 * Tries multiple approaches to extract any readable text
 */
async function extractTextFromDocxFallback(data: Uint8Array): Promise<string> {
  const textParts: string[] = [];
  
  // Try to find any XML files with text content
  const xmlFiles = ['word/document.xml', 'word/document2.xml', 'content.xml'];
  
  for (const xmlFile of xmlFiles) {
    const content = await extractFileFromZip(data, xmlFile);
    if (content) {
      // Strip XML tags and extract text
      const text = content
        .replace(/<[^>]+>/g, ' ')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&amp;/g, '&')
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'")
        .replace(/\s+/g, ' ')
        .trim();
      
      if (text.length > 10) {
        textParts.push(text);
      }
    }
  }
  
  return textParts.join('\n\n');
}

/**
 * Generic file extraction from ZIP
 */
async function extractFileFromZip(data: Uint8Array, targetFile: string): Promise<string | null> {
  try {
    const LOCAL_FILE_HEADER_SIG = 0x04034b50;
    let offset = 0;
    
    while (offset < data.length - 30) {
      const signature = data[offset] | (data[offset + 1] << 8) | (data[offset + 2] << 16) | (data[offset + 3] << 24);
      
      if (signature !== LOCAL_FILE_HEADER_SIG) {
        break;
      }
      
      const compressionMethod = data[offset + 8] | (data[offset + 9] << 8);
      const compressedSize = data[offset + 18] | (data[offset + 19] << 8) | (data[offset + 20] << 16) | (data[offset + 21] << 24);
      const fileNameLength = data[offset + 26] | (data[offset + 27] << 8);
      const extraFieldLength = data[offset + 28] | (data[offset + 29] << 8);
      
      const filenameBytes = data.slice(offset + 30, offset + 30 + fileNameLength);
      const filename = new TextDecoder().decode(filenameBytes);
      
      const dataOffset = offset + 30 + fileNameLength + extraFieldLength;
      
      if (filename === targetFile || filename.toLowerCase() === targetFile.toLowerCase()) {
        const compressedData = data.slice(dataOffset, dataOffset + compressedSize);
        
        if (compressionMethod === 0) {
          return new TextDecoder().decode(compressedData);
        } else if (compressionMethod === 8) {
          try {
            const blob = new Blob([compressedData]);
            const ds = new DecompressionStream('deflate-raw');
            const decompressedStream = blob.stream().pipeThrough(ds);
            const decompressedBlob = await new Response(decompressedStream).blob();
            return await decompressedBlob.text();
          } catch {
            return null;
          }
        }
      }
      
      offset = dataOffset + compressedSize;
    }
    
    return null;
  } catch {
    return null;
  }
}

/**
 * Extract document.xml from a ZIP file (DOCX)
 * ZIP file format: https://en.wikipedia.org/wiki/ZIP_(file_format)
 */
async function extractDocumentXmlFromZip(data: Uint8Array): Promise<string | null> {
  return extractFileFromZip(data, 'word/document.xml');
}

/**
 * Extract plain text from Word XML content with structure preservation
 */
function extractTextFromWordXml(xml: string): { text: string; sections: DocumentSection[] } {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xml, 'text/xml');
  
  const W_NS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  
  const textParts: string[] = [];
  const sections: DocumentSection[] = [];
  
  const paragraphs = doc.getElementsByTagNameNS(W_NS, 'p');
  
  for (let i = 0; i < paragraphs.length; i++) {
    const paragraph = paragraphs[i];
    const paragraphText: string[] = [];
    
    // Check for heading style
    const pStyle = paragraph.getElementsByTagNameNS(W_NS, 'pStyle')[0];
    const styleName = pStyle?.getAttribute('w:val') || '';
    const isHeading = styleName.toLowerCase().includes('heading') || styleName.match(/^h\d$/i);
    const headingLevel = parseInt(styleName.replace(/\D/g, '') || '0') || (isHeading ? 1 : 0);
    
    // Get all text runs within the paragraph
    const textElements = paragraph.getElementsByTagNameNS(W_NS, 't');
    
    for (let j = 0; j < textElements.length; j++) {
      const textContent = textElements[j].textContent;
      if (textContent) {
        paragraphText.push(textContent);
      }
    }
    
    // Check for tabs
    const tabs = paragraph.getElementsByTagNameNS(W_NS, 'tab');
    const text = paragraphText.join('');
    
    if (text.length > 0) {
      textParts.push(text);
      
      // Add to sections
      if (isHeading && headingLevel > 0) {
        sections.push({
          type: 'heading',
          level: headingLevel,
          content: text,
        });
      } else {
        sections.push({
          type: 'paragraph',
          content: text,
        });
      }
    } else if (tabs.length > 0) {
      // Empty paragraph with tabs, add spacer
      textParts.push('');
    }
  }
  
  // Join paragraphs with newlines, clean up multiple newlines
  const cleanedText = textParts
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  
  return { text: cleanedText, sections };
}

/**
 * Extract text from a DOC file (old Word binary format)
 * DOC files use a compound document format. We attempt to extract
 * readable text by looking for text streams in the binary data.
 */
async function extractTextFromDoc(file: File): Promise<ParseResult> {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const uint8Array = new Uint8Array(arrayBuffer);
    
    // Check for compound document signature (D0 CF 11 E0)
    if (uint8Array[0] !== 0xD0 || uint8Array[1] !== 0xCF || 
        uint8Array[2] !== 0x11 || uint8Array[3] !== 0xE0) {
      // Try reading as plain text (some .doc files are actually RTF or text)
      const text = await file.text();
      
      // Check if it's RTF
      if (text.startsWith('{\\rtf')) {
        return extractTextFromRtf(text);
      }
      
      if (text && text.length > 50 && !containsBinaryGarbage(text)) {
        return {
          success: true,
          text: cleanDocText(text),
          format: 'doc',
        };
      }
      
      return {
        success: false,
        text: '',
        format: 'doc',
        error: 'This .doc file format is not recognized. Please save it as .docx or copy the text into a .txt file.',
      };
    }
    
    // Extract text from compound document
    const text = extractTextFromCompoundDoc(uint8Array);
    
    if (!text || text.length < 50) {
      return {
        success: false,
        text: '',
        format: 'doc',
        error: 'Could not extract enough readable text from this .doc file. Please save it as .docx in Microsoft Word, or copy the text into a .txt file.',
      };
    }
    
    return {
      success: true,
      text: cleanDocText(text),
      format: 'doc',
    };
  } catch (error) {
    console.error('DOC parsing error:', error);
    return {
      success: false,
      text: '',
      format: 'doc',
      error: 'Failed to parse DOC file. Please save it as .docx in Microsoft Word, or copy the text into a .txt file.',
    };
  }
}

/**
 * Extract text from RTF (Rich Text Format)
 */
function extractTextFromRtf(rtfContent: string): ParseResult {
  try {
    let text = rtfContent;
    
    // Remove RTF control words and groups
    text = text
      // Remove header
      .replace(/^{\\rtf[^}]*}/i, '')
      // Remove font tables
      .replace(/{\\fonttbl[^}]*}/gi, '')
      // Remove color tables
      .replace(/{\\colortbl[^}]*}/gi, '')
      // Remove style sheets
      .replace(/{\\stylesheet[^}]*}/gi, '')
      // Remove info block
      .replace(/{\\info[^}]*}/gi, '')
      // Remove pictures
      .replace(/{\\pict[^}]*}/gi, '')
      // Convert line breaks
      .replace(/\\par\b/g, '\n')
      .replace(/\\line\b/g, '\n')
      // Convert tabs
      .replace(/\\tab\b/g, '\t')
      // Remove remaining control words
      .replace(/\\[a-z]+\d*\s?/gi, '')
      // Remove braces
      .replace(/[{}]/g, '')
      // Decode special characters
      .replace(/\\'([0-9a-f]{2})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
      // Clean up whitespace
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    
    if (text.length < 10) {
      return {
        success: false,
        text: '',
        format: 'rtf',
        error: 'Could not extract text from RTF file.',
      };
    }
    
    return {
      success: true,
      text,
      format: 'rtf',
    };
  } catch {
    return {
      success: false,
      text: '',
      format: 'rtf',
      error: 'Failed to parse RTF file.',
    };
  }
}

/**
 * Extract text from compound document (OLE) format used by .doc files
 */
function extractTextFromCompoundDoc(data: Uint8Array): string {
  const textChunks: string[] = [];
  
  // Strategy 1: Look for Unicode text (UTF-16LE encoded)
  // Word stores text as Unicode in the WordDocument stream
  for (let i = 0; i < data.length - 2; i++) {
    // Look for runs of printable Unicode characters
    if (data[i] >= 0x20 && data[i] <= 0x7E && data[i + 1] === 0x00) {
      let unicodeText = '';
      let j = i;
      
      while (j < data.length - 1 && 
             data[j] >= 0x20 && data[j] <= 0x7E && 
             data[j + 1] === 0x00) {
        unicodeText += String.fromCharCode(data[j]);
        j += 2;
      }
      
      // Only keep meaningful text runs (at least 5 chars)
      if (unicodeText.length >= 5 && !isGarbage(unicodeText)) {
        textChunks.push(unicodeText);
        i = j; // Skip ahead
      }
    }
  }
  
  // Strategy 2: Also look for ASCII text runs (fallback)
  const asciiText: string[] = [];
  let currentRun = '';
  
  for (let i = 0; i < data.length; i++) {
    const byte = data[i];
    
    // Printable ASCII range (space to tilde) plus common whitespace
    if ((byte >= 0x20 && byte <= 0x7E) || byte === 0x0A || byte === 0x0D || byte === 0x09) {
      currentRun += String.fromCharCode(byte);
    } else {
      // Check if this is a meaningful text run
      if (currentRun.length >= 10 && !isGarbage(currentRun)) {
        asciiText.push(currentRun.trim());
      }
      currentRun = '';
    }
  }
  
  // Don't forget the last run
  if (currentRun.length >= 10 && !isGarbage(currentRun)) {
    asciiText.push(currentRun.trim());
  }
  
  // Combine results, preferring longer extracts
  const unicodeResult = textChunks.join(' ').trim();
  const asciiResult = asciiText.join(' ').trim();
  
  // Use whichever extraction gave better results
  if (unicodeResult.length > asciiResult.length * 0.8) {
    return unicodeResult;
  }
  return asciiResult.length > unicodeResult.length ? asciiResult : unicodeResult;
}

/**
 * Check if text looks like garbage (control chars, random bytes decoded as text)
 */
function isGarbage(text: string): boolean {
  // Too many special characters
  const specialCount = (text.match(/[^a-zA-Z0-9\s.,;:!?'"()-]/g) || []).length;
  if (specialCount > text.length * 0.3) return true;
  
  // Known garbage patterns
  const garbagePatterns = [
    /^[\W_]+$/, // Only non-word characters
    /HYPERLINK|PAGEREF|TOC \\o|INCLUDEPICTURE/i, // Word field codes
    /^[A-Z]{20,}$/, // Long uppercase sequences (often encoded data)
  ];
  
  for (const pattern of garbagePatterns) {
    if (pattern.test(text)) return true;
  }
  
  return false;
}

/**
 * Check if raw text contains too much binary garbage to be useful
 */
function containsBinaryGarbage(text: string): boolean {
  // Count unprintable characters
  let unprintable = 0;
  for (let i = 0; i < Math.min(text.length, 1000); i++) {
    const code = text.charCodeAt(i);
    if (code < 32 && code !== 9 && code !== 10 && code !== 13) {
      unprintable++;
    }
  }
  return unprintable > 50;
}

/**
 * Clean up extracted DOC text
 */
function cleanDocText(text: string): string {
  return text
    // Remove null characters
    .replace(/\x00/g, '')
    // Remove other control characters except whitespace
    .replace(/[\x01-\x08\x0B\x0C\x0E-\x1F]/g, '')
    // Clean up excessive whitespace
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .split('\n')
    .map(line => line.trim())
    .filter(line => line.length > 0)
    .join('\n')
    .trim();
}

/**
 * Extract text from a PDF file
 * PDF text extraction is complex; this implements a basic approach
 * that works for many simple PDFs with text content.
 */
async function extractTextFromPdf(file: File): Promise<ParseResult> {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const uint8Array = new Uint8Array(arrayBuffer);
    
    // Check PDF signature
    const header = new TextDecoder().decode(uint8Array.slice(0, 5));
    if (!header.startsWith('%PDF')) {
      return {
        success: false,
        text: '',
        format: 'pdf',
        error: 'This file does not appear to be a valid PDF.',
      };
    }
    
    // Extract metadata
    const metadata = extractPdfMetadata(uint8Array);
    
    // Extract text from PDF content streams
    const text = await extractTextFromPdfContent(uint8Array);
    
    if (!text || text.length < 50) {
      return {
        success: false,
        text: '',
        format: 'pdf',
        metadata,
        error: 'Could not extract readable text from this PDF. The document may be scanned/image-based, or use fonts that prevent text extraction. Please copy the text manually into a .txt file.',
      };
    }
    
    return {
      success: true,
      text,
      format: 'pdf',
      metadata,
    };
  } catch (error) {
    console.error('PDF parsing error:', error);
    return {
      success: false,
      text: '',
      format: 'pdf',
      error: 'Failed to parse PDF file. Please copy the text manually into a .txt file.',
    };
  }
}

/**
 * Extract PDF metadata from document info dictionary
 */
function extractPdfMetadata(data: Uint8Array): DocumentMetadata | undefined {
  try {
    const rawContent = new TextDecoder('latin1').decode(data);
    const metadata: DocumentMetadata = {};
    
    // Look for title
    const titleMatch = rawContent.match(/\/Title\s*\(([^)]+)\)/);
    if (titleMatch) metadata.title = decodePdfString(titleMatch[1]);
    
    // Look for author
    const authorMatch = rawContent.match(/\/Author\s*\(([^)]+)\)/);
    if (authorMatch) metadata.author = decodePdfString(authorMatch[1]);
    
    // Look for subject
    const subjectMatch = rawContent.match(/\/Subject\s*\(([^)]+)\)/);
    if (subjectMatch) metadata.subject = decodePdfString(subjectMatch[1]);
    
    // Look for keywords
    const keywordsMatch = rawContent.match(/\/Keywords\s*\(([^)]+)\)/);
    if (keywordsMatch) {
      metadata.keywords = decodePdfString(keywordsMatch[1]).split(/[,;]/).map(k => k.trim());
    }
    
    // Look for creation date
    const createdMatch = rawContent.match(/\/CreationDate\s*\(([^)]+)\)/);
    if (createdMatch) metadata.createdDate = createdMatch[1];
    
    return Object.keys(metadata).length > 0 ? metadata : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Extract text from PDF content streams
 */
async function extractTextFromPdfContent(data: Uint8Array): Promise<string> {
  const rawContent = new TextDecoder('latin1').decode(data);
  const textParts: string[] = [];
  
  // Strategy 1: Find text in content streams between BT and ET markers
  // BT = begin text, ET = end text in PDF content stream syntax
  const streamRegex = /stream[\r\n]+([\s\S]*?)[\r\n]+endstream/g;
  let streamMatch;
  
  while ((streamMatch = streamRegex.exec(rawContent)) !== null) {
    const streamContent = streamMatch[1];
    
    // Try to decompress if FlateDecode (most common)
    let decompressed = streamContent;
    
    // Check for zlib/deflate compressed data (starts with 0x78)
    if (streamContent.charCodeAt(0) === 0x78) {
      try {
        const compressedBytes = new Uint8Array(streamContent.length);
        for (let i = 0; i < streamContent.length; i++) {
          compressedBytes[i] = streamContent.charCodeAt(i);
        }
        
        // Use DecompressionStream for zlib-wrapped deflate
        const blob = new Blob([compressedBytes]);
        const ds = new DecompressionStream('deflate');
        const decompressedStream = blob.stream().pipeThrough(ds);
        const decompressedBlob = await new Response(decompressedStream).blob();
        decompressed = await decompressedBlob.text();
      } catch {
        // Decompression failed, try with raw content
        decompressed = streamContent;
      }
    }
    
    // Extract text from the stream using PDF text operators
    const extractedText = extractTextFromPdfOperators(decompressed);
    if (extractedText) {
      textParts.push(extractedText);
    }
  }
  
  // Strategy 2: Direct text extraction for uncompressed PDFs
  // Look for text between parentheses (PDF string literals)
  const directText = extractDirectPdfText(rawContent);
  if (directText.length > textParts.join(' ').length) {
    textParts.length = 0;
    textParts.push(directText);
  }
  
  // Strategy 3: Look for hex-encoded text strings
  const hexText = extractHexPdfText(rawContent);
  if (hexText) {
    textParts.push(hexText);
  }
  
  // Combine and clean up
  return textParts
    .join('\n')
    .replace(/\s+/g, ' ')
    .replace(/([.!?])\s*/g, '$1\n')
    .split('\n')
    .map(line => line.trim())
    .filter(line => line.length > 0)
    .join('\n')
    .trim();
}

/**
 * Extract text using PDF text operators (Tj, TJ, ', ")
 */
function extractTextFromPdfOperators(content: string): string {
  const textParts: string[] = [];
  
  // Match text between BT and ET blocks
  const btBlocks = content.match(/BT[\s\S]*?ET/g) || [];
  
  for (const block of btBlocks) {
    // Extract Tj operator (show text)
    const tjMatches = block.match(/\(([^)]*?)\)\s*Tj/g) || [];
    for (const match of tjMatches) {
      const text = match.replace(/\(([^)]*?)\)\s*Tj/, '$1');
      textParts.push(decodePdfString(text));
    }
    
    // Extract TJ operator (show text with positioning)
    const tjArrayMatches = block.match(/\[([^\]]*?)\]\s*TJ/g) || [];
    for (const match of tjArrayMatches) {
      const content = match.replace(/\[([^\]]*?)\]\s*TJ/, '$1');
      // Extract strings from the array
      const strings = content.match(/\(([^)]*?)\)/g) || [];
      for (const str of strings) {
        textParts.push(decodePdfString(str.slice(1, -1)));
      }
    }
  }
  
  return textParts.join(' ');
}

/**
 * Extract text directly from PDF string literals (parentheses)
 */
function extractDirectPdfText(content: string): string {
  const textParts: string[] = [];
  
  // Look for text strings in parentheses, but be careful about nested parens
  const stringRegex = /\(([^()]*(?:\([^()]*\)[^()]*)*)\)/g;
  let match;
  
  while ((match = stringRegex.exec(content)) !== null) {
    const text = decodePdfString(match[1]);
    // Only keep meaningful text (at least 3 chars, mostly alphanumeric)
    if (text.length >= 3) {
      const alphanumCount = (text.match(/[a-zA-Z0-9]/g) || []).length;
      if (alphanumCount > text.length * 0.3) {
        textParts.push(text);
      }
    }
  }
  
  return textParts.join(' ');
}

/**
 * Extract hex-encoded text from PDF
 */
function extractHexPdfText(content: string): string {
  const hexStrings = content.match(/<([0-9A-Fa-f]+)>/g) || [];
  const textParts: string[] = [];
  
  for (const hex of hexStrings) {
    const hexContent = hex.slice(1, -1);
    if (hexContent.length >= 4 && hexContent.length % 2 === 0) {
      try {
        let text = '';
        for (let i = 0; i < hexContent.length; i += 2) {
          const charCode = parseInt(hexContent.substr(i, 2), 16);
          if (charCode >= 32 && charCode <= 126) {
            text += String.fromCharCode(charCode);
          }
        }
        if (text.length >= 2) {
          textParts.push(text);
        }
      } catch {
        // Ignore invalid hex
      }
    }
  }
  
  return textParts.join(' ');
}

/**
 * Decode PDF string escape sequences
 */
function decodePdfString(str: string): string {
  return str
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\r')
    .replace(/\\t/g, '\t')
    .replace(/\\b/g, '\b')
    .replace(/\\f/g, '\f')
    .replace(/\\\(/g, '(')
    .replace(/\\\)/g, ')')
    .replace(/\\\\/g, '\\')
    // Octal escape sequences
    .replace(/\\([0-7]{1,3})/g, (_, oct) => String.fromCharCode(parseInt(oct, 8)));
}

/**
 * Extract text from a plain text file
 */
async function extractTextFromTxt(file: File): Promise<ParseResult> {
  try {
    // Try multiple encodings
    let text = await file.text();
    
    // Check if text looks garbled (might be wrong encoding)
    if (text && text.length > 100 && !isTextReadable(text)) {
      // Try reading with different encoding via ArrayBuffer
      const arrayBuffer = await file.arrayBuffer();
      const uint8Array = new Uint8Array(arrayBuffer);
      
      // Try UTF-16
      if (uint8Array[0] === 0xFF && uint8Array[1] === 0xFE) {
        // UTF-16 LE BOM
        const decoder = new TextDecoder('utf-16le');
        text = decoder.decode(arrayBuffer);
      } else if (uint8Array[0] === 0xFE && uint8Array[1] === 0xFF) {
        // UTF-16 BE BOM
        const decoder = new TextDecoder('utf-16be');
        text = decoder.decode(arrayBuffer);
      } else if (uint8Array[0] === 0xEF && uint8Array[1] === 0xBB && uint8Array[2] === 0xBF) {
        // UTF-8 BOM - already handled by default
        text = new TextDecoder('utf-8').decode(arrayBuffer.slice(3));
      } else {
        // Try Latin-1 as fallback
        text = new TextDecoder('iso-8859-1').decode(arrayBuffer);
      }
    }
    
    if (!text || text.length < 10) {
      return {
        success: false,
        text: '',
        format: 'txt',
        error: 'The text file appears to be empty or has very little content.',
      };
    }
    
    return {
      success: true,
      text,
      format: 'txt',
    };
  } catch (error) {
    console.error('TXT parsing error:', error);
    return {
      success: false,
      text: '',
      format: 'txt',
      error: 'Failed to read the text file.',
    };
  }
}

/**
 * Extract text from CSV/TSV files
 */
async function extractTextFromCsv(file: File): Promise<ParseResult> {
  try {
    const text = await file.text();
    const separator = file.name.endsWith('.tsv') ? '\t' : ',';
    const lines = text.split(/\r?\n/).filter(line => line.trim());
    
    if (lines.length < 1) {
      return {
        success: false,
        text: '',
        format: 'csv',
        error: 'The CSV file appears to be empty.',
      };
    }
    
    // Parse CSV properly handling quoted values
    const parsedRows: string[][] = [];
    for (const line of lines) {
      const row: string[] = [];
      let current = '';
      let inQuotes = false;
      
      for (let i = 0; i < line.length; i++) {
        const char = line[i];
        
        if (char === '"' && (i === 0 || line[i-1] !== '\\')) {
          inQuotes = !inQuotes;
        } else if (char === separator && !inQuotes) {
          row.push(current.trim());
          current = '';
        } else {
          current += char;
        }
      }
      row.push(current.trim());
      parsedRows.push(row);
    }
    
    // Convert to readable text format
    const headers = parsedRows[0] || [];
    const dataRows = parsedRows.slice(1);
    
    let formattedText = '';
    
    // If first row looks like headers, format as key-value pairs
    const isHeaderRow = headers.every(h => h.match(/^[a-zA-Z_][a-zA-Z0-9_\s]*$/));
    
    if (isHeaderRow && dataRows.length > 0) {
      formattedText = `CSV Data (${dataRows.length} rows):\n\n`;
      
      // Show first few rows in key-value format
      for (let i = 0; i < Math.min(dataRows.length, 20); i++) {
        const row = dataRows[i];
        formattedText += `--- Row ${i + 1} ---\n`;
        for (let j = 0; j < headers.length; j++) {
          if (row[j] && row[j].length > 0) {
            formattedText += `${headers[j]}: ${row[j]}\n`;
          }
        }
        formattedText += '\n';
      }
    } else {
      // Just convert to readable lines
      formattedText = parsedRows.map(row => row.join(' | ')).join('\n');
    }
    
    return {
      success: true,
      text: formattedText,
      format: 'csv',
    };
  } catch (error) {
    console.error('CSV parsing error:', error);
    return {
      success: false,
      text: '',
      format: 'csv',
      error: 'Failed to parse CSV file.',
    };
  }
}

/**
 * Extract text from JSON files
 */
async function extractTextFromJson(file: File): Promise<ParseResult> {
  try {
    const text = await file.text();
    const data = JSON.parse(text);
    
    // Convert JSON to readable text format
    const formattedText = jsonToReadableText(data, 0);
    
    return {
      success: true,
      text: formattedText,
      format: 'json',
    };
  } catch (error) {
    console.error('JSON parsing error:', error);
    return {
      success: false,
      text: '',
      format: 'json',
      error: 'Failed to parse JSON file. The file may contain invalid JSON.',
    };
  }
}

/**
 * Convert JSON to readable text format
 */
function jsonToReadableText(data: unknown, depth: number): string {
  const indent = '  '.repeat(depth);
  
  if (data === null || data === undefined) {
    return '';
  }
  
  if (typeof data === 'string' || typeof data === 'number' || typeof data === 'boolean') {
    return String(data);
  }
  
  if (Array.isArray(data)) {
    return data
      .map((item, idx) => `${indent}${idx + 1}. ${jsonToReadableText(item, depth + 1)}`)
      .join('\n');
  }
  
  if (typeof data === 'object') {
    const entries = Object.entries(data as Record<string, unknown>);
    return entries
      .filter(([, value]) => value !== null && value !== undefined)
      .map(([key, value]) => {
        const formattedKey = key.replace(/([A-Z])/g, ' $1').replace(/_/g, ' ').trim();
        const capitalizedKey = formattedKey.charAt(0).toUpperCase() + formattedKey.slice(1);
        const valueText = jsonToReadableText(value, depth + 1);
        
        if (typeof value === 'object') {
          return `${indent}${capitalizedKey}:\n${valueText}`;
        }
        return `${indent}${capitalizedKey}: ${valueText}`;
      })
      .join('\n');
  }
  
  return String(data);
}

/**
 * Extract text from XML files
 */
async function extractTextFromXml(file: File): Promise<ParseResult> {
  try {
    const text = await file.text();
    const parser = new DOMParser();
    const doc = parser.parseFromString(text, 'text/xml');
    
    // Check for parse errors
    const parseError = doc.getElementsByTagName('parsererror');
    if (parseError.length > 0) {
      return {
        success: false,
        text: '',
        format: 'xml',
        error: 'Failed to parse XML file. The file may contain invalid XML.',
      };
    }
    
    // Convert XML to readable text
    const formattedText = xmlToReadableText(doc.documentElement, 0);
    
    return {
      success: true,
      text: formattedText,
      format: 'xml',
    };
  } catch (error) {
    console.error('XML parsing error:', error);
    return {
      success: false,
      text: '',
      format: 'xml',
      error: 'Failed to parse XML file.',
    };
  }
}

/**
 * Convert XML element to readable text
 */
function xmlToReadableText(element: Element, depth: number): string {
  const indent = '  '.repeat(depth);
  const tagName = element.tagName.replace(/([A-Z])/g, ' $1').trim();
  const capitalizedTag = tagName.charAt(0).toUpperCase() + tagName.slice(1);
  
  const parts: string[] = [];
  
  // Add text content if present
  const textContent = Array.from(element.childNodes)
    .filter(node => node.nodeType === Node.TEXT_NODE)
    .map(node => node.textContent?.trim())
    .filter(text => text && text.length > 0)
    .join(' ');
  
  if (textContent) {
    parts.push(`${indent}${capitalizedTag}: ${textContent}`);
  }
  
  // Process child elements
  const children = Array.from(element.children);
  for (const child of children) {
    const childText = xmlToReadableText(child, depth + 1);
    if (childText) {
      if (!textContent) {
        parts.push(`${indent}${capitalizedTag}:`);
      }
      parts.push(childText);
    }
  }
  
  return parts.join('\n');
}

/**
 * Main function to parse a document file and extract text
 * This is the universal document converter
 */
export async function parseDocument(file: File): Promise<ParseResult> {
  const extension = file.name.split('.').pop()?.toLowerCase() || '';
  const mimeType = file.type.toLowerCase();
  
  // Plain text files
  if (
    extension === 'txt' || 
    mimeType === 'text/plain' ||
    mimeType.startsWith('text/') && !mimeType.includes('html') && !mimeType.includes('xml')
  ) {
    return extractTextFromTxt(file);
  }
  
  // DOCX files
  if (
    extension === 'docx' ||
    mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    return extractTextFromDocx(file);
  }
  
  // DOC files (old Word format) - binary extraction
  if (
    extension === 'doc' ||
    mimeType === 'application/msword'
  ) {
    return extractTextFromDoc(file);
  }
  
  // PDF files - text layer extraction
  if (
    extension === 'pdf' ||
    mimeType === 'application/pdf'
  ) {
    return extractTextFromPdf(file);
  }
  
  // RTF files
  if (
    extension === 'rtf' ||
    mimeType === 'application/rtf' ||
    mimeType === 'text/rtf'
  ) {
    const text = await file.text();
    return extractTextFromRtf(text);
  }
  
  // CSV/TSV files
  if (
    extension === 'csv' ||
    extension === 'tsv' ||
    mimeType === 'text/csv' ||
    mimeType === 'text/tab-separated-values'
  ) {
    return extractTextFromCsv(file);
  }
  
  // JSON files
  if (
    extension === 'json' ||
    mimeType === 'application/json'
  ) {
    return extractTextFromJson(file);
  }
  
  // XML files
  if (
    extension === 'xml' ||
    mimeType === 'application/xml' ||
    mimeType === 'text/xml'
  ) {
    return extractTextFromXml(file);
  }
  
  // HTML files - strip tags and extract text
  if (
    extension === 'html' ||
    extension === 'htm' ||
    mimeType === 'text/html'
  ) {
    try {
      const html = await file.text();
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, 'text/html');
      
      // Remove script and style elements
      const scripts = doc.getElementsByTagName('script');
      const styles = doc.getElementsByTagName('style');
      Array.from(scripts).forEach(el => el.remove());
      Array.from(styles).forEach(el => el.remove());
      
      const text = doc.body?.textContent || '';
      const cleanedText = text.replace(/\s+/g, ' ').trim();
      
      return {
        success: true,
        text: cleanedText,
        format: 'html',
      };
    } catch {
      return {
        success: false,
        text: '',
        format: 'html',
        error: 'Failed to parse HTML file.',
      };
    }
  }
  
  // Try as plain text for unknown formats
  try {
    const text = await file.text();
    if (text && text.length > 10 && !containsBinaryGarbage(text)) {
      return {
        success: true,
        text,
        format: extension || 'unknown',
      };
    }
  } catch {
    // Not a text file
  }
  
  // Unknown format
  return {
    success: false,
    text: '',
    format: extension || 'unknown',
    error: `Unsupported file format: .${extension}. Please upload a .txt, .docx, .pdf, or similar text document.`,
  };
}

/**
 * Clean and normalize extracted text for better AI processing
 * Removes unnecessary boilerplate, formatting artifacts, noise, and garbled content
 */
export function cleanExtractedText(text: string): string {
  let cleaned = text
    // Normalize line endings
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    // Remove null and control characters
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    // Remove non-printable Unicode characters (zero-width, format characters, etc.)
    .replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, '')
    // Remove replacement characters and other problematic Unicode
    .replace(/[\uFFFD\uFFFC]/g, '')
    // Remove excessive whitespace
    .replace(/[ \t]+/g, ' ')
    // Remove excessive newlines (more than 2 in a row)
    .replace(/\n{3,}/g, '\n\n');
  
  // Remove common document artifacts and boilerplate
  const artifactsToRemove = [
    // Page numbers and footers
    /^page\s+\d+\s*(of\s+\d+)?$/gim,
    /^-\s*\d+\s*-$/gm,
    // Date/version stamps
    /^(last updated|modified|created|version)\s*[:\-]?\s*.+$/gim,
    // Confidentiality notices
    /^(confidential|proprietary|internal use only|do not distribute).*$/gim,
    // Document metadata headers
    /^(document\s+id|doc\s+#|reference)\s*[:\-]?\s*.+$/gim,
    // Empty parentheses and brackets
    /\(\s*\)/g,
    /\[\s*\]/g,
    // Repeated separators
    /[-_=]{3,}/g,
    // Word/PDF artifacts
    /\[bookmark[:\s].+?\]/gi,
    // XML/HTML tags and attributes
    /<[^>]+>/g,
    /\bxmlns[=:][^\s]+/gi,
    /\bw:rsid[A-Za-z]*=["'][^"']*["']/gi,
    /\bxml:space=["'][^"']*["']/gi,
    // RTF and binary artifacts
    /\{\\[a-z]+[^}]{20,}\}/gi,
    // Base64-like garbage (long alphanumeric sequences with + and /)
    /[A-Za-z0-9+/]{60,}={0,2}/g,
    // Hex-like garbage (long sequences of hex pairs)
    /(?:[0-9A-Fa-f]{2}[\s]*){15,}/g,
  ];
  
  for (const pattern of artifactsToRemove) {
    cleaned = cleaned.replace(pattern, '');
  }
  
  // Process line by line
  cleaned = cleaned
    .split('\n')
    .map(line => line.trim())
    // Filter out lines that are just numbers (page numbers)
    .filter(line => !/^\d+$/.test(line))
    // Filter out very short lines that are likely artifacts
    .filter(line => line.length === 0 || line.length > 2)
    // Filter out lines that look like garbage (too many special characters)
    .filter(line => {
      if (line.length === 0) return true;
      if (line.length < 5) return true;
      const alphanumCount = (line.match(/[a-zA-Z0-9\s]/g) || []).length;
      const readableRatio = alphanumCount / line.length;
      return readableRatio >= 0.4;
    })
    .join('\n')
    // Clean up excessive newlines again after filtering
    .replace(/\n{3,}/g, '\n\n')
    // Final trim
    .trim();
  
  return cleaned;
}

/**
 * Check if text is mostly readable (not garbled)
 * Returns true if text appears to be legitimate content
 */
export function isTextReadable(text: string): boolean {
  if (!text || text.length < 10) return false;
  
  // Sample the text (don't check entire large documents)
  const sampleSize = Math.min(text.length, 2000);
  const sample = text.slice(0, sampleSize);
  
  // Count readable vs non-readable characters
  // Include common punctuation and unicode letters
  const alphanumeric = (sample.match(/[a-zA-Z0-9\s.,!?;:'"()\-\u00C0-\u024F\u1E00-\u1EFF]/g) || []).length;
  const total = sample.length;
  
  // Text should be at least 40% readable characters (lowered from 50%)
  if (alphanumeric / total < 0.4) return false;
  
  // Check for excessive repetition (garbled data often repeats patterns)
  const uniqueChars = new Set(sample).size;
  // Very low unique char ratio in long text is suspicious
  if (uniqueChars < 8 && sample.length > 200) return false;
  
  // Check for excessive consecutive special characters (more lenient)
  // Allow up to 15 consecutive special chars (was 10)
  if (/[^a-zA-Z0-9\s.,!?;:'"()\-\u00C0-\u024F]{15,}/.test(sample)) return false;
  
  // Skip common English words check for short text
  if (text.length < 200) return true;
  
  // For longer text, check for reasonable word structure
  // Count words that look like real words (2+ chars, not all special chars)
  const words = sample.split(/\s+/).filter(w => w.length >= 2);
  const realWords = words.filter(w => /[a-zA-Z]{2,}/.test(w));
  
  // If very few real words in a long text, it might be garbled
  // But be lenient - only reject if less than 20% real words
  if (words.length > 20 && realWords.length / words.length < 0.2) return false;
  
  return true;
}

/**
 * Convert document to a Word-like structured text format
 * This normalizes any document into a consistent, readable format
 */
export function convertToStructuredText(text: string, sections?: DocumentSection[]): string {
  if (sections && sections.length > 0) {
    // Use structured sections if available
    return sections
      .map(section => {
        if (section.type === 'heading') {
          const prefix = '#'.repeat(section.level || 1);
          return `${prefix} ${section.content}`;
        }
        return section.content;
      })
      .join('\n\n');
  }
  
  // Try to detect and format structure from plain text
  const lines = text.split('\n');
  const formattedLines: string[] = [];
  
  for (const line of lines) {
    const trimmedLine = line.trim();
    
    // Detect potential headings (short lines ending with :, or ALL CAPS)
    if (
      trimmedLine.length > 0 &&
      trimmedLine.length < 100 &&
      (trimmedLine.endsWith(':') || 
       (trimmedLine === trimmedLine.toUpperCase() && trimmedLine.length > 3 && /[A-Z]/.test(trimmedLine)))
    ) {
      formattedLines.push(`\n## ${trimmedLine.replace(/:$/, '')}\n`);
    } else if (trimmedLine.match(/^(\d+\.|-|\*|•)\s+/)) {
      // List item
      formattedLines.push(trimmedLine);
    } else {
      formattedLines.push(trimmedLine);
    }
  }
  
  return formattedLines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}