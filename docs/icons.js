// Hand-drawn interface symbols. All paths use a 24-unit viewBox.
const art = {
  play:'<path fill="currentColor" stroke="none" d="M5 4.4Q5 2 7.3 3.3L21 11q1.5 1 0 2L7.3 20.7Q5 22 5 19.6Z"/>',
  pause:'<path d="M8 5v14m8-14v14" stroke-width="4"/>',
  sound:'<path d="M3 9h4l5-5v16l-5-5H3zM16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14"/>',
  muted:'<path d="M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6"/>',
  restart:'<path d="M4 3v6h6M4 9a8.6 8.6 0 1 1-.1 6.5"/>',
  back:'<path d="M10 5l-7 7 7 7M4 12h17"/>',
  arrow:'<path d="M14 5l7 7-7 7M20 12H3"/>',
  external:'<path d="M6 18 18 6m-11 0h11v11"/>',
  gear:'<path d="M10 2h4l.9 3 1.8.8 3-.9 2 3.5-2.1 2.3v2.6l2.1 2.3-2 3.5-3-.9-1.8.8-.9 3h-4l-.9-3-1.8-.8-3 .9-2-3.5 2.1-2.3v-2.6L2.3 8.4l2-3.5 3 .9L9.1 5Z"/><circle cx="12" cy="12" r="3.2"/>',
  close:'<path d="M5 5l14 14M19 5 5 19"/>',
  full:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6"/>',
  shrink:'<path d="M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3"/>',
  clip:'<path d="M3 10v10h18V10zM3 10l-1-5 18-3 1 5zM6 5l4 3.8m3-5.6L17 8m-8 2-3 4m11-4-4 4M3 14h18"/>',
  clock:'<rect x="1.8" y="6.6" width="20.4" height="13" rx="3.5"/><path d="M8 3.5h8M6 20v1m12-1v1M7 10v6m5-6v6m5-6v6"/>',
  mug:'<path d="M6 6h15v10q0 5-5 5h-5q-5 0-5-5ZM6 9Q1 8 1 12t5 4M11 1l1 2m4-2 1 2"/>',
  bed:'<path d="M2 6v14m0-4h20v4m0-4v-2q0-4-4-4h-7v6M2 12h9M4 8.5h4"/>',
  feed:'<path d="M2 6h20v12H2zM6 6v5m4-5v3m4-3v5m4-5v3"/>',
  tilt:'<path d="M12 2v20M6 8l6-6 6 6M6 16l6 6 6-6"/>',
  brake:'<path d="M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
  pad:'<path d="M5 6q-2 0-3 6l-1 6q0 4 4 2l4-4h6l4 4q4 2 4-2l-1-6q-1-6-3-6zM5 11h4m-2-2v4m9-1v.2m3-3v.2"/>',
  keys:'<rect x="1" y="5" width="22" height="14" rx="2.5"/><path d="M5 9h.2m3.4 0h.2m3.4 0h.2m3.4 0h.2m3.3 0h.2M5 12.2h.2m3.4 0h.2m3.4 0h.2m3.4 0h.2m3.3 0h.2M8 15.5h8"/>',
  mouse:'<rect x="5" y="1.6" width="14" height="20.8" rx="7"/><path d="M12 5v4"/>',
  touch:'<path d="M6 14V5q1.5-3 3 0v7-3q2-3 4 0v4-3q2-2 4 0v3q2-3 4 0v3l-2 6H9L2 15q-1-4 4-1Z"/>',
  book:'<path d="M12 20Q7 17 2 19V4q5-2 10 1 5-3 10-1v15q-5-2-10 1V5"/>',
  check:'<path d="M4 13l5 5L21 5"/>',
  chevron:'<path d="m5 9 7 7 7-7"/>',
  fan:'<circle cx="12" cy="11" r="9"/><path d="M12 20v2M7 22h10M12 11Q6 3 12 3q5 1 0 8t6 5q3-4-6-5t-5 5q2 2 5-5"/>',
  source:'<path d="M7 6 1 12l6 6m10-12 6 6-6 6M14 3l-4 18"/>',
  sun:'<path d="M2 17h20M8 21h8M4 8l2 2m14-2-2 2m-6-7v3M6 17a6 6 0 0 1 12 0"/>',
  tape:'<path d="M3 19V8Q3 3 9 3t6 5v11ZM15 15h7v5M6 18h6"/><circle cx="9" cy="10" r="3"/>',
  timer:'<circle cx="12" cy="13" r="8.5"/><path d="M10 1h4M12 5V1m0 12V8m6-1 2-2"/>',
  star:'<path d="m12 2 2.5 6.8L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-3.2Z"/>',
}
export function icon(name) {
  return '<svg viewBox="0 0 24 24" focusable="false" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+art[name]+'</svg>'
}
export function symbols(root=document) {
  for(const el of root.querySelectorAll('[data-icon]'))el.innerHTML=icon(el.dataset.icon)
}
