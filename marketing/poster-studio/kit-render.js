(function(root){
"use strict";
const W=1080,FORMATS={portrait:[1080,1350],square:[1080,1080],story:[1080,1920]};
const GOLD="#f6ce70",NAVY="#071d38",WHITE="#fff8eb";
const categories=[["all","Tất cả"],["newyear","Năm mới"],["sports","Thể thao"],["movie","Điện ảnh"],["bar","Beach bar"],["music","Âm nhạc"],["food","Ẩm thực"],["games","Giải trí"],["general","Thông báo"]];
const backgrounds=[
{id:"bg_newyear",name:"Pháo hoa vàng",group:"newyear"},
{id:"bg_stadium",name:"Sân vận động đêm",group:"sports"},
{id:"bg_cinema",name:"Rạp chiếu cổ điển",group:"movie"},
{id:"bg_tropical",name:"Beach bar hoàng hôn",group:"bar"},
{id:"bg_cinema_festive",name:"Điện ảnh Năm mới",group:"movie"},
{id:"bg_neon",name:"Neon Night",group:"music"},
{id:"bg_daylight",name:"Nắng biển",group:"bar"},
{id:"bg_pub",name:"Pub vintage",group:"food"},
{id:"bg_derby",name:"Derby đỏ & xanh",group:"sports"}
];
const stickers=[
["fireworks","Pháo hoa","newyear"],["confetti","Confetti vàng","newyear"],["disco","Disco ball","newyear"],
["football","Bóng đá","sports"],["cricket","Bóng cricket","sports"],["trophy","Cúp vàng","sports"],
["popcorn","Bắp rang","movie"],["clapper","Bảng clapper","movie"],["reel","Cuộn phim","movie"],
["palm","Cây cọ","bar"],["cocktails","Cocktail","bar"],["gift","Hộp quà","newyear"],
["microphone","Microphone","music"],["guitar","Guitar điện","music"],["headphones","Tai nghe DJ","music"],
["burger","Burger & khoai","food"],["beer","Ly bia","food"],["coffee","Cà phê","food"],
["billiards","Bi-a","games"],["darts","Phi tiêu","games"],["whistle","Còi trọng tài","sports"],
["ticket","Vé điện ảnh","movie"],["stars","Sao vàng","general"],["clock","Đồng hồ","general"]
].map(([id,name,group])=>({id:"stk_"+id,name,group}));
const clone=x=>JSON.parse(JSON.stringify(x)), uid=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36).slice(-4);
const esc=v=>String(v??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&apos;");
const num=(v,alt=0)=>Number.isFinite(+v)?+v:alt;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const color=(v,fallback="#ffffff")=>typeof v==="string"&&/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(v)?v:fallback;
const allowedFonts=["Arial","Georgia","Impact","Verdana","Trebuchet MS","Times New Roman"];
const font=v=>allowedFonts.includes(v)?v:"Arial";
const fontStack=v=>({Impact:"Impact, Arial Black, Arial, sans-serif",Arial:"Arial, sans-serif",Georgia:"Georgia, Times New Roman, serif",Verdana:"Verdana, Arial, sans-serif","Trebuchet MS":"Trebuchet MS, Arial, sans-serif","Times New Roman":"Times New Roman, serif"}[font(v)]);
function layer(type,name,x,y,w,h,extra={}){return {id:uid(),type,name,x,y,w,h,rotation:0,opacity:1,...extra};}
function txt(name,text,x,y,w,h,size=58,opts={}){return layer("text",name,x,y,w,h,{text,size,fill:WHITE,font:"Arial",bold:true,align:"center",...opts});}
function box(name,x,y,w,h,opts={}){return layer("shape",name,x,y,w,h,{shape:"rect",fill:NAVY,fillOpacity:.65,stroke:GOLD,strokeWidth:4,radius:16,...opts});}
function art(name,asset,x,y,w,h,opts={}){return layer("image",name,x,y,w,h,{asset,fit:"contain",strokeWidth:0,radius:0,frame:false,...opts});}
function photo(name,x,y,w,h,opts={}){return art(name,"",x,y,w,h,{frame:true,fit:"cover",stroke:GOLD,strokeWidth:4,radius:20,...opts});}
const brand=(y=1214,fill=GOLD)=>[art("Logo The BAY","logo_bay",45,y,103,103),txt("Tên quán","THE BAY SPORTS BAR",165,y+4,850,48,32,{fill,align:"left"}),txt("Địa chỉ","117A NGUYEN DINH CHIEU, MUI NE, LAM DONG",165,y+48,850,46,21,{fill:WHITE,bold:false,align:"left"})];
const heading=(title,sub,fill=GOLD)=>[txt("Tiêu đề",title,52,100,976,162,112,{fill:WHITE,font:"Impact"}),txt("Dòng phụ",sub,60,275,960,66,44,{fill,font:"Arial"})];
const frame=(x=35,y=35,w=1010,h=1280)=>box("Viền khung",x,y,w,h,{fillOpacity:0,stroke:GOLD,strokeWidth:5,radius:12});
const base=(background,title,group,layers,overlay=.15,col=NAVY)=>({title,group,format:"portrait",weekStart:"2026-12-28",background:{asset:background,color:col,overlay},layers});
const makers=[
{id:"gala",group:"newyear",name:"New Year Gala",sub:"Navy & gold · khung chữ",make:()=>base("bg_newyear","New Year Gala","newyear",[
 frame(),art("Pháo hoa","stk_fireworks",35,20,280,225,{opacity:.7}),art("Disco","stk_disco",872,28,166,190),txt("Dòng năm mới","WELCOME TO",72,205,936,82,50,{fill:GOLD}),txt("Tiêu đề","NEW YEAR\n2027",52,300,976,370,166,{font:"Impact"}),box("Nội dung",100,737,880,330,{fillOpacity:.65,strokeWidth:3}),txt("Tên sự kiện","YOUR EVENT TITLE",132,757,816,105,56,{fill:GOLD}),txt("Ngày và thông tin","31 DEC 2026 · ADD DETAILS",125,870,830,150,39,{bold:false}),art("Confetti","stk_confetti",843,1060,200,145),...brand()
 ])},
{id:"countdown",group:"newyear",name:"Countdown Frame",sub:"Khung trống linh hoạt",make:()=>base("bg_newyear","Countdown Frame","newyear",[
 frame(28,28,1024,1294),txt("Dòng đầu","NEW YEAR WEEK",70,86,940,75,48,{fill:GOLD}),box("Ô nội dung chính",90,215,900,878,{fillOpacity:.78,strokeWidth:4,radius:32}),txt("Tiêu đề","YOUR HEADLINE",120,245,840,137,86,{font:"Impact"}),txt("Nội dung","Add any message here\n\nDate · Time · Details",140,405,800,535,51,{bold:false}),art("Confetti góc","stk_confetti",734,954,235,190,{opacity:.8}),...brand()
 ])},
{id:"matchup",group:"sports",name:"Big Match",sub:"Hai ô ảnh đội / sự kiện",make:()=>base("bg_stadium","Big Match","sports",[
 ...heading("MATCHDAY","LIVE AT THE BAY"),box("Bảng tỷ số",58,360,964,600,{fillOpacity:.8,strokeWidth:4}),photo("Ảnh trái",100,413,355,370,{stroke:"#a5d4ff",fit:"contain"}),photo("Ảnh phải",625,413,355,370,{stroke:"#a5d4ff",fit:"contain"}),txt("Giữa","VS",450,540,180,105,74,{fill:GOLD,font:"Impact"}),txt("Nội dung trái","TEAM A",82,811,397,102,53),txt("Nội dung phải","TEAM B",600,811,397,102,53),txt("Giờ thi đấu","DATE  •  TIME",85,1000,910,113,65,{fill:GOLD}),art("Bóng đá","stk_football",22,1058,166,147),art("Cúp","stk_trophy",874,1033,161,178),...brand()
 ])},
{id:"sportslist",group:"sports",name:"Sports Schedule",sub:"Lịch dạng bảng linh hoạt",make:()=>base("bg_stadium","Sports Schedule","sports",[
 txt("Tiêu đề","UPCOMING EVENTS",50,80,980,158,85,{font:"Impact"}),txt("Tuần","28 DEC – 3 JAN",66,253,948,64,45,{fill:GOLD}),
 ...[0,1,2].flatMap((i)=>{const y=352+i*235;return [box("Khung nội dung "+(i+1),70,y,940,207,{fill:"#ffffff",fillOpacity:.94,stroke:"#d5b35a",strokeWidth:3,radius:19}),photo("Ảnh "+(i+1),91,y+22,167,163,{fillOpacity:0,fit:"contain",stroke:"#a1adbd",strokeWidth:2}),txt("Tiêu đề "+(i+1),"EVENT "+(i+1),280,y+24,675,87,52,{fill:NAVY,align:"left"}),txt("Chi tiết "+(i+1),"DATE  ·  TIME  ·  DETAILS",282,y+114,665,63,34,{fill:"#294a6b",bold:false,align:"left"})];}),art("Cúp","stk_trophy",835,1013,195,190),...brand()
 ])},
{id:"cinema",group:"movie",name:"Double Feature",sub:"Hai khung ảnh phim",make:()=>base("bg_cinema_festive","Double Feature","movie",[
 txt("Dòng chủ đề","NEW YEAR WEEK",75,35,930,55,34,{fill:GOLD}),txt("Tiêu đề","MOVIE NIGHT",52,104,976,155,112,{font:"Impact"}),txt("Ngày","WEDNESDAY · 30 DEC",70,275,940,74,46,{fill:GOLD}),box("Khung phim trái",38,385,492,684,{fillOpacity:.87}),box("Khung phim phải",550,385,492,684,{fillOpacity:.87}),photo("Ảnh phim 1",60,452,448,392),photo("Ảnh phim 2",572,452,448,392),txt("Giờ phim 1","7:00 PM",52,387,465,62,38,{fill:GOLD}),txt("Giờ phim 2","9:30 PM",563,387,465,62,38,{fill:GOLD}),txt("Tên phim 1","MOVIE TITLE",60,864,448,177,57,{font:"Impact"}),txt("Tên phim 2","MOVIE TITLE",572,864,448,177,57,{font:"Impact"}),txt("Ưu đãi","FREE ENTRY  •  FREE POPCORN",55,1091,970,75,40,{fill:GOLD}),...brand()
 ])},
{id:"cinema-hero",group:"movie",name:"Cinema Premiere",sub:"Ảnh lớn · tiêu đề điện ảnh",make:()=>base("bg_cinema","Cinema Premiere","movie",[
 frame(35,35,1010,1280),txt("Tiêu đề","MOVIE NIGHT",52,110,976,159,112,{font:"Impact"}),txt("Dòng phụ","THIS WEEK AT THE BAY",65,285,950,62,43,{fill:GOLD}),photo("Ảnh chính",73,370,934,474),art("Cuộn phim","stk_reel",795,736,238,224),txt("Tên phim / thông báo","YOUR FEATURE",75,876,930,150,82,{font:"Impact"}),txt("Ngày giờ","DATE  •  TIME  •  DETAILS",74,1037,932,100,40,{fill:GOLD}),...brand()
 ])},
{id:"sunset",group:"bar",name:"Sunset Social",sub:"Beach bar · ảnh & ưu đãi",make:()=>base("bg_tropical","Sunset Social","bar",[
 txt("Tiêu đề","YOUR EVENT",58,92,964,196,124,{font:"Impact"}),txt("Dòng phụ","SUNSET AT THE BAY",68,307,944,76,48,{fill:GOLD}),photo("Ảnh món / sự kiện",95,415,890,469,{radius:30,stroke:"#f9db7f",strokeWidth:4}),box("Thông tin",118,920,844,226,{fillOpacity:.85,radius:24,strokeWidth:2}),txt("Ưu đãi / tên","YOUR OFFER",147,929,786,102,69),txt("Chi tiết","Add date, time and details",150,1028,780,92,40,{fill:GOLD,bold:false}),art("Cocktail","stk_cocktails",820,760,200,205),...brand()
 ])},
{id:"statement",group:"general",name:"Bold Announcement",sub:"Khung trắng · thông báo",make:()=>base("","Bold Announcement","general",[
 box("Khung xanh",0,0,1080,250,{fill:"#102546",fillOpacity:1,strokeWidth:0,radius:0}),art("Logo quán","logo_bay",834,45,155,155),txt("Tiêu đề","ANNOUNCEMENT",45,55,762,164,90,{font:"Impact",align:"left"}),box("Khung nội dung",64,296,952,831,{fill:"#ffffff",fillOpacity:1,stroke:"#d9ab4a",strokeWidth:5,radius:24}),txt("Tiêu đề phụ","YOUR HEADLINE",100,340,880,170,86,{fill:"#102546",font:"Impact"}),txt("Nội dung","Add your message here.\n\nAny content, any topic.",126,530,828,500,52,{fill:"#2c4057",bold:false}),box("Thanh cuối",0,1190,1080,160,{fill:"#102546",fillOpacity:1,strokeWidth:0,radius:0}),...brand()
 ],0,"#edf1f6")},
{id:"minimal",group:"general",name:"Blank Brand Frame",sub:"Nền & viền, nội dung tự do",make:()=>base("","Blank Brand Frame","general",[
 frame(),box("Viền trong",77,170,926,954,{fillOpacity:0,stroke:"#586c88",strokeWidth:2,radius:15}),art("Logo The BAY","logo_bay",468,48,144,144),txt("Vùng nội dung","YOUR CONTENT",120,360,840,540,84,{fill:GOLD,opacity:1}),...brand()
 ],0,"#102546")},
{id:"gift",group:"newyear",name:"Festive Offer",sub:"Khung ưu đãi · quà tặng",make:()=>base("bg_newyear","Festive Offer","newyear",[
 frame(),txt("Dịp lễ","NEW YEAR SPECIAL",50,96,980,88,57,{fill:GOLD}),txt("Tiêu đề","YOUR OFFER",48,208,984,207,137,{font:"Impact"}),box("Nội dung chính",100,474,880,650,{fillOpacity:.83,strokeWidth:4,radius:32}),photo("Ảnh sản phẩm / ảnh sự kiện",167,512,746,320),txt("Điểm nhấn","ADD OFFER HERE",139,851,802,122,69,{fill:WHITE,font:"Impact"}),txt("Điều kiện","Date · Time · Details",146,989,788,103,43,{fill:GOLD,bold:false}),art("Gift","stk_gift",785,371,241,221),...brand()
 ])}
,{id:"midnight",group:"newyear",name:"Midnight Spark",sub:"Art deco · lời mời / countdown",make:()=>base("bg_newyear","Midnight Spark","newyear",[
 frame(40,40,1000,1270),box("Viền trong",65,65,950,1220,{fillOpacity:0,stroke:GOLD,strokeWidth:2}),art("Disco ball","stk_disco",440,80,200,222),txt("Dòng dịp lễ","THE BAY PRESENTS",90,294,900,66,38,{fill:GOLD,align:"center"}),txt("Tiêu đề","MIDNIGHT\nCELEBRATION",78,377,924,315,115,{font:"Georgia"}),box("Đường phân cách",280,723,520,4,{fill:GOLD,fillOpacity:1,strokeWidth:0}),txt("Nội dung","YOUR EVENT DETAILS",100,778,880,120,64,{fill:GOLD}),txt("Ngày giờ","DATE  ·  TIME  ·  LOCATION",102,928,876,100,40,{bold:false}),art("Sao","stk_stars",830,991,158,145),...brand()
 ])}
,{id:"neon-live",group:"music",name:"Neon Live",sub:"Sân khấu · âm nhạc / tiệc",make:()=>base("bg_neon","Neon Live","music",[
 box("Viền neon",37,37,1006,1276,{stroke:"#eb72fb",strokeWidth:5,fillOpacity:0,radius:24}),txt("Dòng trên","THE BAY PRESENTS",68,92,944,78,42,{fill:"#9bf0ff"}),txt("Tiêu đề","LIVE MUSIC",48,180,984,196,143,{fill:"#fff8ff",font:"Impact"}),photo("Ảnh nghệ sĩ / sự kiện",87,400,906,452,{stroke:"#c97cff",strokeWidth:5,radius:22}),art("Microphone","stk_microphone",22,756,210,305),art("Guitar","stk_guitar",846,749,205,285),txt("Tên / chương trình","YOUR ARTIST",147,880,786,140,88,{fill:"#b7f9ff",font:"Impact"}),txt("Giờ / thông tin","DATE  ·  TIME",140,1032,800,84,52,{fill:"#f2a6ff"}),...brand(1214,"#92f0ff")
 ],.19,"#140d35")}
,{id:"karaoke",group:"music",name:"Karaoke Night",sub:"Neon purple · văn bản nổi bật",make:()=>base("bg_neon","Karaoke Night","music",[
 frame(32,32,1016,1286),art("Microphone","stk_microphone",401,65,278,310),txt("Tiêu đề","KARAOKE NIGHT",44,370,992,210,123,{font:"Impact",fill:"#fff5ff"}),txt("Dòng phụ","SING YOUR HEART OUT",75,589,930,78,50,{fill:"#b2f0ff"}),box("Khung thông tin",90,700,900,417,{fill:"#170e37",fillOpacity:.9,stroke:"#d9a1ff",strokeWidth:3,radius:35}),txt("Thời gian","ADD DATE & TIME",122,728,836,142,70,{fill:"#f1bdff"}),txt("Nội dung","Add your message here",132,880,816,195,49,{bold:false}),art("Headphones","stk_headphones",799,960,185,174),...brand(1214,"#dba1ff")
 ],.2,"#1b1039")}
,{id:"happy-hour",group:"food",name:"Happy Hour",sub:"Pub amber · hai thẻ thông tin",make:()=>base("bg_pub","Happy Hour","food",[
 txt("Tiêu đề","HAPPY HOUR",48,84,984,210,125,{font:"Impact",fill:"#ffe4a5"}),txt("Dòng phụ","AT THE BAY SPORTS BAR",58,295,964,62,40,{fill:"#fff1d2"}),art("Bia","stk_beer",76,347,420,465),art("Cocktail","stk_cocktails",584,358,420,458),box("Thông tin trái",76,813,448,268,{fill:"#24170c",fillOpacity:.9,stroke:"#f1bf5f",radius:17}),box("Thông tin phải",556,813,448,268,{fill:"#24170c",fillOpacity:.9,stroke:"#f1bf5f",radius:17}),txt("Món / ưu đãi 1","YOUR OFFER",92,833,414,105,62,{fill:"#ffe2a4",font:"Impact"}),txt("Món / ưu đãi 2","YOUR OFFER",572,833,414,105,62,{fill:"#ffe2a4",font:"Impact"}),txt("Chi tiết 1","Add details",94,957,410,85,37,{bold:false}),txt("Chi tiết 2","Add details",574,957,410,85,37,{bold:false}),txt("Giờ","DATE  •  TIME  •  DETAILS",70,1111,940,65,40,{fill:GOLD}),...brand()
 ],.22,"#25170e")}
,{id:"food-hero",group:"food",name:"Food Special",sub:"Menu · ảnh món ăn lớn",make:()=>base("bg_pub","Food Special","food",[
 frame(),txt("Dòng trên","THE BAY KITCHEN",58,85,964,77,43,{fill:GOLD}),txt("Tiêu đề","CHEF'S SPECIAL",55,172,970,154,95,{font:"Impact"}),photo("Ảnh món ăn",75,354,930,532,{stroke:"#e8b863",radius:20}),art("Burger","stk_burger",750,748,285,235),txt("Tên món","YOUR DISH NAME",86,908,908,136,78,{font:"Georgia",fill:"#f5d899"}),txt("Nội dung / giá","ADD DETAILS  ·  ADD PRICE",85,1051,910,88,46,{bold:false}),...brand()
 ],.22,"#281e15")}
,{id:"brunch",group:"bar",name:"Coastal Brunch",sub:"Nắng biển · kem & teal",make:()=>base("bg_daylight","Coastal Brunch","bar",[
 box("Thẻ kem",48,48,984,1110,{fill:"#fef5e6",fillOpacity:.76,stroke:"#286d72",strokeWidth:3,radius:36}),txt("Dòng phụ","GOOD MORNING MUI NE",92,95,896,76,43,{fill:"#16566a"}),txt("Tiêu đề","YOUR EVENT",62,194,956,196,118,{fill:"#134d60",font:"Georgia"}),photo("Ảnh món / sự kiện",108,418,864,455,{stroke:"#229a95",radius:40}),art("Cà phê","stk_coffee",813,735,194,205),txt("Nội dung chính","ADD YOUR HEADLINE",113,913,854,109,65,{fill:"#134d60",font:"Impact"}),txt("Ngày giờ","DATE • TIME • DETAILS",110,1030,860,95,42,{fill:"#245c65",bold:false}),box("Thanh cuối",0,1190,1080,160,{fill:"#174a5d",fillOpacity:1,strokeWidth:0,radius:0}),...brand()
 ],0,"#e5d4b7")}
,{id:"trivia",group:"games",name:"Quiz & Game Night",sub:"Pub · câu đố / giao lưu",make:()=>base("bg_pub","Quiz & Game Night","games",[
 txt("Dòng phụ","YOUR WEEK AT THE BAY",75,92,930,65,42,{fill:GOLD}),txt("Tiêu đề","GAME NIGHT",48,185,984,208,137,{font:"Impact"}),box("Badge",390,414,300,300,{shape:"ellipse",fill:"#d6ad55",stroke:"#fff1c4",strokeWidth:5,fillOpacity:1}),txt("Biểu tượng","?",409,435,262,246,205,{font:"Georgia",fill:"#172b38"}),art("Phi tiêu","stk_darts",58,445,280,280),art("Bi-a","stk_billiards",745,438,280,290),box("Khung chi tiết",85,764,910,386,{fill:"#162a36",fillOpacity:.9,stroke:GOLD,radius:24}),txt("Nội dung","YOUR HEADLINE",116,782,848,141,80,{fill:GOLD,font:"Impact"}),txt("Chi tiết","Add date, time & information",115,935,850,163,48,{bold:false}),...brand()
 ],.3,"#172a35")}
,{id:"derby-clash",group:"sports",name:"Derby Clash",sub:"Đỏ & xanh · trận đối đầu",make:()=>base("bg_derby","Derby Clash","sports",[
 txt("Dòng trên","LIVE SPORTS",80,84,920,70,42,{fill:"#ffdb92"}),txt("Tiêu đề","THE BIG GAME",42,175,996,190,135,{font:"Impact"}),box("Khung trái",45,410,468,545,{fill:"#591a24",fillOpacity:.77,stroke:"#ff8a85",strokeWidth:4}),box("Khung phải",567,410,468,545,{fill:"#133b7a",fillOpacity:.77,stroke:"#73c7ff",strokeWidth:4}),photo("Logo trái",88,445,382,320,{stroke:"#ffd5b0",fit:"contain",radius:26}),photo("Logo phải",610,445,382,320,{stroke:"#afd7ff",fit:"contain",radius:26}),box("Badge VS",446,610,188,188,{shape:"ellipse",fill:"#11182a",fillOpacity:1,stroke:GOLD,strokeWidth:4}),txt("VS","VS",456,650,168,100,82,{font:"Impact",fill:GOLD}),txt("Đội trái","TEAM A",72,790,414,115,62),txt("Đội phải","TEAM B",594,790,414,115,62),txt("Ngày giờ","DATE  •  TIME",70,1000,940,135,75,{fill:"#ffe2a3"}),art("Còi","stk_whistle",845,1035,165,150),...brand()
 ],.16,"#101b36")}
,{id:"sports-score",group:"sports",name:"Sports Lineup",sub:"Bảng 4 sự kiện · nhiều môn",make:()=>base("bg_derby","Sports Lineup","sports",[
 txt("Tiêu đề","SPORTS LINEUP",55,68,970,172,105,{font:"Impact"}),txt("Dòng tuần","ADD WEEK & DATE",65,245,950,66,45,{fill:GOLD}),
 ...[0,1,2,3].flatMap(i=>{const y=342+i*192;return [box("Thẻ "+(i+1),57,y,966,175,{fill:"#132745",fillOpacity:.88,stroke:i%2?"#76b9ff":"#ff8b86",strokeWidth:3,radius:20}),photo("Ảnh "+(i+1),76,y+15,142,145,{fit:"contain",strokeWidth:2,stroke:"#e1d1a4"}),txt("Sự kiện "+(i+1),"EVENT "+(i+1),240,y+18,746,75,57,{align:"left"}),txt("Giờ / chi tiết "+(i+1),"DATE  •  TIME  •  DETAILS",240,y+94,746,57,36,{align:"left",fill:GOLD,bold:false})]}),...brand()
 ],.22,"#102546")}
,{id:"cinema-ticket",group:"movie",name:"Cinema Ticket",sub:"Vé vàng · phim / sự kiện",make:()=>base("bg_cinema","Cinema Ticket","movie",[
 txt("Tiêu đề","MOVIE NIGHT",52,83,976,180,115,{font:"Impact",fill:"#fff2d3"}),txt("Dòng phụ","YOUR WEEK AT THE BAY",66,266,948,70,48,{fill:GOLD}),box("Thẻ vé",78,362,924,760,{fill:"#f7ead3",fillOpacity:.97,stroke:"#dcb364",strokeWidth:6,radius:28}),photo("Ảnh chính",112,397,856,400,{stroke:"#8a5e32",radius:20}),txt("Tên phim / sự kiện","YOUR FEATURE",120,810,840,133,84,{fill:"#372619",font:"Impact"}),box("Đường phân cách",147,955,786,5,{fill:"#aa813e",strokeWidth:0,fillOpacity:1}),txt("Ngày và giờ","DATE  •  TIME  •  DETAILS",121,982,838,103,45,{fill:"#482c20"}),art("Vé","stk_ticket",787,300,217,157),...brand()
 ],.2,"#251415")}
,{id:"hours",group:"general",name:"Opening Hours",sub:"Khung giờ mở cửa / thông báo",make:()=>base("bg_daylight","Opening Hours","general",[
 box("Thẻ nội dung",55,48,970,1100,{fill:"#fffaf1",fillOpacity:.93,stroke:"#26596e",strokeWidth:4,radius:33}),art("Đồng hồ","stk_clock",444,77,192,206),txt("Tiêu đề","OPENING HOURS",75,305,930,162,102,{font:"Impact",fill:"#154759"}),txt("Dòng phụ","YOUR SCHEDULE",94,474,892,80,48,{fill:"#2b7f83"}),...["MON – FRI","SATURDAY","SUNDAY"].flatMap((x,i)=>{let y=596+i*151;return [box("Dòng "+(i+1),100,y,880,137,{fill:"#d9ede9",fillOpacity:1,strokeWidth:0,radius:15}),txt("Ngày "+(i+1),x,125,y+13,412,110,52,{align:"left",fill:"#154759"}),txt("Giờ "+(i+1),"ADD HOURS",550,y+13,398,110,51,{align:"right",fill:"#154759"})]}),box("Thanh cuối",0,1190,1080,160,{fill:"#174a5d",fillOpacity:1,strokeWidth:0,radius:0}),...brand()
 ],.02,"#ece1ca")}
,{id:"weekly-board",group:"general",name:"Weekly Highlights",sub:"Bảng 3 mục · mọi sự kiện",make:()=>base("","Weekly Highlights","general",[
 box("Nền đầu",0,0,1080,290,{fill:"#14385e",fillOpacity:1,strokeWidth:0,radius:0}),txt("Tiêu đề","THIS WEEK",55,54,970,151,115,{fill:"#fff8ed",font:"Impact"}),txt("Ngày","DATE RANGE",64,210,952,62,44,{fill:GOLD}),
 ...[0,1,2].flatMap(i=>{let y=320+279*i;return [box("Thẻ "+(i+1),48,y,984,251,{fill:"#fffdf8",fillOpacity:1,stroke:"#d4b56c",strokeWidth:3,radius:24}),photo("Ảnh "+(i+1),73,y+20,234,211,{stroke:"#abc4cd",radius:16}),txt("Mục "+(i+1),"YOUR EVENT",329,y+24,676,100,67,{fill:"#163c61",align:"left",font:"Impact"}),txt("Chi tiết "+(i+1),"DATE  ·  TIME  ·  DETAILS",329,y+128,676,80,39,{fill:"#375a73",align:"left",bold:false})]}),box("Footer",0,1190,1080,160,{fill:"#14385e",fillOpacity:1,strokeWidth:0,radius:0}),...brand()
 ],0,"#f1e5d0")}

];
const dateISO=()=>{const p=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Ho_Chi_Minh",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date()).map(x=>[x.type,x.value]));return p.year+"-"+p.month+"-"+p.day;};
function monday(v){let d=new Date(v+"T12:00:00Z");if(isNaN(+d))d=new Date(dateISO()+"T12:00:00Z");d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);return d.toISOString().slice(0,10);}
function upcoming(){let d=new Date(monday(dateISO())+"T12:00:00Z");d.setUTCDate(d.getUTCDate()+7);return d.toISOString().slice(0,10);}
function template(id){const t=makers.find(x=>x.id===id)||makers[0];return {...t.make(),templateId:t.id};}
function safeSrc(v){return typeof v==="string"&&/^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);base64,[A-Za-z0-9+/=]+$/i.test(v)?v:"";}
function srcFor(k,assets){return safeSrc(k)||safeSrc(assets?.[k]);}
function valid(s){return !!s&&typeof s.title==="string"&&FORMATS[s.format]&&s.background&&Array.isArray(s.layers)&&s.layers.length<=80&&s.layers.every(a=>["text","shape","image"].includes(a.type)&&typeof a.id==="string"&&Number.isFinite(+a.x)&&Number.isFinite(+a.y)&&Number.isFinite(+a.w)&&Number.isFinite(+a.h)&&a.w>0&&a.h>0);}
function assetKeys(s){const keys=new Set();if(s.background.asset)keys.add(s.background.asset);for(const l of s.layers)if(l.type==="image"&&l.asset)keys.add(l.asset);return [...keys].filter(k=>!safeSrc(k));}
function subset(s,assets){return Object.fromEntries(assetKeys(s).filter(k=>safeSrc(assets[k])).map(k=>[k,assets[k]]));}
let measureContext;
function widthOf(text,size,l){try{if(!measureContext&&typeof document!=="undefined")measureContext=document.createElement("canvas").getContext("2d");if(measureContext){measureContext.font=(l.bold?"700 ":"400 ")+size+"px "+fontStack(l.font);return measureContext.measureText(text).width;}}catch{}return String(text).length*size*.66;}
function wrapMeasured(text,size,max,l){const lines=[];for(const para of String(text??"").split(/\n/)){if(!para){lines.push("");continue;}let current="";for(const word of para.split(/\s+/)){if(!current){current=word;continue;}const line=current+" "+word;if(widthOf(line,size,l)>max){lines.push(current);current=word;}else current=line;}lines.push(current);}return lines;}
function renderText(l){let size=clamp(num(l.size,45),10,210),w=num(l.w),h=num(l.h),text=String(l.text??"").slice(0,1600),lines=[];const maxW=Math.max(1,w-Math.min(28,w*.07)),maxH=Math.max(1,h-8);
 // Wide, shallow headline fields should remain on one line where possible.
 if(!text.includes("\n")&&h<=size*2.1){size=Math.min(size,maxW/Math.max(1,widthOf(text,size,l))*size,maxH/1.13);lines=[text];}
 else for(let i=0;i<18;i++){lines=wrapMeasured(text,size,maxW,l);const longest=Math.max(1,...lines.map(v=>widthOf(v,size,l)));const smaller=Math.min(size,maxW/longest*size,maxH/(lines.length*1.18));if(smaller>=size-.15)break;size=Math.max(2,smaller*.985);}
 if(!lines.length)lines=[""];const lineHeight=size*1.16;const anchor=l.align==="left"?"start":l.align==="right"?"end":"middle",x=l.align==="left"?Math.min(10,w*.035):l.align==="right"?w-Math.min(10,w*.035):w/2,first=h/2-(lines.length-1)*lineHeight/2+size*.34;
 return '<text x="'+x+'" y="'+first+'" fill="'+color(l.fill)+'" text-anchor="'+anchor+'" font-family="'+esc(fontStack(l.font))+'" font-size="'+size+'" font-weight="'+(l.bold?"700":"400")+'">'+lines.map((v,i)=>'<tspan x="'+x+'" y="'+(first+i*lineHeight)+'">'+esc(v)+'</tspan>').join("")+'</text>';}
function svg(s,assets={},opts={}){const [w,h]=FORMATS[s.format]||FORMATS.portrait;const bg=s.background||{};const bsrc=srcFor(bg.asset,assets);let out='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="Poster thiết kế"><rect width="'+w+'" height="'+h+'" fill="'+color(bg.color,NAVY)+'"/>';if(bsrc){const z=clamp(num(bg.zoom,100),100,200)/100,x=-(w*z-w)*clamp(num(bg.x,50),0,100)/100,y=-(h*z-h)*clamp(num(bg.y,50),0,100)/100;out+='<svg width="'+w+'" height="'+h+'" overflow="hidden"><image x="'+x+'" y="'+y+'" width="'+w*z+'" height="'+h*z+'" href="'+esc(bsrc)+'" preserveAspectRatio="xMidYMid slice"/></svg><rect width="'+w+'" height="'+h+'" fill="'+color(bg.color,NAVY)+'" opacity="'+clamp(num(bg.overlay,.15),0,1)+'"/>';}
 for(let i=0;i<s.layers.length;i++){const l=s.layers[i];if(l.hidden)continue;const lw=num(l.w),lh=num(l.h),x=num(l.x),y=num(l.y),rot=num(l.rotation),op=clamp(num(l.opacity,1),0,1),rx=clamp(num(l.radius),0,Math.min(lw,lh)/2),stroke=color(l.stroke,GOLD),sw=clamp(num(l.strokeWidth),0,30),id="c"+i+"_"+esc(String(l.id).replace(/[^a-zA-Z0-9_-]/g,""));if(lw<1||lh<1)continue;
 out+='<g '+(opts.editor?'data-layer="'+esc(l.id)+'" style="cursor:move"':'')+' transform="translate('+x+' '+y+') rotate('+rot+' '+(lw/2)+' '+(lh/2)+')" opacity="'+op+'">';
 if(opts.editor)out+='<rect width="'+lw+'" height="'+lh+'" fill="transparent" pointer-events="all"/>';
 if(l.type==="text")out+=renderText(l);
 if(l.type==="shape"){const f=color(l.fill,NAVY),fo=clamp(num(l.fillOpacity,1),0,1);out+=l.shape==="ellipse"?'<ellipse cx="'+lw/2+'" cy="'+lh/2+'" rx="'+lw/2+'" ry="'+lh/2+'" fill="'+f+'" fill-opacity="'+fo+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>':'<rect width="'+lw+'" height="'+lh+'" rx="'+rx+'" fill="'+f+'" fill-opacity="'+fo+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>';}
 if(l.type==="image"){const source=srcFor(l.asset,assets);if(source){out+='<defs><clipPath id="'+id+'"><rect width="'+lw+'" height="'+lh+'" rx="'+rx+'"/></clipPath></defs><image href="'+esc(source)+'" width="'+lw+'" height="'+lh+'" preserveAspectRatio="xMidYMid '+(l.fit==="cover"?"slice":"meet")+'" clip-path="url(#'+id+')"/>';}
 else if(l.frame){out+='<rect width="'+lw+'" height="'+lh+'" rx="'+rx+'" fill="#ffffff" fill-opacity=".10" stroke="'+stroke+'" stroke-width="'+Math.max(2,sw)+'" stroke-dasharray="12 8"/>';if(opts.editor||opts.thumb)out+='<g fill="#f5dc9a" text-anchor="middle" font-family="Arial" font-size="'+Math.min(36,lw/8)+'"><text x="'+lw/2+'" y="'+(lh/2-12)+'" font-weight="700">+</text><text x="'+lw/2+'" y="'+(lh/2+28)+'">THÊM ẢNH</text></g>';}
 if(sw>0&&source)out+='<rect width="'+lw+'" height="'+lh+'" rx="'+rx+'" fill="none" stroke="'+stroke+'" stroke-width="'+sw+'"/>';}
 if(opts.editor&&opts.selected===l.id)out+='<rect x="-3" y="-3" width="'+(lw+6)+'" height="'+(lh+6)+'" fill="none" stroke="'+(l.locked?"#e9c36d":"#41daff")+'" stroke-width="3" stroke-dasharray="13 6" vector-effect="non-scaling-stroke" pointer-events="none"/>'+(l.locked?"":'<circle data-resize="1" cx="'+lw+'" cy="'+lh+'" r="17" fill="#fff" stroke="#1299ca" stroke-width="5" style="cursor:nwse-resize" aria-label="Đổi kích thước"/>');out+="</g>";
 }
 return out+"</svg>";
}
function readData(blob){return new Promise((res,rej)=>{const f=new FileReader();f.onload=()=>res(f.result);f.onerror=rej;f.readAsDataURL(blob);});}
async function loadImage(src){const im=new Image();im.src=src;await im.decode();return im;}
function crop(im,x,y,w,h,type="image/webp"){const c=document.createElement("canvas");c.width=Math.round(w);c.height=Math.round(h);c.getContext("2d").drawImage(im,x,y,w,h,0,0,c.width,c.height);return c.toDataURL(type,.94);}
let assetsPromise;
async function loadAssets(){if(assetsPromise)return assetsPromise;assetsPromise=(async()=>{const data={};if(root.BAY_ASSETS)for(const [k,v] of Object.entries(root.BAY_ASSETS))data["logo_"+k]=v;
 const jobs=[(async()=>{const im=await loadImage("kit-assets/backgrounds-2.webp");const cw=im.width/2,ch=im.height/2;for(let i=0;i<4;i++)data[backgrounds[i+5].id]=crop(im,i%2*cw,Math.floor(i/2)*ch,cw,ch);})(),(async()=>{const im=await loadImage("kit-assets/stickers-2.png");const cw=im.width/3,ch=im.height/4;for(let i=0;i<12;i++)data[stickers[i+12].id]=crop(im,i%3*cw,Math.floor(i/3)*ch,cw,ch,"image/png");})(),(async()=>{const im=await loadImage("kit-assets/backgrounds.webp");const cw=im.width/2,ch=im.height/2;for(let i=0;i<4;i++)data[backgrounds[i].id]=crop(im,i%2*cw,Math.floor(i/2)*ch,cw,ch);})(),(async()=>{const im=await loadImage("kit-assets/stickers.png");const cw=im.width/3,ch=im.height/4;for(let i=0;i<12;i++)data[stickers[i].id]=crop(im,i%3*cw,Math.floor(i/3)*ch,cw,ch,"image/png");})(),(async()=>{const r=await fetch("images/cinema-newyear.webp");if(r.ok)data.bg_cinema_festive=await readData(await r.blob());})()];await Promise.allSettled(jobs);return data;})();return assetsPromise;}
async function raster(s,assets,type="png",width=2160){const svgText=svg(s,assets),blob=new Blob([svgText],{type:"image/svg+xml;charset=utf-8"}),url=URL.createObjectURL(blob);try{const im=await loadImage(url),[w,h]=FORMATS[s.format],c=document.createElement("canvas");c.width=width;c.height=Math.round(width*h/w);const ctx=c.getContext("2d");ctx.fillStyle=color(s.background.color,NAVY);ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(im,0,0,c.width,c.height);return await new Promise((res,rej)=>c.toBlob(b=>b?res(b):rej(Error("Không thể xuất ảnh")),type==="jpg"?"image/jpeg":type==="webp"?"image/webp":"image/png",.94));}finally{URL.revokeObjectURL(url);}}
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);}
function archiveAssets(p){return Object.fromEntries(Object.entries(p.assets||{}).map(([k,v])=>[k,typeof v==="string"?v:v?.src]).filter(([k,v])=>safeSrc(v)));}
function cleanName(v){return String(v||"poster").replace(/[^a-zA-Z0-9_-]+/g,"-").replace(/^-|-$/g,"").slice(0,80)||"poster";}
root.BayKit={W,FORMATS,categories,backgrounds,stickers,makers,clone,uid,esc,num,clamp,color,layer,txt,box,art,photo,template,monday,upcoming,valid,svg,loadAssets,archiveAssets,subset,readData,raster,download,cleanName,allowedFonts,safeSrc,srcFor};
})(window);
