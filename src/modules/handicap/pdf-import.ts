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

async function extractText(file: File): Promise<string> {
  const pdfjsLib = await import('pdfjs-dist')
  // Use CDN worker to avoid bundling issues
  pdfjsLib.GlobalWorkerOptions.workerSrc =
    `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`

  const arrayBuffer = await file.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise

  let fullText = ''
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i)
    const content = await page.getTextContent()
    fullText +=
      content.items
        .map((item: { str?: string }) => item.str ?? '')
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
    const holes = parseInt(entryMatch[2], 10)
    const sd = parseFloat(entryMatch[3].replace(',', '.'))

    // Look ahead up to 4 lines for the course detail line
    for (let j = i + 1; j < Math.min(i + 5, lines.length); j++) {
      const detailMatch = detailPattern.exec(lines[j])
      if (detailMatch) {
        rounds.push({
          date,
          holes,
          scoreDifferential: sd,
          courseName: '',  // Not reliably extractable from all PDF formats
          courseRating: parseFloat(detailMatch[1].replace(',', '.')),
          slope: parseInt(detailMatch[2], 10),
          handicapIndex: parseFloat(detailMatch[3].replace(',', '.')),
          adjustedGrossScore: parseInt(detailMatch[4], 10),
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
  return typeof window !== 'undefined' && typeof window.document !== 'undefined'
}
