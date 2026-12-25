import React from 'react'

// Simple line icons, 24 x 24. They take the colour of the text around them.
const PATHS = {
  dashboard:<><path d="M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z"/></>,
  bell:<><path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/></>,
  bellOff:<><path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4M3 3l18 18"/></>,
  add:<><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></>,
  menu:<><path d="M7 3v7a2 2 0 0 0 4 0V3M9 12v9M9 3v6M17 21v-7M17 14c-2 0-3-2.200-3-5.500S15.500 3 17 3z"/></>,
  trash:<><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/></>,
  orders:<><path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/></>,
  delivery:<><path d="M2 6h12v10H2zM14 10h4l4 3v3h-8z"/><circle cx="7" cy="18" r="2"/><circle cx="17.500" cy="18" r="2"/></>,
  partner:<><circle cx="12" cy="7" r="3.500"/><path d="M8.500 6h8M5 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2M9.500 14l2.500 3 2.500-3"/></>,
  feedback:<><path d="M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900L12 16.900l-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z"/></>,
  users:<><circle cx="9" cy="8" r="3.500"/><path d="M2.500 20v-1a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v1M16 4.800a3.500 3.500 0 0 1 0 6.400M18 14.300a5 5 0 0 1 3.500 4.700v1"/></>,
  logout:<><path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/></>,
  upload:<><path d="M12 16V5M8 9l4-4 4 4M4 15v4h16v-4"/></>,
}

const Icon = ({name,size=22}) => (
  <svg width={size} height={size} viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.8' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
    {PATHS[name]}
  </svg>
)

export default Icon
