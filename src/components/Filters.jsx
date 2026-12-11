import { CATEGORIES, getCategories } from '../lib/categories.js'
import { X, Check } from 'lucide-react'
import { SearchIcon } from './icons.jsx'

export function SearchBar({ value, onChange, placeholder = 'Search recipes or ingredients…' }) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-800">
        <SearchIcon className="h-5 w-5" />
      </span>
      <input
        className="input pl-11"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
      {value && (
        <button
          onClick={() => onChange('')}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-warm-soft hover:text-warm"
          aria-label="Clear search"
        >
          <X className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
        </button>
      )}
    </div>
  )
}

// Multi-select category filter. `selected` is an array; empty means "All".
export function CategoryFilter({ selected = [], onToggle, onClear }) {
  // Both states carry a border and a shadow so a chip always reads as a chip;
  // only the fill changes when you toggle it. Without them an unselected chip
  // is plain white on the eggshell page with no edge at all, which looks like
  // it was removed rather than deselected. Keeping the border on both states
  // also avoids a 1px reflow as chips toggle.
  const cls = (active) =>
    `whitespace-nowrap rounded-full border px-4 py-2 text-sm font-bold shadow-card transition active:scale-[.97] ${
      active
        ? 'border-peach-dark bg-peach text-warm'
        : 'border-warm/15 bg-white text-warm-soft hover:bg-eggshell'
    }`
  return (
    <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 py-1">
      <button onClick={onClear} className={cls(selected.length === 0)}>All</button>
      {CATEGORIES.map((c) => {
        const active = selected.includes(c)
        return (
          <button key={c} onClick={() => onToggle(c)} className={cls(active)}>
            <span className="inline-flex items-center gap-1">{active && <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />}{c}</span>
          </button>
        )
      })}
    </div>
  )
}

// True if a recipe matches the selected categories (empty selection = all).
export function matchesCategories(recipe, selected = []) {
  if (!selected.length) return true
  return getCategories(recipe).some((c) => selected.includes(c))
}

// Shared filtering helper: matches recipe by name OR ingredient name.
export function matchesQuery(recipe, q) {
  if (!q) return true
  const needle = q.toLowerCase()
  if (recipe.title?.toLowerCase().includes(needle)) return true
  return (recipe.ingredients || []).some((i) => i.name?.toLowerCase().includes(needle))
}
