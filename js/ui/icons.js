// Simple flat icons, 24 × 24, drawn with the colours of the page.
const P = {
  vlada: '<path d="M3 10 12 4l9 6v1H3zM5 12h2v6H5zm4 0h2v6H9zm4 0h2v6h-2zm4 0h2v6h-2zM3 19h18v2H3z"/>',
  sabor: '<path d="M12 6a9 9 0 0 0-9 9v3h4v-3a5 5 0 0 1 10 0v3h4v-3a9 9 0 0 0-9-9zM9.500 15a2.500 2.500 0 0 1 5 0v3h-5z"/>',
  proracun: '<path d="M4 19h16v2H4zM5 12h3v6H5zm5.500-4h3v10h-3zM16 4h3v14h-3z"/>',
  stranka: '<path d="M8 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zm8.500 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM1.500 20c0-4 2.700-7 6.500-7s6.500 3 6.500 7zm14.500 0c0-2.600-.8-4.800-2.200-6.300.8-.4 1.700-.7 2.700-.7 3.300 0 6 2.800 6 7z"/>',
  mediji: '<path d="M3 5h14v14H5a2 2 0 0 1-2-2zm15 4h3v8a2 2 0 0 1-3 1.700zM5.500 7.500v4h5v-4zm6.500 0V9h3V7.500zm0 2.700v1.300h3v-1.300zM5.500 13v1.300H15V13zm0 2.700V17H15v-1.300z" fill-rule="evenodd"/>',
  izbori: '<path d="M9 3h6l1 6H8zM4 10h16l1 10H3zm4 2v1.800h8V12z" fill-rule="evenodd"/>',
  vanjska: '<path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 2c1 1 1.800 2.800 2 5h-4c.2-2.200 1-4 2-5zM8 10H5.300A7 7 0 0 1 8.800 5.800 12 12 0 0 0 8 10zm8 0a12 12 0 0 0-.8-4.200A7 7 0 0 1 18.700 10zm-6 2h4a10 10 0 0 1-2 7 10 10 0 0 1-2-7zm-2 0a13 13 0 0 0 .8 6.200A7 7 0 0 1 5 12zm8 0h3a7 7 0 0 1-3.800 6.200A13 13 0 0 0 16 12z" fill-rule="evenodd"/>',
  drustvo: '<path d="M3 12 12 4l9 8h-2v9H5v-9zm7 9h4v-6h-4z" fill-rule="evenodd"/>',
  ciljevi: '<path d="M6 3h2v18H6zM9 4h10l-3 4 3 4H9z"/>',
  teme: '<path d="M3 4h18v12H10l-5 5v-5H3zm4 4v2h10V8zm0 3.500v2h7v-2z" fill-rule="evenodd"/>',
  teren: '<path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 4.500a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5z" fill-rule="evenodd"/>',
  dogadjaji: '<path d="M7 2h2v3h6V2h2v3h4v16H3V5h4zm-2 8v9h14v-9z" fill-rule="evenodd"/>',
  prljavi: '<path d="M8 4h8l1.500 6H21v2.500H3V10h3.500zM7.500 14a3 3 0 1 0 3 3h3a3 3 0 1 0 3-3 3 3 0 0 0-2.600 1.500h-3.800A3 3 0 0 0 7.500 14z"/>',
  potezi: '<path d="M10 2h4v3h-1.200v2.200A6 6 0 0 1 18 13c0 2-1 3.500-2 4.500V19H8v-1.500c-1-1-2-2.500-2-4.500a6 6 0 0 1 5.200-5.800V5H10zM5 20h14v2H5z"/>',
  program: '<path d="M5 2h10l4 4v16H5zm3 7v1.800h8V9zm0 4v1.800h8V13zm0 4v1.800h5V17z" fill-rule="evenodd"/>',
  debata: '<path d="M9 3h6v8a3 3 0 0 1-6 0zM6 10h2v1a4 4 0 0 0 8 0v-1h2v1a6 6 0 0 1-5 5.900V20h3v2H8v-2h3v-3.100A6 6 0 0 1 6 11z"/>',
  eurostat: '<path d="M3 19h18v2H3zM4 15l5-6 4 3 6-8 1.600 1.200L13.500 15 9.300 12 5.600 16.300z"/>',
  protivnik: '<path d="M12 2 2 20h20zm-1 7h2v6h-2zm0 7.500h2V18.500h-2z" fill-rule="evenodd"/>',
  kraj: '<path d="M6 2h12v2l-4.500 8L18 20v2H6v-2l4.500-8L6 4z"/>',
  rok: '<path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm1 9.600-4 2.300-1-1.700 3-1.800V7h2z" fill-rule="evenodd"/>',
};
export const icon = (name, cls = '') => `<svg class="ikona ${cls}" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">${P[name] || ''}</svg>`;
export const iconNames = Object.keys(P);
