'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'

// Sahih al-Bukhari and Sahih Muslim from https://github.com/fawazahmed0/hadith-api (public domain).
// Loaded in the visitor's browser, so it works the same on any host.
const SOURCES = [
  'https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions',
  'https://raw.githubusercontent.com/fawazahmed0/hadith-api/1/editions',
]

// first/last are the source's own numbering. Muslim 1-92 is the book's introduction.
const BOOKS = [
  { edition: 'eng-bukhari', slug: 'bukhari', name: 'Sahih al-Bukhari', first: 1, last: 7563 },
  { edition: 'eng-muslim', slug: 'muslim', name: 'Sahih Muslim', first: 93, last: 7563 },
]
const TOTAL = BOOKS.reduce((sum, book) => sum + book.last - book.first + 1, 0)
const MAX_TRIES = 12
const SKIP = 97 // unusable entries come in runs, so jump past them

interface Hadith {
  text: string
  chapter: string
  reference: string
  link: string
}

// Some entries are blank, have no standard number to cite, or only note that a
// hadith has another chain of narration.
function isUsable(text: string, number: number): boolean {
  return text !== '' && number > 0 && !(text.length < 500 && /(another|other|same) chain|chain of (transmitters|narrators)/i.test(text))
}

async function fetchHadith(position: number): Promise<Hadith | null> {
  let offset = position % TOTAL
  let book = BOOKS[0]
  for (book of BOOKS) {
    const size = book.last - book.first + 1
    if (offset < size) break
    offset -= size
  }

  for (const source of SOURCES) {
    try {
      const response = await fetch(`${source}/${book.edition}/${book.first + offset}.min.json`, {
        signal: AbortSignal.timeout(8000),
      })
      if (!response.ok) continue
      const { metadata, hadiths } = await response.json()
      const number = Math.floor(Number(hadiths[0].arabicnumber))
      const text = hadiths[0].text.trim()
      if (!isUsable(text, number)) return null
      return {
        text,
        chapter: String(Object.values(metadata.section)[0] ?? ''),
        reference: `${book.name} ${number}`,
        link: `https://sunnah.com/${book.slug}:${number}`,
      }
    } catch (err) {
      console.error(`Could not load hadith from ${source}:`, err)
    }
  }
  throw new Error('No hadith source is available')
}

async function findUsableHadith(start: number): Promise<Hadith> {
  for (let i = 0; i < MAX_TRIES; i++) {
    const hadith = await fetchHadith(start + i * SKIP)
    if (hadith) return hadith
  }
  throw new Error('No usable hadith found')
}

// Same hadith for everyone on a given New York date, spread across both books.
function getDailyPosition(): number {
  const [year, month, day] = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date()).split('-').map(Number)
  return ((Date.UTC(year, month - 1, day) / 86_400_000) * 6007) % TOTAL
}

export default function HadithOfTheDay() {
  const [hadith, setHadith] = useState<Hadith | null>(null)
  const [isDaily, setIsDaily] = useState(true)
  const [isLoading, setIsLoading] = useState(true)

  const loadHadith = useCallback(async (daily: boolean) => {
    setIsLoading(true)
    try {
      const start = daily ? getDailyPosition() : Math.floor(Math.random() * TOTAL)
      setHadith(await findUsableHadith(start))
      setIsDaily(daily)
    } catch (err) {
      console.error('Error in HadithOfTheDay:', err)
      setHadith(null)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadHadith(true)
  }, [loadHadith])

  if (isLoading) {
    return (
      <div className="bg-[#003d52] bg-opacity-90 p-6 rounded-lg shadow-lg max-w-3xl mx-auto">
        <div className="text-white text-center">Loading hadith...</div>
      </div>
    )
  }

  if (!hadith) {
    return (
      <div className="bg-[#003d52] bg-opacity-90 p-6 rounded-lg shadow-lg max-w-3xl mx-auto">
        <div className="text-white text-center mb-4">The hadith could not be loaded. Please try again.</div>
        <div className="flex justify-center">
          <button
            onClick={() => loadHadith(true)}
            className="bg-white text-[#002537] px-6 py-2 rounded-full font-semibold shadow-md hover:bg-[#f0f7f8] transition-colors duration-200"
          >
            Try Again
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-[#003d52] bg-opacity-90 p-6 rounded-lg shadow-lg max-w-3xl mx-auto overflow-y-auto">
      <h2 className="text-2xl font-bold mb-4 text-white">
        {isDaily ? "Hadith of the Day" : "Random Hadith"}
      </h2>
      
      <div className="space-y-4 mb-6">
        <p className="text-white text-lg leading-relaxed whitespace-pre-line">{hadith.text}</p>

        <div className="text-white text-sm space-y-2">
          {hadith.chapter && (
            <p>
              <strong>Chapter:</strong> {hadith.chapter}
            </p>
          )}
          <p>
            <strong>Reference:</strong> {hadith.reference}
          </p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row justify-center items-center gap-4 mt-6">
        <a 
          href={hadith.link} 
          target="_blank" 
          rel="noopener noreferrer" 
          className="bg-[#003d52] text-white px-6 py-2 rounded-full font-semibold shadow-md hover:bg-[#004a60] focus:outline-none focus:ring-2 focus:ring-[#003d52] focus:ring-opacity-50 transition-colors duration-200 text-center w-full sm:w-auto"
        >
          View on Sunnah.com
        </a>
        
        <motion.button 
          onClick={() => loadHadith(false)}
          className="bg-white text-[#002537] px-6 py-2 rounded-full font-semibold shadow-md hover:bg-[#f0f7f8] focus:outline-none focus:ring-2 focus:ring-[#003d52] focus:ring-opacity-50 transition-colors duration-200 w-full sm:w-auto"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          {isDaily ? "See Another Hadith" : "Next Hadith"}
        </motion.button>
      </div>
    </div>
  )
}
