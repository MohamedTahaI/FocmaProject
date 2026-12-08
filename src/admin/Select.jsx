import { useCallback, useEffect, useRef, useState } from 'react'
import { useLang } from '../i18n/LanguageContext.jsx'
import { createPortal } from 'react-dom'

/**
 * Dropdown that matches the dashboard styling.
 *
 * A native <select>'s option list is drawn by the operating system and cannot be
 * styled, so the list is rendered here instead. Keyboard behaviour is
 * implemented explicitly (arrows, Home/End, Enter, Escape, type-ahead) because
 * dropping the native element also drops what it gave for free.
 *
 * The list is rendered in a portal at fixed coordinates because several of its
 * callers sit inside scroll containers (the orders table sets overflow-x, which
 * clips an absolutely positioned child) and inside modals.
 *
 * options: [{ value, label }]
 */
function Select({ value, onChange, options, id, placeholder, disabled = false }) {
  const { t } = useLang()
  const [open, setOpen] = useState(false)
  const [highlight, setHighlight] = useState(0)
  const wrapRef = useRef(null)
  const listRef = useRef(null)
  const typedRef = useRef({ text: '', at: 0 })
  const [box, setBox] = useState(null)

  const index = options.findIndex((o) => String(o.value) === String(value))
  const selected = index >= 0 ? options[index] : null

  useEffect(() => {
    if (open) setHighlight(index >= 0 ? index : 0)
  }, [open, index])

  // Fixed coordinates for the portalled list, flipped above the field when
  // there is not enough room below it.
  const place = useCallback(() => {
    const el = wrapRef.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const height = Math.min(options.length * 40 + 10, Math.min(window.innerHeight * 0.6, 320))
    const below = window.innerHeight - r.bottom
    const flip = below < height + 12 && r.top > below
    setBox({
      left: r.left,
      width: r.width,
      top: flip ? undefined : r.bottom + 5,
      bottom: flip ? window.innerHeight - r.top + 5 : undefined,
      maxHeight: Math.max(120, (flip ? r.top : below) - 12),
    })
  }, [options.length])

  useEffect(() => {
    if (!open) return undefined
    place()
    const onDown = (e) => {
      if (!wrapRef.current?.contains(e.target) && !listRef.current?.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    window.addEventListener('resize', place)
    // Capture phase so scrolling of any ancestor container repositions the list.
    window.addEventListener('scroll', place, true)
    return () => {
      document.removeEventListener('mousedown', onDown)
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [open, place])

  // Keep the highlighted row in view when navigating a long list by keyboard.
  useEffect(() => {
    if (!open || !listRef.current) return
    listRef.current.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [open, highlight])

  const commit = (i) => {
    const option = options[i]
    if (!option) return
    onChange(option.value)
    setOpen(false)
  }

  const onKeyDown = (e) => {
    if (disabled) return

    if (!open) {
      if (['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(e.key)) { e.preventDefault(); setOpen(true) }
      return
    }

    switch (e.key) {
      case 'Escape': e.preventDefault(); setOpen(false); break
      case 'Enter': case ' ': e.preventDefault(); commit(highlight); break
      case 'ArrowDown': e.preventDefault(); setHighlight((h) => Math.min(h + 1, options.length - 1)); break
      case 'ArrowUp': e.preventDefault(); setHighlight((h) => Math.max(h - 1, 0)); break
      case 'Home': e.preventDefault(); setHighlight(0); break
      case 'End': e.preventDefault(); setHighlight(options.length - 1); break
      case 'Tab': setOpen(false); break
      default: {
        // Type-ahead: printable keys jump to the first matching label.
        if (e.key.length !== 1) break
        const now = Date.now()
        const state = typedRef.current
        state.text = now - state.at > 800 ? e.key : state.text + e.key
        state.at = now
        const found = options.findIndex((o) => o.label.toLowerCase().startsWith(state.text.toLowerCase()))
        if (found >= 0) setHighlight(found)
      }
    }
  }

  return (
    <div className={`admin-select${disabled ? ' is-disabled' : ''}`} ref={wrapRef}>
      <button
        type="button"
        id={id}
        className={`admin-select-field${open ? ' is-open' : ''}`}
        onClick={() => !disabled && setOpen((v) => !v)}
        onKeyDown={onKeyDown}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span className={selected ? '' : 'is-placeholder'}>{selected ? selected.label : (placeholder || t('common.select'))}</span>
        <span className="admin-select-caret fa-solid fa-chevron-down" aria-hidden="true"></span>
      </button>

      {open && box && createPortal((
        <ul
          className="admin-select-list"
          role="listbox"
          ref={listRef}
          tabIndex={-1}
          style={{ left: box.left, width: box.width, top: box.top, bottom: box.bottom, maxHeight: box.maxHeight }}
        >
          {options.map((o, i) => (
            <li key={String(o.value)}>
              <button
                type="button"
                role="option"
                aria-selected={i === index}
                data-active={i === highlight ? 'true' : 'false'}
                className={`admin-select-option${i === index ? ' is-selected' : ''}${i === highlight ? ' is-active' : ''}`}
                onMouseEnter={() => setHighlight(i)}
                onClick={() => commit(i)}
              >
                {o.label}
                {i === index && <span className="fa-solid fa-check" aria-hidden="true"></span>}
              </button>
            </li>
          ))}
        </ul>
      ), document.body)}
    </div>
  )
}

export default Select
