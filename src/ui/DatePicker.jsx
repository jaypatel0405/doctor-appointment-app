import { useRef, useState } from 'react'
import * as Popover from '@radix-ui/react-popover'
import { DayPicker } from 'react-day-picker'
import { format } from 'date-fns'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { collisionPadding, makeRoomBelow } from './position'
import { parseTypedDate } from './parseTyped'
import './ui.css'

// "YYYY-MM-DD" <-> a local Date (no time-zone shift).
function toDate(value) {
  if (!value) return undefined
  const [year, month, day] = value.split('-').map(Number)
  if (!year || !month || !day) return undefined
  return new Date(year, month - 1, day)
}

function toValue(date) {
  return format(date, 'yyyy-MM-dd')
}

// What the field shows for a chosen date: "14-12-2026".
function toText(value) {
  const date = toDate(value)
  return date ? format(date, 'dd-MM-yyyy') : ''
}

function NavChevron({ orientation }) {
  return orientation === 'left' ? (
    <ChevronLeft size={18} aria-hidden="true" />
  ) : (
    <ChevronRight size={18} aria-hidden="true" />
  )
}

/**
 * A date field on the design system. The date can be typed (DD-MM-YYYY) or picked from the
 * calendar button (Radix Popover, react-day-picker grid: arrows, Page Up/Down, Home/End, Enter;
 * Escape and outside click close). Days before `min` are refused, today is marked.
 * `onChange` receives "YYYY-MM-DD" for a valid date, or "" while the typed text is not one.
 */
export default function DatePicker({
  id,
  value,
  onChange,
  min,
  placeholder = 'DD-MM-YYYY',
  disabled = false,
  ariaLabel,
}) {
  const [open, setOpen] = useState(false)
  const fieldRef = useRef(null)
  const selected = toDate(value)
  const minDate = toDate(min)
  const [month, setMonth] = useState(() => selected || minDate || new Date())

  // The typed text, kept in step when the value changes from outside (calendar, reset).
  const [text, setText] = useState(() => toText(value))
  const [shownValue, setShownValue] = useState(value)
  const [error, setError] = useState('')

  if (value !== shownValue) {
    setShownValue(value)
    if (value || parseTypedDate(text)) setText(toText(value))
    setError('')
  }

  const errorId = id ? `${id}-error` : undefined

  // Checks typed text; reports the date (or "") to the parent and returns an error message.
  function commitText(next, { final = false } = {}) {
    const parsed = parseTypedDate(next)

    if (!next.trim()) {
      setShownValue('')
      if (value) onChange('')
      return ''
    }

    if (!parsed) {
      setShownValue('')
      if (value) onChange('')
      return final ? 'Enter the date as DD-MM-YYYY, for example 20-12-2026.' : ''
    }

    if (min && parsed < min) {
      setShownValue('')
      if (value) onChange('')
      return `Choose today (${toText(min)}) or a later date.`
    }

    setShownValue(parsed)
    if (parsed !== value) onChange(parsed)
    return ''
  }

  function handleOpenChange(next) {
    // Each opening shows the chosen date's month (or the first allowed one).
    if (next) {
      setMonth(selected || minDate || new Date())
      // The calendar is about 360px tall: make room under the field first.
      makeRoomBelow(fieldRef.current, 370)
    }
    setOpen(next)
  }

  return (
    <Popover.Root open={open} onOpenChange={handleOpenChange}>
      <Popover.Anchor asChild>
        <span ref={fieldRef} className="ui-affix ui-affix--lead ui-affix--trail ui-date">
          <CalendarDays size={18} className="ui-affix__lead" aria-hidden="true" />
          <input
            id={id}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            className="ui-date__input"
            placeholder={placeholder}
            value={text}
            disabled={disabled}
            aria-label={ariaLabel}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errorId : undefined}
            maxLength={10}
            onChange={event => {
              const next = event.target.value
              setText(next)
              // A complete date is taken at once; mistakes are shown when the field is left.
              const message = commitText(next)
              setError(message)
            }}
            onBlur={() => setError(commitText(text, { final: true }))}
            onKeyDown={event => {
              if (event.key === 'ArrowDown' && event.altKey) {
                event.preventDefault()
                handleOpenChange(true)
              } else if (event.key === 'Enter') {
                const message = commitText(text, { final: true })
                setError(message)
                if (message) event.preventDefault()
              }
            }}
          />
          <Popover.Trigger asChild>
            <button
              type="button"
              className="ui-affix__btn"
              disabled={disabled}
              aria-label="Open calendar"
              aria-haspopup="dialog"
            >
              <CalendarDays size={18} aria-hidden="true" />
            </button>
          </Popover.Trigger>
        </span>
      </Popover.Anchor>

      {error && (
        <span className="field-error" id={errorId} role="alert">
          {error}
        </span>
      )}

      <Popover.Portal>
        <Popover.Content
          className="ui-pop ui-date__content"
          side="bottom"
          align="start"
          sideOffset={6}
          collisionPadding={collisionPadding()}
          aria-label="Choose a date"
        >
          <DayPicker
            mode="single"
            autoFocus
            weekStartsOn={1}
            selected={selected}
            month={month}
            onMonthChange={setMonth}
            startMonth={minDate}
            disabled={minDate ? { before: minDate } : undefined}
            onSelect={date => {
              if (!date) return
              const next = toValue(date)
              setText(toText(next))
              setShownValue(next)
              setError('')
              onChange(next)
              setOpen(false)
            }}
            components={{ Chevron: NavChevron }}
          />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
