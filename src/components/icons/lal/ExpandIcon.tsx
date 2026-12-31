import React from 'react'
import type { IconProps } from '../Icon'

export function ExpandIcon({ size = 24, color = 'currentColor', className }: IconProps) {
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
      <path d="M13.5 10.5L20 4M14.5 4H20V9.5M10.5 13.5L4 20M4 14.5V20H9.5" stroke="currentColor" strokeWidth="1"/>
    </svg>
  )
}
