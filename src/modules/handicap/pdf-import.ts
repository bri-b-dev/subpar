// Ported from github.com/bri-b-dev/handycap/blob/main/src/utils/pdfParser.ts
// Parses DGV "Scoring Record (Detailliert)" PDFs
// Web-only: pdfjs-dist requires browser APIs (not available in React Native native runtime)

export interface ImportedRound {
  date: string           // "YYYY-MM-DD"
  courseName: string
  holes: number
  courseRating: number
  slope: number
  handicapIndex: number
  adjustedGrossScore: number
  scoreDifferential: number
}

type PdfJsPageTextItem = {
  str?: string
}

type PdfJsPage = {
  getTextContent: () => Promise<{ items: PdfJsPageTextItem[] }>
}

type PdfJsDocument = {
  numPages: number
  getPage: (pageNumber: number) => Promise<PdfJsPage>
}

type PdfJsLib = {
  GlobalWorkerOptions: {
    workerSrc: string
  }
  getDocument: (source: { data: ArrayBuffer }) => { promise: Promise<PdfJsDocument> }
}

declare global {
  interface Window {
    pdfjsLib?: PdfJsLib
  }
}

let pdfJsLoadPromise: Promise<PdfJsLib> | null = null

async function loadPdfJsLib(): Promise<PdfJsLib> {
  if (globalThis.window === undefined || globalThis.document === undefined) {
    throw new TypeError('PDF import requires browser environment')
  }

  if (globalThis.window.pdfjsLib) return globalThis.window.pdfjsLib
  if (pdfJsLoadPromise) return pdfJsLoadPromise

  pdfJsLoadPromise = new Promise<PdfJsLib>((resolve, reject) => {
    const existing = document.getElementById('subpar-pdfjs-script') as HTMLScriptElement | null
    if (existing) {
      existing.addEventListener('load', () => {
        if (globalThis.window.pdfjsLib) resolve(globalThis.window.pdfjsLib)
        else reject(new Error('PDF.js loaded but window.pdfjsLib is missing'))
      })
      existing.addEventListener('error', () => reject(new Error('Failed to load PDF.js script')))
      return
    }

    const script = document.createElement('script')
    script.id = 'subpar-pdfjs-script'
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js'
    script.async = true
    script.onload = () => {
      if (globalThis.window.pdfjsLib) resolve(globalThis.window.pdfjsLib)
      else reject(new Error('PDF.js loaded but window.pdfjsLib is missing'))
    }
    script.onerror = () => reject(new Error('Failed to load PDF.js script'))
    document.head.appendChild(script)
  })

  return pdfJsLoadPromise
}

async function extractText(file: File): Promise<string> {
  const pdfjsLib = await loadPdfJsLib()
  // Use CDN worker to avoid bundling issues in Expo web
  pdfjsLib.GlobalWorkerOptions.workerSrc =
    'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'

  const arrayBuffer = await file.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise

  let fullText = ''
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i)
    const content = await page.getTextContent()
    fullText +=
      content.items
        .map((item) => ('str' in item ? item.str : ''))
        .join(' ') + '\n'
  }
  return fullText
}

function parseDateDe(dateStr: string): string {
  // Converts "DD.MM.YYYY" → "YYYY-MM-DD"
  const [day, month, year] = dateStr.split('.')
  return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
}

export function parseRoundsFromText(text: string): ImportedRound[] {
  const rounds: ImportedRound[] = []
  const lines = text.split('\n')

  // DGV Scoring Record (Detailliert) format:
  // Entry line: DD.MM.YYYY <ClubNr> <TournamentName> <Holes> <Type> <GBE> <SD>
  // Detail line (follows): <CourseRating> / <Slope> / <HandicapIndex> / <AdjustedGrossScore>
  const entryPattern = /(\d{2}\.\d{2}\.\d{4})\s+\S+\s+.+?\s+(\d+)\s+\S+\s+[\d,]+\s+([\d,]+)/
  const detailPattern = /(\d+[,.]?\d*)\s*\/\s*(\d+)\s*\/\s*([\d,]+)\s*\/\s*([\d,]+)/

  for (let i = 0; i < lines.length; i++) {
    const entryMatch = entryPattern.exec(lines[i])
    if (!entryMatch) continue

    const date = parseDateDe(entryMatch[1])
    const holes = Number.parseInt(entryMatch[2], 10)
    const sd = Number.parseFloat(entryMatch[3].replace(',', '.'))

    // Look ahead up to 4 lines for the course detail line
    for (let j = i + 1; j < Math.min(i + 5, lines.length); j++) {
      const detailMatch = detailPattern.exec(lines[j])
      if (detailMatch) {
        rounds.push({
          date,
          holes,
          scoreDifferential: sd,
          courseName: '',  // Not reliably extractable from all PDF formats
          courseRating: Number.parseFloat(detailMatch[1].replace(',', '.')),
          slope: Number.parseInt(detailMatch[2], 10),
          handicapIndex: Number.parseFloat(detailMatch[3].replace(',', '.')),
          adjustedGrossScore: Number.parseInt(detailMatch[4], 10),
        })
        break
      }
    }
  }

  return rounds
}

export async function parsePdf(file: File): Promise<ImportedRound[]> {
  const text = await extractText(file)
  return parseRoundsFromText(text)
}

export function isWebPlatform(): boolean {
  return globalThis.window?.document !== undefined
}
