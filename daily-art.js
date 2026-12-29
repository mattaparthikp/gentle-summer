// Daily illustrations. The two spot drawings share a 240 × 190 viewBox.
window.dailyArt=(()=>{
  const repeat=(count,f)=>Array.from({length:count},(_,i)=>f(i)).join('');
  const ink='currentColor',paper='var(--linen)',clay='var(--clay)',sage='var(--sage)';
  const path=(d,fill='none',w=1.8)=>`<path d="${d}" fill="${fill}" stroke-width="${w}"/>`;
  const dot=(x,y,r,fill,w=0)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke-width="${w}"/>`;
  const at=(x,y,body,scale=1)=>`<g transform="translate(${x} ${y}) scale(${scale})">${body}</g>`;
  const birds=path('M0 0q6-1 10 4 1-6 9-9m6 14q4-1 7 3 1-4 6-6', 'none',1.7);
  const sun=(x,y,r)=>at(x,y,`<g class="dy-day">${dot(0,0,r,clay)}</g>
    <g class="dy-night">${path('M4-19A20 20 0 1 0 20 8Q-4 12 4-19M21-20l2 6 5 1-5 1-2 6-1-6-5-1 5-1Z','#ffdb96',0)}${dot(-26,-11,1.6,paper)}${dot(10,-7,1,paper)}</g>`);
  // A step-through town bike. The rim, spokes and axle share a centre.
  const wheel='<g class="dy-day"><circle r="37" stroke="#f1ecdd" stroke-width="6.7"/>'+dot(0,0,37,'none',4.2)+'<circle r="33.6" stroke="#284237" stroke-width="1"/></g>'+
    '<g class="dy-night">'+dot(0,0,37,'none',6)+'<circle r="35" stroke="#ffdfaa" stroke-width="2.6"/></g>'+
    `<g stroke="var(--mk-spokes,#587368)" opacity=".46">${repeat(8,i=>`<path transform="rotate(${22.5*i+5})" d="M0-33V33" stroke-width="1.1"/>`)}</g>`;
  const tube=d=>path(d,'none',6.1)+`<path d="${d}" stroke="var(--mk-frame,#db714e)" stroke-width="3.3"/>`;
  const bars='M147 60l-6-20 5-3q-11 1-14-6t-9-6h-11';
  const ride=
    at(61,123,wheel)+at(176,123,wheel)+
    '<g stroke="var(--mk-rack,#284237)">'+
    // Mudguards and the rear carrier.
    path('M21 114a41 41 0 0 1 71-18m47 9a41 41 0 0 1 72-4','none',2.3)+
    path('M30 78h58m-56 0 29 45','none',1.7)+
    path('M61 123l31-47 16 54Z','none',2.8)+
    path('M85 58l8 21','none',3.4)+
    '</g>'+
    tube('M108 130Q142 114 154 80M103 111Q133 99 148 63M92 77l16 53')+
    tube('M147 60l7 20')+
    tube('M154 80l12 34q2 6 10 9')+dot(176,123,3.1,'#ffde9e')+
    // Chain guard, cranks, leather saddle.
    path('M60 117l50 2a11 11 0 1 1-4 22l-47-12a6 6 0 0 1 1-12Z','var(--mk-guard,#f1ecdd)',2)+
    path('M66 121l29 2m-8 6 8 2','none',1.3)+dot(61,123,2.4,'#172634')+dot(108,130,7.4,'#d86133',1.8)+
    '<g stroke="var(--mk-crank,#284237)">'+path('M108 130l7 16m-6 0h13m-38-82h-7l-2-5','none',2.6)+'</g>'+
    path('M76 50q10 3 22 3 8 0 4 4l-19 1q-15 0-11-7Z','var(--mk-saddle,#c7613a)',2)+
    // Swept town bars, brake lever and cable.
    `<path d="${bars}" stroke="var(--mk-grip,#f1ecdd)" stroke-width="5.8"/>`+path(bars,'none',3.7)+
    path('M111 25h14','none',6.8)+
    path('M127 26q-1 6-13 8m15-7c13 12-3 26 22 39','none',1.65)+
    dot(146,37,2.4,'#ffcb88',1.7)+
    // Wire basket on a front rack, citrus, greens and a loaf.
    path('M154 76l41 1m-41-7 9 5','none',1.8)+
    path('M177 54l16-32q4-8 10-4 5 3 1 11l-15 29Z','#ffc05c',1.9)+
    path('M193 24l5 4m-9 3 5 4m-9 3 5 4','none',1.45)+
    path('M169 52q-16-12-17-26 15 5 17 26m3-2q-10-21 0-34 8 14 0 34m2-3q-1-15 12-21-1 14-12 21m18 1q14-17 25-12-6 11-25 12','var(--mk-greens,#49765a)',0)+
    dot(170,51,8,'var(--mk-apple,#dc5d3b)',1.6)+dot(185,50,9,'var(--mk-orange,#f1a542)',1.6)+
    path('M156 50q24 4 52-1l-7 26q-16 4-37 0Z','var(--mk-basket,#f6d097)',2.2)+
    path('M159 55q23 4 47-1m-45 8q22 4 43-1m-41 8q19 4 39-1M166 57l5 18m3-17 3 18m5-18v18m8-19-2 19m10-20-4 19','none',1.15);

  // The market shares one bicycle and shopfront across both themes.
  const market=()=>{
    const stripe=i=>i%2?'var(--mk-canvas,#fff3d9)':'var(--mk-awning,var(--mk-frame,#db714e))';
    const bulb='<circle class="dy-day" cy="6" r="2.5" stroke="#344c40" stroke-width="1.25" fill="#f2bc69"/>'+
      '<g class="dy-night">'+dot(0,6,9,'url(#dy-glow)')+dot(0,6,1.85,'#fff4b9')+'</g>';
    const crate=(x,y,color,shade)=>at(x,y,`
      <path fill="var(--mk-crate,#765237)" d="M0 0h37v19H0z"/>
      ${repeat(9,i=>at(4+(i%5)*7+(i<5?0:3),i<5?-2:-7,
        dot(0,0,4.5,shade)+dot(0,-1,4,color)+dot(-1,-2.6,.9,'#ffe6a2')))}
      <path fill="var(--mk-slats,#c99360)" d="M0 0h37v5H0zm0 7h37v5H0zm0 7h37v5H0z"/>
      <path fill="var(--mk-wood,#866040)" d="M0 0h37v2H0zm1 0h3v19H1zm32 0h3v19h-3z"/>
      <path fill="var(--mk-tag,#fff4d9)" d="M14-2l10-1 1 7-10 1z"/>
      <path stroke="#8d492c" d="M18 1h4"/>`);
    return `<svg class="dy-art dy-market" aria-hidden="true" viewBox="54 0 366 190" preserveAspectRatio="xMaxYMid" stroke-linecap="round" stroke-linejoin="round">
      <defs>
        <linearGradient id="dy-dusk" x2="0" y2="1">
          <stop stop-color="#353454"/><stop offset=".46" stop-color="#ca6661"/><stop offset=".8" stop-color="#ffaf64"/><stop offset="1" stop-color="#ffda91"/>
        </linearGradient>
        <linearGradient id="dy-window" x2="0" y2="1">
          <stop stop-color="#a7452d"/><stop offset=".38" stop-color="#ffb14c"/><stop offset="1" stop-color="#ffdf86"/>
        </linearGradient>
        <linearGradient id="dy-paving" x2="0" y2="1">
          <stop stop-color="#714449"/><stop offset="1" stop-color="#202736"/>
        </linearGradient>
        <radialGradient id="dy-glow"><stop stop-color="#ffcb65" stop-opacity=".89"/><stop offset="1" stop-color="#ff9b48" stop-opacity="0"/></radialGradient>
        <linearGradient id="dy-shade">
          <stop stop-color="var(--linen)"/><stop offset=".61" stop-color="var(--linen)" stop-opacity=".87"/><stop offset=".82" stop-color="var(--linen)" stop-opacity=".60"/><stop offset="1" stop-color="var(--linen)" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="dy-fade">
          <stop offset=".12" stop-color="#f1ecdd"/><stop offset="1" stop-color="#f1ecdd" stop-opacity="0"/>
        </linearGradient>
        <radialGradient id="dy-haze">
          <stop stop-color="#ffb549" stop-opacity=".85"/>
          <stop offset=".38" stop-color="#ffcb68" stop-opacity=".55"/>
          <stop offset=".68" stop-color="#ffcd87" stop-opacity=".27"/>
          <stop offset="1" stop-color="#ffcd87" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="dy-sunrise" x2="0" y2="1">
          <stop stop-color="#ffbf54"/><stop offset="1" stop-color="#ee693d"/>
        </linearGradient>
      </defs>
      <g stroke="none">
        <g class="dy-day">
          <g transform="translate(204 59)">
            <circle fill="url(#dy-haze)" r="62"/>
            <circle fill="url(#dy-sunrise)" r="14.5"/>
            <path d="M-38 2l27-2 7 1-9 1zM7 6l21-2 16 1-13 1z" fill="#fff5cb" opacity=".8"/>
          </g>
          <g stroke="#284237">${at(259,52,birds,.65)}</g>
          <!-- Soft rooftops and the lane behind the bicycle -->
          <path fill="#ebdac0" d="M107 82h82v6h13V81h9v6h15v5h28V79h17V63h9v9h29v40H150Z"/>
          <path fill="#d9dbca" d="M107 112V83h55V66h18v15h7v8h19v10h35v-4h20V82h22v-8h31v48h-207Z"/>
          <path fill="none" stroke="#95a291" stroke-width="1.1" d="M156 84h8V68h14v15h7v8h19v10h12m39-4h8V84h18m-9-4v-2m5 2v-2"/>
          <path fill="#f1ecdd" d="M107 122v-15h89v3h72v-8h47v54H142Z"/>
          <path stroke="#94a08c" fill="none" stroke-width="1" d="M154 107h42v3h14m-48 2h21m64-2h21v-8h38M150 153l69-2m-51 6h16m148-4h84"/>
          <path fill="#e4d8be" d="M331 148h89v12l-56 20h-58l39-17h-41z"/>
          <path stroke="#98a08a" fill="none" stroke-width="1.05" d="M158 173l52-1m-37 6 19-1m10 5 44-2m14 3 21-.5m15-6 44-1m-16 6h26m6-11 54-2m-20 8h39"/>
          <path d="M100 0h84v190h-84z" fill="url(#dy-fade)"/>
        </g>
        <g class="dy-night">
          <path fill="url(#dy-dusk)" d="M0 0h420v125H0z"/>
          <circle fill="url(#dy-glow)" cx="226" cy="67" r="82"/>
          <path fill="#fff0bb" d="M228 47a18 18 0 1 0 15 23 19 19 0 0 1-15-23"/>
          <path fill="#ffe1a4" opacity=".46" d="M247 69l45-5 17 4zm-89 4 29-4 16 4zm40 9 31-3 11 2z"/>
          <g fill="#ffe7ab">${[[86,23],[122,36],[191,46],[207,16],[215,48],[251,12],[281,34],[280,17],[303,23],[160,8]].map(([x,y],i)=>dot(x,y,i%3?.7:1.2,'#fff0c1')).join('')}</g>
          <g stroke="#532e3f">${at(259,52,birds,.6)}</g>
          <!-- Terraces and the lane at sunset -->
          <path fill="#ad5b50" d="M85 80h81V62h19v23h18v-5h6v10h12v5h30V82h18v-7h16v-6h24v50H85z"/>
          <path fill="#653b49" d="M118 53h49v18h17v11h13v8h22v9h46V87h9V72h20v13h21v35H118z"/>
          <path fill="#ffb568" d="M180 76h-3v4h3zm23 18h5v3h-5zm77-18h4v6h-4zm7 0h4v6h-4z"/>
          <path fill="#29303e" d="M0 54h133v15h18V57h8V47h19v10h6v39h23v7h34v8h21V96h25V83h32v70H0z"/>
          <path fill="#ffc37a" d="M158 62h5v7h-5zm10 0h5v7h-5zm124 25h5v7h-5z"/>
          <path fill="#162634" d="M0 114h343v40H0z"/>
          <path fill="url(#dy-paving)" d="M0 148h420v42H0z"/>
          <path fill="#f18c48" opacity=".37" d="M350 148h58l-50 42h-83zm68 4 2 34h-39z"/>
          <path fill="#ffbe68" opacity=".55" d="M308 159h51l-6 2h-49zm54 6h36l-3 2h-36zm-60 14h27l-4 2h-30zm46 3h20l-3 2h-20z"/>
          <path fill="#192231" d="M0 174h245l-3 3H0zm335-3h85v3h-89zm-95 13h56l-5 2h-57z"/>
        </g>
        <!-- Glazed shopfront and a scalloped canvas awning -->
        <path fill="var(--mk-shop,#345345)" d="M311 0h109v151H311z"/>
        <path fill="var(--mk-panel,#577764)" d="M314 3h106v13H314zm0 58h9v81h-9z"/>
        <path fill="var(--mk-trim,#dcb67a)" d="M311 14h109v3H311zm3 48h2v77h-2z"/>
        <path fill="var(--mk-glass,#f9e2b3)" d="M328 56h92v72h-92z"/>
        <path fill="var(--mk-glint,#fff4d6)" d="M339 61h16l-27 39V77zm24 0h6l-41 59v-8zm43 0h14l-34 54h-18z"/>
        <path fill="var(--mk-sill,#365747)" d="M328 90h92v4h-92zm12-30h4v53h-4zm39 0h5v54h-5z"/>
        ${[362,404].map(x=>at(x,62,`<path fill="var(--mk-lamp,#284237)" d="M-1 0h2v10q6 1 8 8H-9q2-7 8-8"/><circle cy="19" r="4" fill="#fff2ae"/>`)).join('')}
        <path fill="var(--mk-valance,#694535)" d="M298 51h122v13H311z"/>
        ${repeat(8,i=>at(298+i*17,0,`<path stroke="var(--mk-seam,#544b37)" stroke-width=".65" fill="${stripe(i)}" d="M0 50l14-30h17L17 50v4a8.5 8.5 0 0 1-17 0z"/><path fill="#582532" opacity="var(--mk-fold,.13)" d="M0 50h17v4a8.5 8.5 0 0 1-17 0z"/>`))}
        <path fill="var(--mk-border-gold,#f6d9a1)" d="M311 18h109v3H311z"/>
        <!-- Produce and hand-written price cards -->
        ${crate(346,111,'var(--mk-citrus,#ef8642)','var(--mk-citrus-base,#b55e3b)')}
        ${crate(384,111,'var(--mk-pear,#a5b469)','var(--mk-pear-base,#597d52)')}
        ${crate(338,138,'var(--mk-lemon,#f3bd56)','var(--mk-lemon-base,#c68944)')}
        ${crate(376,138,'var(--mk-tomato,#dd6841)','var(--mk-tomato-base,#a64630)')}
        <path fill="var(--mk-leaves,#284237)" d="M401 102q-16-16-9-24 11 5 11 21-1-24 13-29 4 16-9 30 6-16 17-15v14zM412 145q-12-6-11-16 9 3 12 10-7-21 0-23 6 5 5 16l6-12v25z"/>
        <path fill="var(--mk-pot,#cd6546)" d="M405 142h19v21h-15z"/>
        <!-- A strand of lights between the houses -->
        <path d="M131-8Q219 64 314 3" stroke="var(--mk-cord,#284237)" stroke-width="var(--mk-cord-width,1.25)" fill="none"/>
        ${repeat(7,i=>{
          const t=(i+1)/8;
          const x=131+176*t+7*t*t,y=-8+144*t-133*t*t;
          return at(x,y,'<path d="M-1 0h2v5h-2z" fill="var(--mk-cord,#284237)"/>'+bulb);
        })}

        <path class="dy-night" d="M-12 0h222v190H-12z" fill="url(#dy-shade)"/>
        <ellipse class="dy-night" cx="260" cy="173" rx="86" ry="3.8" fill="#101d2a"/>
        <ellipse class="dy-day" cx="260" cy="173" rx="84" ry="2.2" fill="#284237" opacity=".2"/>
      </g>
      <g stroke="var(--mk-bike,#284237)" fill="none">${at(169,54,ride,.737)}</g>
    </svg>`;
  };


  const tree=path('M0 0v-15M-1-8C-10-15-4-46 0-54Q11-10-1-8Z',ink,1.4);
  const house=(w,h)=>path(`M0 0v-${h}l${w/2}-12 ${w/2} 12V0Z`,paper)+
    path(`M-4 ${2-h}l${w/2+4}-16 ${w/2+4} 16-3 2-${w/2+1}-12-${w/2+1} 12Z`,clay,1.6)+
    repeat(3,i=>path(`M${w/2+(i-1)*8} ${6-h}v5`,'none',3));
  const village=()=>sun(70,59,26)+at(32,25,birds,.9)+
    path('M0 113Q24 94 45 95C93 96 93 65 143 69Q183 82 214 47L254 36V158H0Z',sage,0)+
    path('M3 115q25-17 61-17t57-20m44 2q24 0 47-16l31-13M11 125q14-9 33-11M204 70l34-11','none',1.1)+
    at(201,124,tree,1.26)+at(220,114,tree,.8)+at(64,136,tree,.9)+at(51,139,tree,.65)+
    path('M104 152l3-89h54l5 87Z',paper,2.2)+path('M150 72h10l5 76h-15Z',sage,0)+
    path('M101 68v-6h64v6zM116 60V45h36v15M134 22v-11l15 3-15 4',paper,2)+
    path('M105 59q23-11 29-37 7 22 29 37Z',clay,2.2)+
    path('M125 58q8-12 9-29m10 29-9-29M107 116l55-1m-55-4 54-1M118 144v-16q4-9 8 0v15m9-1v-14q4-9 8 0v16','none',2)+
    dot(133,89,19,paper,2)+repeat(12,i=>`<path transform="rotate(${30*i} 133 89)" stroke-width="1.6" d="M133 73v2"/>`)+
    '<path class="dy-hour" d="M133 89V80" stroke-width="3"/><path class="dy-minute" d="M133 89V76" stroke-width="2"/>'+dot(133,89,2.4,clay)+
    at(70,150,house(42,31))+at(158,155,house(44,27))+at(193,143,house(51,24))+
    path('M-4 164Q31 124 91 142T251 120v70H-4Z',sage,1.6)+
    path('M0 168q62-40 137-3t108 4v24H0',paper,0)+
    path('M5 164q45-29 113-7 65 22 138-21M35 165q18-9 38-6m-19 8 30-3m79-5q37-2 80-27M67 172q54-16 102 19','none',1.35)+
    at(193,181,tree,1.4)+at(212,184,tree,1.1)+at(222,182,tree,.86)+at(39,157,tree,.45)+at(164,32,birds,.73);
  // The bookmark. A tabby has claimed the top journal for its afternoon nap.
  const star=path('M0-8Q0 0 6 0 0 0 0 8 0 0-6 0 0 0 0-8Z',ink,1);
  const nap=()=>{
    const fur='#ef9562',stripe='#ae492c',cream='#fff1d1',pen='#303d33';
    return path('M22 158h191m-165 6 34-.3m62 3h47m-99 3h22','none',1.3)+
      at(54,46,star,.9)+at(38,63,star,.53)+at(198,38,star,1.1)+at(180,24,star,.52)+
      // Lower book opens to the right. The upper binding faces the other way.
      path('M197 129H57c-18 0-18 28-1 28h141v-5q-6-7 0-18Z',sage,2.5)+
      path('M196 134H59q-9 0-9 9t10 9h136q-5-9 0-18Z',paper,1.8)+
      path('M56 140h22m-18 6h56m24-7h47m-27 7h23','none',1.25)+
      path('M35 101h150c17 0 17 27 0 27H35v-4q5-8 0-19Z',ink,2.2)+
      path('M36 105h144q11 0 11 9t-11 10H36q4-9 0-19Z',paper,1.8)+
      path('M44 111h53m-30 7h45m19-8h45m-49 8h25','none',1.15)+
      path('M60 115h13l-2 26-6-5-7 5Z',clay,1.7)+
      `<g stroke="${pen}">`+
      // Curved back, hind leg and a striped tail over the edge.
      path('M86 91C98 54 119 39 151 41c32 2 49 26 43 51-2 9-15 11-33 10l-69-1Z',fur,2.5)+
      path('M139 43q4 13 14 16-5-8-5-16m7 1q4 10 12 12l-5-11',stripe,0)+
      path('M141 91c-2-15 9-22 18-23M136 98q-4-7 4-9l12-2', 'none',1.9)+
      path('M165 82c18-2 27 5 29 20 3 20-7 38 5 41 6 2 11-4 14-10 3-6 12-4 11 3-2 17-23 28-37 17-19-14-2-46-15-50q-12-3-29-2',fur,2.5)+
      path('M177 107q10 3 16-2v7q-10 5-16 0m0 8q8 5 15 1v6q-9 5-15-1m2 14q6 1 13-5l2 6q-3 6-12 6m17-2q7 1 10-4l5 8q-4 5-11 6',stripe,0)+
      // Folded paws and relaxed face.
      path('M85 93q-14-12-26-2c-6 6-4 13 5 13h28m18-11q23-12 30 0 6 11-7 11h-25',cream,2.2)+
      path('M64 98q-2 2-1 5m7-5q-2 2-1 5m59-6q2 2 1 6m6-6q2 2 1 6','none',1.4)+
      path('M69 79q1-7 6-12l-2-20q0-5 5-2l17 11q11-2 21 3l15-10q5-3 4 3l-4 23c3 19-15 28-34 28-16 0-31-10-28-24Z',fur,2.5)+
      path('M78 52l11 7-9 5Zm43 11 9-7-3 13ZM95 57l4 12 2-12m4 0 2 10 4-9M71 75l10 4-11 1m0 5 9-1-7 5m59-10-9 2 8 3',stripe,0)+
      path('M80 96q-1-8 8-9c5 0 7-6 11-6s7 6 12 6q10 2 7 10-18 11-38-1Z',cream,0)+
      path('M82 78q5 6 10 0m15 1q5 6 10 0','none',2.4)+
      path('M96 87h6l-3 3Z',pen,1.4)+path('M99 90q-2 5-6 2m6-2q2 5 6 2M77 85l-15-3m15 7-16 2m58-3 17-3m-17 7 15 3','none',1.5)+
      '</g>';
  };

  return tab=>tab==='lists'?market():`<svg class="dy-art" aria-hidden="true" viewBox="0 0 240 190" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${({reminders:village,notes:nap})[tab]()}</svg>`;
})();
