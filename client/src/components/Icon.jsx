// Небольшой набор линейных значков, чтобы не тянуть библиотеку
const P={
 map:<><path d="M3 6 9 3l6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/></>,
 story:<><path d="M4 6a2 2 0 0 1 2-2h4l2 3h6a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/></>,
 mail:<><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></>,
 logs:<><path d="M5 4h14v16H5z"/><path d="M8 8h8M8 12h8M8 16h5"/></>,
 term:<><rect x="3" y="4" width="18" height="16" rx="2"/><path d="m7 9 3 3-3 3M13 15h4"/></>,
 web:<><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/></>,
 board:<><circle cx="12" cy="8" r="4"/><path d="M12 12v9"/></>,
 verdict:<><path d="M5 20h14M7 16h10v-2a5 5 0 0 0-3-4.5V7a2 2 0 1 0-4 0v2.5A5 5 0 0 0 7 14z"/></>,
 report:<><path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h7"/></>,
 note:<><path d="M6 3h11a2 2 0 0 1 2 2v16H8a2 2 0 0 1-2-2z"/><path d="M6 7H4M6 12H4M6 17H4M10 8h6"/></>,
 lamp:<><circle cx="9" cy="9" r="5"/><path d="m13 13 7 7"/></>,
 sun:<><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/></>,
 moon:<><path d="M20 14a8 8 0 1 1-10-10 6.5 6.5 0 0 0 10 10z"/></>,
 pin:<><circle cx="12" cy="8" r="4"/><path d="M12 12v9"/></>};
export default function Icon({n}){
 return <svg className="ic" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{P[n]}</svg>;
}
