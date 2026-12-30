const paths={
  sword:'M3 21l5-5m-3-3 6 6M7 15 19 3h2v3L10 17m3-12-2-2H8l6 6m2 5 5 6-1 1-6-5m-1 3 6-6',
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16',
  infinity:'M12 12C9 8 8 7 6 7a5 5 0 0 0 0 10c5 0 7-10 12-10a5 5 0 1 1 0 10c-2 0-3-1-6-5Z',
  cup:'M6 3h12v6a6 6 0 1 1-12 0zM6 5H2q0 7 5 7m11-7h4q0 7-5 7m-5 3v5m-5 1h10',
  sound:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q6 7 0 14',
  muted:'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6',
  settings:'M2 8h3m4 0h13M2 16h13m4 0h3 M5 6h4v4H5z M15 14h4v4h-4z',
  arrow:'m9 6 6 6-6 6',close:'m5 5 14 14M5 19 19 5',
  home:'M2 11 12 2l10 9m-17-3v13h5v-7h4v7h5V8',
  heart:'M12 21 3 12C-3 4 8 0 12 7c4-7 15-3 9 5z',
  star:'m12 1 3 8 7 3-7 3-3 8-3-8-7-3 7-3z',
  shield:'M12 2 3 5v6q0 7 9 11 9-4 9-11V5zM12 6v12',
  break:'M14 2 4 14h7l-1 8 10-13h-7z',
  back:'M20 12H4m7-7-7 7 7 7',
  play:'M6 4v16l14-8z',
  gem:'M12 1 4 12l8 11 8-11zM12 1v22M4 12h16'
}
export function icon(id){
  return '<svg class="ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="round"><path d="'+paths[id]+'"/></svg>'
}
// Hand-lettered title. The two baselines share a 9-row stepped alphabet.
const letters={
  U:['1100011','1100011','1100011','1100011','1100011','1100011','1100011','1100011','0111110'],
  N:['1100011','1110011','1110011','1111011','1101111','1101111','1100111','1100111','1100011'],
  I:['1111','0110','0110','0110','0110','0110','0110','0110','1111'],
  T:['111111','111111','001100','001100','001100','001100','001100','001100','001100'],
  H:['1100011','1100011','1100011','1100011','1111111','1111111','1100011','1100011','1100011'],
  E:['111111','111111','110000','110000','111110','110000','110000','111111','111111'],
  R:['1111110','1111111','1100011','1100011','1111110','1111100','1101110','1100111','1100011']
}
function word(str,y,scale,color){
  const w=[...str].reduce((a,c)=>a+letters[c][0].length+1,0)-1
  let d='',x=0
  for(const c of str){
    letters[c].forEach((row,i)=>{for(const m of row.matchAll(/1+/g))d+='M'+(x+m.index)+' '+i+'h'+m[0].length+'v1h-'+m[0].length+'Z'})
    x+=letters[c][0].length+1
  }
  return '<g transform="translate('+((48-w*scale)/2)+' '+y+') scale('+scale+')"><path d="'+d+'" transform="translate(0 .85)" stroke="#071826" stroke-width="1.05"/><path d="'+d+'" transform="translate(0 .7)" fill="'+color+'" stroke="#071826" stroke-width=".55"/><path d="'+d+'" fill="url(#'+str+')"/></g>'
}
export const logo='<svg viewBox="0 0 48 24.5" class="logo" role="img" aria-label="Unit Hunter"><defs>'+
'<linearGradient id="UNIT" x2="0" y2="100%"><stop stop-color="#fffef3"/><stop offset=".48" stop-color="#fff4c7"/><stop offset=".49" stop-color="#ffda81"/><stop offset="1" stop-color="#ffae39"/></linearGradient>'+
'<linearGradient id="HUNTER" x2="0" y2="100%"><stop stop-color="#f0ffff"/><stop offset=".48" stop-color="#b5fff8"/><stop offset=".49" stop-color="#68ede1"/><stop offset="1" stop-color="#16babc"/></linearGradient></defs>'+
word('UNIT',.8,1.15,'#a95626')+word('HUNTER',12.45,1,'#176582')+
'<path fill="#ffdc7f" d="M4 3v2H3v1H1v1h2v1h1v2h1V8h1V7h2V6H6V5H5V3zm39 0v2h-1v1h-2v1h2v1h1v2h1V8h1V7h2V6h-2V5h-1V3z"/></svg>'

