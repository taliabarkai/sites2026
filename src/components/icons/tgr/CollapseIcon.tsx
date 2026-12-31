import React from 'react'
import type { IconProps } from '../Icon'

export function CollapseIcon({ size = 24, color = 'currentColor', className }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={{ color }}
    >
      <path d="M20 4L13.5 10.5M13.5 5V10.5H19M4 20L10.5 13.5M5 13.5H10.5V19" stroke="currentColor" strokeWidth="1"/>
    </svg>
  )
}
