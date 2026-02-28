// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState } from 'react'

interface ColorPickerProps {
  label: string
  value: string
  onChange: (hex: string) => void
}

export function ColorPicker({ label, value, onChange }: ColorPickerProps) {
  const [textValue, setTextValue] = useState(value)

  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value
    setTextValue(v)
    if (/^#[0-9a-fA-F]{6}$/.test(v)) {
      onChange(v)
    }
  }

  const handleColorInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value
    onChange(v)
    setTextValue(v)
  }

  // Keep text in sync when value changes externally (e.g. reset)
  if (value !== textValue && /^#[0-9a-fA-F]{6}$/.test(value) && value !== textValue) {
    setTextValue(value)
  }

  return (
    <div className="flex items-center gap-3">
      <label className="text-sm font-medium text-gray-700 w-28 shrink-0">{label}</label>
      <div className="relative">
        <input
          type="color"
          value={value}
          onChange={handleColorInput}
          className="w-10 h-10 rounded-lg border border-gray-200 cursor-pointer p-0.5 bg-white"
        />
      </div>
      <input
        type="text"
        value={textValue}
        onChange={handleTextChange}
        maxLength={7}
        placeholder="#000000"
        className="w-24 px-2 py-1.5 border border-gray-200 rounded-lg text-sm font-mono
                   focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
      />
    </div>
  )
}
