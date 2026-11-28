export function decode(s,map){if(/[\u0600-\u06ff]/.test(s))return s;return [...s].reverse().map(c=>map[c.charCodeAt(0)]??c).join('').trim().replace(/\s+/g,' ')}
export async function parse(pdfjs,bytes,map){
 const d=await pdfjs.getDocument({data:new Uint8Array(bytes),useSystemFonts:true,disableFontFace:true}).promise;let rows=[],errors=[],monthLabel="";
 for(let i=1;i<=d.numPages;i++){let page=await d.getPage(i),t=(await page.getTextContent()).items.filter(a=>a.str?.trim()).map(a=>({s:a.str,x:a.transform[4],y:a.transform[5],w:a.width}));let grade=t.find(a=>a.y>570&&a.x<115&&a.x>45);let g=decode(grade?.s||'',map);let gradeNum=g.includes('الأول')?1:g.includes('الثاني')?2:g.includes('الثالث')?3:0;
 let month=t.map(a=>decode(a.s,map)).find(s=>/^(محرم|صفر|ربيع (الأول|الآخر|الثاني)|جمادى (الأولى|الآخرة|الثانية)|رجب|شعبان|رمضان|شوال|ذو (القعدة|الحجة))$/.test(s));if(month)monthLabel=month;let header=t.filter(a=>a.y>460&&a.y<490&&/^\d+$/.test(a.s)&&a.x>65&&a.x<540);let days=header.map(a=>({day:+a.s,x:a.x+a.w/2}));
 let nums=t.filter(a=>a.x>670&&a.x<700&&a.y<466&&a.y>50&&/^\d+$/.test(a.s)).sort((a,b)=>b.y-a.y);
 for(let j=0;j<nums.length;j++){let r=nums[j],top=j===0?r.y+10:(nums[j-1].y+r.y)/2+4,bottom=j===nums.length-1?r.y-10:(r.y+nums[j+1].y)/2+4;let items=t.filter(a=>a.y<=top&&a.y>bottom);
 let name=items.filter(a=>a.x>535&&a.x<665&&!/^\d+$/.test(a.s)).sort((a,b)=>b.y-a.y||b.x-a.x).map(a=>decode(a.s,map)).join(' ').trim();
 let no=items.find(a=>a.x<35&&/^\d+$/.test(a.s)),yes=items.find(a=>a.x>=35&&a.x<68&&/^\d+$/.test(a.s));let dates=[];
 for(let a of items.filter(a=>a.x>=68&&a.x<535&&(/[ύغ]/.test(a.s)))){let day=days.reduce((best,d)=>Math.abs(d.x-(a.x+a.w/2))<Math.abs(best.x-(a.x+a.w/2))?d:best,days[0]);if(day)dates.push({day:day.day,type:/[Ώب]/.test(a.s)?'unexcused':'excused'})}
 if(!name||!gradeNum||!no||!yes||dates.filter(d=>d.type==='excused').length!==+yes.s||dates.filter(d=>d.type==='unexcused').length!==+no.s)errors.push({page:i,row:r.s,expected:[no?.s,yes?.s],actual:[dates.filter(d=>d.type==='unexcused').length,dates.filter(d=>d.type==='excused').length]});
 rows.push({name,grade:gradeNum,dates,page:i,row:r.s,expected:[+(no?.s??0),+(yes?.s??0)]});
 }
 }
 return {rows,errors,monthLabel};
}
