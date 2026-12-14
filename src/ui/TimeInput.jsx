import { useState } from 'react'
import { Clock } from 'lucide-react'
import { parseTypedTime } from './parseTyped'
import './ui.css'

/**
 * A text field for typing an appointment time. `slots` are the bookable times ("9:00 AM" …);
 * `booked` are taken. A typed time that is a free slot is reported with onChange(slot); anything
 * else reports "" and explains why under the field. `value` is the chosen slot, so picking a
 * slot button elsewhere fills this field too.
 */
export default function TimeInput({
  id,
  value,
  onChange,
  slots,
  booked = [],
  disabled = false,
  placeholder = 'Type a time, e.g. 10:00 AM',
}) {
  const [text, setText] = useState(value || '')
  const [shownValue, setShownValue] = useState(value)
  const [error, setError] = useState('')

  if (value !== shownValue) {
    setShownValue(value)
    if (value || parseTypedTime(text)) setText(value || '')
    setError('')
  }

  const errorId = id ? `${id}-error` : undefined
  const first = slots[0]
  const last = slots[slots.length - 1]

  function check(next, { final = false } = {}) {
    if (!next.trim()) {
      setShownValue('')
      if (value) onChange('')
      return ''
    }

    const time = parseTypedTime(next)
    let message = ''

    if (!time) {
      message = final ? 'Type a time like 10:00 AM or 2 pm.' : ''
    } else if (!slots.includes(time)) {
      message = `${time} is not an appointment time. Visits start on the hour, from ${first} to ${last}.`
    } else if (booked.includes(time)) {
      message = `${time} is already booked with this doctor. Please choose another time.`
    }

    if (message || !time) {
      setShownValue('')
      if (value) onChange('')
      return message
    }

    setShownValue(time)
    if (time !== value) onChange(time)
    return ''
  }

  return (
    <span className="ui-time">
      <span className="ui-affix ui-affix--lead">
        <Clock size={18} className="ui-affix__lead" aria-hidden="true" />
        <input
          id={id}
          type="text"
          autoComplete="off"
          placeholder={placeholder}
          value={text}
          disabled={disabled}
          maxLength={12}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          onChange={event => {
            const next = event.target.value
            setText(next)
            // Only a complete time ("10:00 AM", "2 pm", "14:00") is checked while typing.
            const complete = /(\d[:.]\d{2}|[ap]\.?m?\.?)\s*$/i.test(next.trim())
            setError(complete ? check(next) : '')
            if (!complete && value) {
              setShownValue('')
              onChange('')
            }
          }}
          onBlur={() => {
            const message = check(text, { final: true })
            setError(message)
            const time = parseTypedTime(text)
            if (!message && time) setText(time)
          }}
          onKeyDown={event => {
            if (event.key === 'Enter') {
              const message = check(text, { final: true })
              setError(message)
              if (message) event.preventDefault()
            }
          }}
        />
      </span>
      {error && (
        <span className="field-error" id={errorId} role="alert">
          {error}
        </span>
      )}
    </span>
  )
}
