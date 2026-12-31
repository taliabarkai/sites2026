import React from 'react'
import type { IconProps } from '../Icon'

export function PaintbrushIcon({ size = 24, color = 'currentColor', className }: IconProps) {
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
      <path d="M20.5 3.5C21.2 4.2 20.5 5.7 19.3 6.9L12.9 12.5L11.5 11.1L17.1 4.7C18.3 3.5 19.8 2.8 20.5 3.5Z M12.4 13L11 11.6L8.3 13.9L10.1 15.7L12.4 13Z M7.9 14.4C6.3 14 4.9 15.2 4.9 16.9C4.9 18 4 18.8 3 19.2C4.6 20.2 7.3 20.2 8.9 18.8C9.8 18 10.1 16.9 9.6 16.1L7.9 14.4Z" fill="currentColor"/>
    </svg>
  )
}
