const paths = {
  heart:'<path d="M12 21C-9 7 6-2 12 7C18-2 33 7 12 21Z" fill="currentColor"/>',
  infinity:'<path d="M12 12C7-1-3 12 4 16Q8 19 12 12C17-1 27 12 20 16Q16 19 12 12Z" stroke-width="2.8"/>',
  cup:'<path d="M6 3h12v5a6 6 0 0 1-12 0ZM6 5H2q0 6 5 6m11-6h4q0 6-5 6M12 15v5m-5 1h10"/>',
  idea:'<path d="M9 18v-2a7 7 0 1 1 6 0v2Zm1 3h4"/>',
  back:'<path d="M15 5l-7 7 7 7"/>',
  pause:'<path d="M8 6v12M16 6v12" stroke-width="4"/>',
  home:'<path d="M3 10l9-7 9 7v10h-6v-7H9v7H3Z"/>',
  history:'<rect x="3" y="5" width="18" height="16" rx="4"/><path d="M3 11h18M8 3v4m8-4v4"/>',
  profile:'<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 6 0 0 1 16 0v2Z"/>',
  check:'<path d="M4 13l5 5L20 6" stroke-width="4"/>',
  play:'<path d="M7 4l12 8-12 8Z" fill="currentColor"/>',
  undo:'<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>',
  sound:'<path d="M2 9h4l5-5v16l-5-5H2ZM15 9q3 3 0 6M18 5q7 7 0 14"/>',
  mute:'<path d="M2 9h4l5-5v16l-5-5H2ZM16 10l5 5m-5 0 5-5"/>',
  help:'<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 1 1 4 2.8q-1 .4-1 2M12 17h.01"/>',
  sun:'<circle cx="12" cy="12" r="5" fill="currentColor"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4.2 4.2l1.4 1.4m12.8 12.8 1.4 1.4M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"/>',
  flame:'<path d="M11 1c3 6-2 6-3 11-2-1-2-3-2-4-7 10 2 15 6 15s12-5 7-15c0 2-1 3-2 4C18 6 14 3 11 1Z" fill="#ff5b00" stroke="none"/><path d="M12 10c1 4-5 6-3 10 2 4 9 0 6-5l-1 2q1-4-2-7" fill="#ffca17" stroke="none"/>',
  star:'<path d="M12 2l3.1 6.3L22 9.4l-5 4.9 1.2 6.9-6.2-3.3-6.2 3.3L7 14.3 2 9.4l6.9-1.1Z" fill="currentColor"/>',
  arrow:'<path d="M3 12h18l-5-5m5 5-5 5"/>'
};
export const icon = name => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">'+paths[name]+'</svg>';
