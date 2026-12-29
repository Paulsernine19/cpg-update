/* ============================ RHYTHM CHECK RESULTS ============================
   Sends each device's FIRST completed Rhythm Check to a Google Sheet, so instructors can see which strips staff find hard.
   No name, device or login is sent: only the strips, answers, decision times and the role if the learner chose one.
   Nothing is sent and nothing is shown while RES_URL is empty. In instructor mode (?instructor=1) every attempt is sent as "Test",
   which the Summary tab leaves out. Offline: queued on the device and sent later. Setup and the sheet script: README-rhythm-results.txt */
const RES_URL="https://script.google.com/macros/s/AKfycbzz0NJP_YClhJFQaBerHz1j38VZawiVT5Avy-QDyOA_ADCoRVjTe17LuiTQEf1XZTqd/exec"; // Google Apps Script web app URL (ends in /exec); a different one from IFB_URL in feedback.js
const RES_KEY="stepwise-results";
const resGet=()=>{try{return JSON.parse(localStorage.getItem(RES_KEY))||{}}catch(e){return {}}};
const resSet=o=>{try{localStorage.setItem(RES_KEY,JSON.stringify({...resGet(),...o}))}catch(e){}};
const resOn=()=>!!RES_URL&&(ifbOn()||!resGet().done);
let resBusy=false;
async function resFlush(){const q=resGet().queue||[];if(!RES_URL||!q.length||!navigator.onLine||resBusy)return;resBusy=true;
  try{while((resGet().queue||[]).length){const d=resGet().queue[0];await fetch(RES_URL,{method:"POST",mode:"no-cors",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(d)});resSet({queue:resGet().queue.slice(1)});}}catch(e){}
  resBusy=false;}
// role choice on the start screen of the exercise (optional)
const resAsk=st=>!resOn()?"":`<div class="ry-res"><p>${ifbOn()?"Instructor mode: this attempt is sent as a test and is not counted.":"The results of your first attempt are sent without your name, to plan face-to-face training."}</p><div class="seg ry-seg" role="group" aria-label="Your role (optional)">${["AP","CCP"].map(r=>`<button class="segb${st.role===r?" on":""}" data-tx="ryrole" data-r="${r}" aria-pressed="${st.role===r}">${r}</button>`).join("")}</div><small>Your role (optional)</small></div>`;
// called once the 8 strips are done, before the repeats
function resSend(st){if(!resOn())return;
  const w=(m,k)=>!m.includes("decision")?"":m.includes(k)?"Wrong":"Correct";
  const d={v:1,id:Math.random().toString(36).slice(2,10),role:ifbOn()?"Test":st.role||"Not given",strips:st.order.slice(0,RY_N).map(id=>{const R=ryBy(id),m=st.miss[id]||[];
    return {strip:id,rhythm:ryName(R),shockable:R.d===0,wrong:m.includes("decision"),seconds:st.time[id],late:st.time[id]>RY_SEC,p:w(m,"P waves"),qrs:w(m,"QRS"),rate:w(m,"Rate")};})};
  resSet({done:resGet().done||!ifbOn(),queue:[...(resGet().queue||[]),d]});resFlush();}
resFlush();addEventListener("online",resFlush);
