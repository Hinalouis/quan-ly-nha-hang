import { orderLocationText } from "../menu/order-locations.mjs";
(function(){
"use strict";
const KEY="bay-pos-v1",zone="Asia/Ho_Chi_Minh",$=id=>document.getElementById(id),
 dparts=new Intl.DateTimeFormat("en-CA",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"}),
 display=new Intl.DateTimeFormat("vi-VN",{timeZone:zone,dateStyle:"short",timeStyle:"medium"}),
 money=new Intl.NumberFormat("vi-VN",{style:"currency",currency:"VND"});
const stamp=v=>typeof v==="number"&&Number.isFinite(v)&&v>0?v:null;
function parts(t){const p=Object.fromEntries(dparts.formatToParts(t).map(x=>[x.type,x.value]));return {date:p.year+"-"+p.month+"-"+p.day,time:p.hour+":"+p.minute};}
function duration(ms){if(!Number.isFinite(ms)||ms<0)return "—";const sec=Math.floor(ms/1000),h=Math.floor(sec/3600),m=Math.floor(sec%3600/60);return (h?h+"g ":"")+m+"p "+String(sec%60).padStart(2,"0")+"s";}
function state(){try{const v=JSON.parse(localStorage.getItem(KEY)||"{}");return {orders:Array.isArray(v.orders)?v.orders:[],tables:Array.isArray(v.tables)?v.tables:[]};}catch{return {orders:[],tables:[]}}}
function getRows(now=Date.now()){const all=state(),tables=new Map(all.tables.map(t=>[t.id,t.name])),date=$("logDate").value,from=$("logFrom").value||"00:00",to=$("logTo").value||"23:59",basis=$("logBasis").value,status=$("logStatus").value;
return all.orders.map(o=>{const start=stamp(o.createdAt),end=stamp(o.paidAt);return {code:String(o.code||o.id||"—"),table:orderLocationText(o,id=>tables.get(id)||"Mang về / chưa chỉ định") || "Mang về / chưa chỉ định",start,end,status:o.status==="paid"?"paid":"open",amount:Math.max(0,(o.items||[]).reduce((sum,it)=>sum+(Number(it.price)||0)*(Number(it.qty)||0),0)-(Number(o.discount)||0)),elapsed:start?Math.max(0,(end||(o.status==="paid"?NaN:now))-start):NaN};}).filter(o=>{if(o.status==="paid" && !window.bayManagerActive)return false;if(status!=="all"&&o.status!==status)return false;const time=basis==="paidAt"?o.end:o.start;if(!time)return !date&&from==="00:00"&&to==="23:59"&&basis==="createdAt";const p=parts(time);return (!date||p.date===date)&&(from<=to?p.time>=from&&p.time<=to:p.time>=from||p.time<=to)}).sort((a,b)=>(basis==="paidAt"?(b.end||0)-(a.end||0):(b.start||0)-(a.start||0)));}
const show=v=>v?display.format(v):"—",statusText=s=>s==="paid"?"Đã thanh toán":"Đang phục vụ";
function render(){
const now=Date.now(), orders=state().orders;
$("timing-summary").textContent=orders.filter(o=>o.status==="open").length+" đơn đang tiến hành · "+orders.filter(o=>o.status==="paid").length+" đơn đã bán";
if(!$("timelineDialog").open)return;
const rows=getRows(now),paid=rows.filter(r=>r.status==="paid"),completed=paid.filter(r=>Number.isFinite(r.elapsed));
$("logCount").textContent=rows.length;$("logOpen").textContent=rows.filter(r=>r.status==="open").length;$("logPaid").textContent=paid.length;$("logAvg").textContent=completed.length?duration(completed.reduce((n,r)=>n+r.elapsed,0)/completed.length):"—";
const body=$("logRows");body.replaceChildren();
if(!rows.length){const row=document.createElement("tr"),td=document.createElement("td");td.colSpan=7;td.className="time-empty";td.textContent="Không có đơn trong khung thời gian đã chọn.";row.append(td);body.append(row);}
for(const r of rows){let tr=document.createElement("tr");for(const v of [r.code,r.table,show(r.start),show(r.end),duration(r.elapsed)]){let td=document.createElement("td");td.textContent=v;tr.append(td);}const td=document.createElement("td"),badge=document.createElement("span");badge.className="time-chip "+r.status;badge.textContent=statusText(r.status);td.append(badge);tr.append(td);const amount=document.createElement("td");amount.className="money";amount.textContent=money.format(r.amount);tr.append(amount);body.append(tr);}
$("logFoot").textContent=(!window.bayManagerActive?"Mở Dashboard bằng mã quản lý để xem lịch sử đã thanh toán. ":"")+"Chỉ tính trung bình các đơn đã thanh toán có đủ hai mốc thời gian. Đơn đang phục vụ cập nhật mỗi giây. Mốc bắt đầu tính khi mở và lưu đơn trên bàn; dữ liệu chưa đồng bộ qua thiết bị.";
}
$("logDate").value=parts(Date.now()).date;
$("timeline").onclick=()=>{$("timelineDialog").showModal();render()};$("timelineClose").onclick=()=>$("timelineDialog").close();
for(const id of ["logDate","logBasis","logFrom","logTo","logStatus"])$(id).addEventListener("change",render);
$("logToday").onclick=()=>{$("logDate").value=parts(Date.now()).date;render()};$("logAll").onclick=()=>{$("logDate").value="";$("logFrom").value="00:00";$("logTo").value="23:59";render()};
$("logCSV").onclick=()=>{let rows=getRows();const escape=v=>'"'+String(v??"").replace(/"/g,'""')+'"';const csv=[["Mã đơn","Bàn","Bắt đầu (UTC+7)","Thanh toán (UTC+7)","Thời lượng (giây)","Trạng thái","Tổng tiền (VND)"],...rows.map(r=>[r.code,r.table,r.start?show(r.start):"",r.end?show(r.end):"",Number.isFinite(r.elapsed)?Math.floor(r.elapsed/1000):"",statusText(r.status),r.amount])].map(r=>r.map(escape).join(",")).join("\r\n");const u=URL.createObjectURL(new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8"})),a=document.createElement("a");a.href=u;a.download="The_BAY_Nhat_ky_"+($("logDate").value||"all")+".csv";a.click();setTimeout(()=>URL.revokeObjectURL(u),1500);};
window.addEventListener("storage",e=>{if(e.key===KEY)render()});setInterval(render,1000);render();
})();
