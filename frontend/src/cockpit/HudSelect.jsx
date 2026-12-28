import React, {
  Children,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { createPortal } from 'react-dom'
import './hud-select.css'

export default function HudSelect({
  'aria-label': label,
  value,
  onChange,
  children,
}) {
  const choices = Children.toArray(children).map(({ props }) => ({
    text: Children.toArray(props.children).join(''),
    id: String(props.value ?? props.children),
  }))
  const selected = choices.findIndex((o) => o.id === String(value))
  const [cursor, setCursor] = useState(null)
  const open = cursor !== null
  const pop = useRef(null),
    trigger = useRef(null),
    id = useId(),
    typing = useRef({ text: '', at: 0 })
  const years = choices.some((o) => /^\d{4}$/.test(o.text))
  const prior = choices[0]?.id === 'previous'
  const columns = years ? Math.min(4, choices.length - Number(prior)) : 1
  const close = () => setCursor(null)
  const choose = (i) => {
    if (choices[i]) onChange({ target: { value: choices[i].id } })
    close()
    trigger.current?.focus({ preventScroll: true })
  }
  useLayoutEffect(() => {
    if (!open) return
    const box = pop.current,
      anchor = trigger.current
    function position() {
      const b = anchor.getBoundingClientRect()
      const above = b.top - 18,
        below = innerHeight - b.bottom - 18
      const up = below < box.scrollHeight && above > below
      box.style.maxHeight =
        Math.max(72, Math.min(370, up ? above : below)) + 'px'
      box.style.left =
        Math.max(
          10,
          Math.min(
            innerWidth - box.offsetWidth - 10,
            b.right - box.offsetWidth,
          ),
        ) + 'px'
      box.style.top = (up ? b.top - 8 - box.offsetHeight : b.bottom + 8) + 'px'
    }
    position()
    function outside(e) {
      if (!box.contains(e.target) && !anchor.contains(e.target)) close()
    }
    document.addEventListener('pointerdown', outside, true)
    document.addEventListener('scroll', outside, true)
    window.addEventListener('resize', position)
    window.addEventListener('hashchange', close)
    return () => {
      document.removeEventListener('pointerdown', outside, true)
      document.removeEventListener('scroll', outside, true)
      window.removeEventListener('resize', position)
      window.removeEventListener('hashchange', close)
    }
  }, [open])
  useLayoutEffect(() => {
    if (open)
      document
        .getElementById(id + '-' + cursor)
        ?.scrollIntoView({ block: 'nearest' })
  }, [cursor, open, id])
  function key(e) {
    if (e.key === 'Tab') {
      close()
      return
    }
    if (e.key === 'Escape') {
      close()
      return
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (open) choose(cursor)
      else setCursor(Math.max(0, selected))
      return
    }
    const last = choices.length - 1,
      i = cursor ?? Math.max(selected, 0)
    const moves = {
      Home: 0,
      End: last,
      ArrowLeft: i - 1,
      ArrowRight: i + 1,
      ArrowUp: i - columns,
      ArrowDown: prior && i === 0 ? 1 : i + columns,
    }
    if (Object.hasOwn(moves, e.key)) {
      e.preventDefault()
      setCursor(Math.min(last, Math.max(0, moves[e.key])))
    } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const t = Date.now()
      const prefix =
        (t - typing.current.at < 850 ? typing.current.text : '') +
        e.key.toLowerCase()
      typing.current = { text: prefix, at: t }
      const hit = choices.findIndex((o) =>
        o.text.toLowerCase().startsWith(prefix),
      )
      if (hit >= 0) setCursor(hit)
    }
  }
  return (
    <>
      <button
        type="button"
        className="hud-pick"
        ref={trigger}
        aria-label={label}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-activedescendant={open ? id + '-' + cursor : undefined}
        onClick={() => (open ? close() : setCursor(Math.max(selected, 0)))}
        onKeyDown={key}
        onBlur={close}
      >
        {choices[selected]?.text ?? '—'}
        <i aria-hidden="true" />
      </button>
      {open &&
        createPortal(
          <div
            className="hud-list"
            ref={pop}
            role="listbox"
            id={id}
            aria-label={label}
            onMouseDown={(e) => e.preventDefault()}
            style={{ '--cols': columns }}
          >
            <div className="hud-list-title" aria-hidden="true">
              {label}
            </div>
            {choices.map((o, i) => (
              <div
                key={o.id}
                role="option"
                id={id + '-' + i}
                aria-selected={selected === i}
                data-current={cursor === i}
                data-wide={o.id === 'previous'}
                onClick={() => choose(i)}
              >
                {o.text}
              </div>
            ))}
          </div>,
          document.body,
        )}
    </>
  )
}
