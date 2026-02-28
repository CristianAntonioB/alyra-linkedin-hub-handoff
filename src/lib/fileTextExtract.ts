// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * File Text Extraction Utility
 *
 * Extracts plain text from uploaded files (PDF, DOCX, TXT/MD).
 * Heavy libraries (pdfjs-dist, mammoth) are dynamically imported
 * to avoid polluting the main bundle.
 */

/** Maximum characters to extract before truncation */
const MAX_CHARS = 50_000

export interface ExtractionResult {
  text: string
  truncated: boolean
  charCount: number
}

/**
 * Determine the extraction strategy from MIME type and file extension.
 * Returns null if the file type is not supported for extraction.
 */
function getExtractionType(file: File): 'pdf' | 'docx' | 'text' | null {
  const mime = file.type.toLowerCase()
  const name = file.name.toLowerCase()

  if (mime === 'application/pdf' || name.endsWith('.pdf')) return 'pdf'
  if (
    mime ===
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    name.endsWith('.docx')
  )
    return 'docx'
  if (
    mime.startsWith('text/') ||
    name.endsWith('.txt') ||
    name.endsWith('.md') ||
    name.endsWith('.markdown')
  )
    return 'text'

  return null
}

/** Check whether a given file can have text extracted. */
export function canExtractText(file: File): boolean {
  return getExtractionType(file) !== null
}

/** Extract text from a TXT or MD file using the native FileReader API. */
async function extractTextFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(new Error('Failed to read text file'))
    reader.readAsText(file, 'utf-8')
  })
}

/** Extract text from a PDF using pdfjs-dist (dynamically imported). */
async function extractPdfText(file: File): Promise<string> {
  const pdfjsLib = await import('pdfjs-dist')

  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url
  ).toString()

  const arrayBuffer = await file.arrayBuffer()

  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer })
  let pdf: Awaited<typeof loadingTask.promise>
  try {
    pdf = await loadingTask.promise
  } catch (err) {
    if (
      err instanceof Error &&
      (err.name === 'PasswordException' || err.message.includes('password'))
    ) {
      throw new Error(
        'This PDF is password-protected. Please paste the text content manually.'
      )
    }
    throw err
  }

  const pageTexts: string[] = []
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i)
    const content = await page.getTextContent()
    const pageText = content.items
      .map((item) => ('str' in item ? (item.str ?? '') : ''))
      .join(' ')
    pageTexts.push(pageText)
  }

  return pageTexts.join('\n\n')
}

/** Extract text from a DOCX using mammoth (dynamically imported). */
async function extractDocxText(file: File): Promise<string> {
  const mammoth = await import('mammoth')
  const arrayBuffer = await file.arrayBuffer()
  const result = await mammoth.extractRawText({ arrayBuffer })
  return result.value
}

/**
 * Main entry point. Extracts text from a file, truncating to MAX_CHARS.
 * Throws on unsupported file types or extraction errors.
 */
export async function extractTextFromFile(
  file: File
): Promise<ExtractionResult> {
  const type = getExtractionType(file)

  if (!type) {
    throw new Error(
      `Text extraction is not supported for this file type (${file.type || file.name})`
    )
  }

  let raw: string

  switch (type) {
    case 'text':
      raw = await extractTextFile(file)
      break
    case 'pdf':
      raw = await extractPdfText(file)
      break
    case 'docx':
      raw = await extractDocxText(file)
      break
  }

  const trimmed = raw.trim()
  const truncated = trimmed.length > MAX_CHARS
  const text = truncated ? trimmed.slice(0, MAX_CHARS) : trimmed

  return { text, truncated, charCount: trimmed.length }
}
