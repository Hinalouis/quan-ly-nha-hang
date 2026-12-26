// Vietnam time. Football: fantasy.premierleague.com/api/fixtures/
// Cricket: 2026–27 Big Bash League season, matches 23–38, local venue times converted to UTC+7.
function januaryPosters(R, catalog) {
  const weeks = [
    {
      start:"2027-01-04", label:"4–10 JAN 2027", date:"WEDNESDAY, 6 JAN 2027",
      tagline:"CITY LIGHTS", background:"bg_cinema",
      films:[["LA LA LAND","2016 · MUSICAL / ROMANCE"],["MIDNIGHT IN PARIS","2011 · FANTASY / COMEDY"]],
      pl:[
        [8,"03:00","Man United","Newcastle"],
        [6,"02:30","Arsenal","Brentford"],[6,"02:30","Brighton","Bournemouth"],
        [6,"02:30","Everton","Aston Villa"],[6,"03:15","Sunderland","Liverpool"],
        [7,"02:30","Fulham","Tottenham"],[7,"02:30","Crystal Palace","Chelsea"],
        [7,"03:15","Leeds","Man City"]
      ],
      bbl:[
        [4,"14:05","Melbourne Stars","Melbourne Renegades"],
        [4,"17:15","Perth Scorchers","Brisbane Heat"],
        [5,"15:15","Hobart Hurricanes","Sydney Thunder"],
        [6,"15:15","Adelaide Strikers","Melbourne Renegades"],
        [7,"15:15","Melbourne Stars","Sydney Sixers"],
        [8,"15:15","Brisbane Heat","Perth Scorchers"],
        [9,"15:15","Hobart Hurricanes","Adelaide Strikers"]
      ]
    },
    {
      start:"2027-01-11",label:"11–17 JAN 2027",date:"WEDNESDAY, 13 JAN 2027",
      tagline:"INTO THE UNKNOWN",background:"bg_cinema_festive",
      films:[["JOURNEY 2","2012 · THE MYSTERIOUS ISLAND"],["THE MARTIAN","2015 · SCI-FI / ADVENTURE"]],
      pl:[
        [17,"00:30","Aston Villa","Man United"],
        [16,"19:30","Coventry","Everton"],[16,"22:00","Chelsea","Sunderland"],
        [16,"22:00","Hull City","Arsenal"],[16,"22:00","Liverpool","Crystal Palace"],
        [16,"22:00","Man City","Nottingham Forest"],[16,"22:00","Newcastle","Fulham"],
        [17,"21:00","Bournemouth","Ipswich"]
      ],
      bbl:[
        [11,"15:15","Sydney Thunder","Melbourne Stars"],
        [12,"15:15","Adelaide Strikers","Hobart Hurricanes"],
        [13,"15:15","Perth Scorchers","Melbourne Renegades"],
        [14,"15:15","Melbourne Stars","Hobart Hurricanes"],
        [15,"15:15","Sydney Sixers","Sydney Thunder"],
        [16,"12:00","Adelaide Strikers","Perth Scorchers"],
        [16,"15:15","Melbourne Renegades","Melbourne Stars"]
      ]
    }
  ];
  return weeks.flatMap((week,index)=>{
    const common={archiveWeek:week.start,format:"portrait"};
    const sports={...R.referenceSports(),...common,week:week.label,
      background:index?"bg_derby":"bg_stadium",featureId:"pl-0"};
    sports.sections=sports.sections.filter(section=>week[section.id]).map(section=>({
      ...section,
      rows:week[section.id].map(([day,time,home,away],i)=>({
        id:section.id+"-"+i,home,away,time,enabled:true,
        date:["SUN","MON","TUE","WED","THU","FRI","SAT"][new Date(Date.UTC(2027,0,day)).getUTCDay()]+", JAN "+day,
        homeLogo:catalog.find(home,section).key,awayLogo:catalog.find(away,section).key
      }))
    }));
    const movie={...R.clone(R.MOVIE),...common,theme:"classic",date:week.date,
      tagline:week.tagline,background:week.background,entry:"CINEMA",popcorn:"DOUBLE BILL",
      films:week.films.map(([name,subtitle],i)=>({
        id:"film"+(i+1),name,subtitle,time:i?"21:30":"19:00",art:"january_film_"+(index*2+i)
      }))};
    return [
      {mode:"sports",state:sports,name:"Sports · "+week.label,
       summary:"Premier League · Big Bash League",detail:"Trận chọn lọc theo giờ Việt Nam. Cần duyệt các trận muộn và rạng sáng."},
      {mode:"movie",state:movie,name:"Movie Night · "+week.tagline,
       summary:week.films.map(([name])=>name).join(" · "),detail:"Lịch đề xuất · Thứ Tư 19:00 & 21:30."}
    ].map(p=>({...p,id:"weekly-"+p.mode+"-"+week.start,weekStart:week.start,prepared:true,proposal:true}));
  });
}
