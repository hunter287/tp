import { useRef, useState } from 'react'
import * as XLSX from 'xlsx'
import { parseWeeklySheet } from '../engine/parse'
import { type WeekMetrics } from '../engine/types'

const SHEET_NAME = 'General (weekly)'

interface Props {
  onLoaded: (weeks: WeekMetrics[], fileName: string) => void
}

/** Reads an .xlsx/.csv file in-browser, parses the weekly sheet, lifts the result. */
export function FileUpload({ onLoaded }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)

  async function handleFile(file: File) {
    setError(null)
    try {
      const buf = await file.arrayBuffer()
      const wb = XLSX.read(buf, { type: 'array' })
      // Prefer the canonical sheet; fall back to the first sheet for CSV exports.
      const name = wb.SheetNames.includes(SHEET_NAME) ? SHEET_NAME : wb.SheetNames[0]
      const ws = wb.Sheets[name]
      if (!ws) throw new Error('В файле нет ни одного листа.')
      const aoa = XLSX.utils.sheet_to_json<(string | number | null)[]>(ws, { header: 1, raw: true })
      const weeks = parseWeeklySheet(aoa)
      if (!weeks.length) throw new Error('Не найдено ни одной недели с данными.')
      onLoaded(weeks, file.name)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось разобрать файл.')
    }
  }

  return (
    <div
      className="upload"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        const f = e.dataTransfer.files?.[0]
        if (f) handleFile(f)
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        style={{ display: 'none' }}
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) handleFile(f)
        }}
      />
      <button className="btn-primary" onClick={() => inputRef.current?.click()}>
        Загрузить файл метрик
      </button>
      <p className="hint">
        Лист <code>{SHEET_NAME}</code> из выгрузки Google Sheets (.xlsx / .csv). Данные обрабатываются
        в браузере и никуда не отправляются.
      </p>
      {error && <p className="error">⚠ {error}</p>}
    </div>
  )
}
