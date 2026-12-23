// Three small, offline travel posters. The landscape fills the bottom edge of a ticket.
window.travelPrint=function(cover){
  const pine=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})" fill="#153f3d">
    <path d="M0-66 -11-38 -6-40 -16-23 -9-25 -20-7 -2-10 -2 0H2V-9L20-7 9-26 15-23 7-42 11-39Z"/>
    <path stroke="#94b3a0" stroke-width="1.5" d="M0-52v41m0-19-6 5m6-12 4-4m-4 21 10 6"/></g>`;
  const palm=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})" fill="#123f40">
    <path d="M0 0Q8-46-15-84 11-53 7 0M-15-84q-32-5-37 26 15-20 37-26-23 7-19 32 7-21 19-32 20 3 33 25-2-23-33-25 25-12 48 2-14-22-48-2 8-21 24-24-19-2-24 24-16-22-42-7 22-5 42 7Z"/></g>`;
  const rail=`<path fill="#8da795" d="M0 118 62 61 89 77 150 14 210 80 259 41 320 99V180H0Z"/>
    <path fill="#fff7e5" d="m89 77 61-63 60 66-47-34 16 28-29-37-20 24 3-14ZM37 84l25-23 27 16-23-7-6 7-3-6z"/>
    <path fill="#437775" d="m66 113 52-42 14 10 18-44 23 53 42-29 28 35 77-34v118H0Z"/>
    <path fill="#b1bf8b" d="M0 84q64 8 153 56l167-49v89H0Z"/>
    <path fill="#255958" d="M0 121q120 53 178 11t142-41v89H0Z"/>
    <path d="M0 174q116-37 140-25t86 31h-36q-37-28-56-26L34 180Z" fill="#a6d5c9"/>
    <path fill="#133f40" d="M0 108H320v11H0Z"/>
    <g fill="#d67843">${Array.from({length:6},(_,i)=>`<path transform="translate(${i*53})" d="M0 163V115H53V163H48V142a21 21 0 0 0-42 0v21Z"/>`).join('')}</g>
    <path stroke="#fad58f" stroke-width="2" d="M0 116h320M0 111h320"/>
    <g stroke="#173e3d" stroke-width="2">${[45,94,143,192].map(x=>`<g transform="translate(${x} 90)">
      <path fill="#ec6030" d="M0 1H47V18H0Z"/><path fill="#fff5cf" d="M2 3H45V12H2Z"/>
      <path d="M12 4v8m11-8v8m10-8v8M0 0h47"/></g>`).join('')}
      <path fill="#ed6334" d="M242 91h17l19 14v3h-36z"/><path fill="#fff6da" d="M245 93h12l10 8h-22Z"/></g>
    <path d="M0 126Q70 122 146 180H0Zm320 3q-60 17-91 51h91Z" fill="#133f40"/>
    ${pine(21,158,1.5)}${pine(49,160,1)}${pine(75,177,.8)}${pine(312,179,1.95)}${pine(288,162,1.05)}
    <path d="M0 148q66 2 105 32H0m320-29q-32 4-64 29h64" fill="#78976a"/>`;
  const city=`<path fill="#d9a36c" d="M0 135V70h38v36h24V84h34v60h113V68h35v40h25V80h40v39h11v61H0Z"/>
    <g fill="#f5cc87" stroke="#593e36" stroke-width="2">
      <path d="M67 166v-65h178v65ZM88 101V89h135v12Z"/>
      ${[91,222].map(x=>`<g transform="translate(${x} 48)"><path d="M-9 93V22H9V93M-14 22H14L0 0Z" fill="#db673f"/><path d="M-11 30H11M-11 43H11M0 0V-8"/></g>`).join('')}
      <path d="M126 91V70h61v21Z"/><path d="M122 71c-3-29 28-25 34-47 6 22 37 18 35 47Z" fill="#d35a39"/>
      <path d="M156 24V12m-6 68h12m-40-8h69m-87 39h105"/>
      <path fill="#955145" d="M135 154v-26q20-27 41 0v26Z"/>
      ${[74,97,119,192,214,235].map(x=>`<path fill="#593e36" d="M${x} 138v-17q4-7 8 0v17Z"/>`).join('')}</g>
    <path fill="#27655e" d="M0 136q112 27 320-3v47H0Z"/>
    <path fill="#ffdc98" d="M120 180l35-36h5l29 36Z"/>
    ${palm(272,155,1.1)}${palm(55,164,1)}${palm(308,176,.8)}`;
  const coast=`<path fill="#8fb3a0" d="M0 69q45 3 97 37l81-12 51-20 91-4v47H0Z"/>
    <path fill="#36888e" d="M0 103h320v77H0Z"/>
    <path stroke="#ecdb97" stroke-width="3" d="M85 110h59m-39 8h28m-40 10h38m-19 9h7m86-25h48m-59 21h80M8 120h49"/>
    <path fill="#153f3d" d="M150 122h61l-9 9h-45Z"/><path fill="#fff4d9" d="M181 68v51h-28Z"/><path fill="#df6435" d="M185 82v37h20Z"/>
    <path fill="#fae0aa" d="M0 120q213 60 320 8v52H0Z"/>
    <path fill="#7d9d6a" d="M0 126q65 13 118 54H0m320-69q-67 18-102 69h102Z"/>
    ${palm(63,165,1.27)}${palm(25,164,.8)}${palm(291,153,1.25)}${palm(248,170,.79)}`;
  return `<svg class="tr-print" viewBox="0 0 320 180" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <rect width="320" height="180" fill="${cover==='Coast'?'#c7e3da':cover==='City'?'#f5d5b5':'#f9e7c6'}"/>
    <circle cx="${cover==='Rail'?202:111}" cy="64" r="45" fill="#ed7038"/>
    <path stroke="#fff4d9" stroke-width="3" d="M34 42h65m-43-6h27m101 22h84m-24-7h43m-131 19h16"/>
    <path fill="none" stroke="#244847" stroke-width="2" d="M59 27q8-1 12 5 1-7 10-10m-2 20q6-1 10 4 2-7 8-8m178-8q7 0 10 6 3-6 10-7"/>
    ${cover==='City'?city:cover==='Coast'?coast:rail}
    <path fill="#113b3c" d="M0 149q36 7 83 31H0m320-27q-31 0-75 27h75Z"/>
  </svg>`;
};
