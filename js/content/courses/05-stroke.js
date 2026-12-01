// CPG 3.1 p.64 stroke transport destination decision tree, shared by the treefill step (rebuild it) and the route sort (route lights up).
// layout = CPG layout (8 columns); for = the routes a box belongs to
const ST_TREE={cards:{p1:"P1 to HGH ED",p2:"P2 to nearest appropriate ED",race:"Perform RACE",mng:"Manage according to the clinical condition"},
 rows:[{h:"Suspected stroke: perform BEFAST"},
        {id:"neg",c:"BEFAST negative",a:"mng",why:"A BEFAST-negative patient isn't on the stroke pathway: manage according to the clinical condition."},
        {h:"BEFAST positive: when was the patient last known well?",lvl:1},
        {id:"early",c:"8 hours or less",a:"p1",lvl:1,why:"Within 8 hours RACE isn't needed: update CC:E, prenotify and transport P1 to HGH ED."},
        {id:"wake",c:"Wake-up or unknown onset",a:"p1",lvl:1,why:"Wake-up or unknown onset is treated as an acute stroke: P1 to HGH ED."},
        {id:"mid",c:"More than 8 and less than 24 hours",a:"race",lvl:1,why:"This is the only window where RACE is used: perform RACE first."},
        {id:"hi",c:"RACE 5 or more",a:"p1",lvl:2,why:"RACE ≥5 suggests a large vessel occlusion: P1 to HGH ED."},
        {id:"lo",c:"RACE under 5",a:"p2",lvl:2,why:"RACE <5: P2 to the nearest appropriate ED."},
        {id:"late",c:"24 hours or more",a:"p2",lvl:1,why:"24 hours or more: P2 to the nearest appropriate ED. RACE isn't used."}],
 layout:[{t:"Suspected stroke",g:"1/4/2/6"},{arr:"d",g:"2/4/3/6"},
        {t:"Perform BEFAST",g:"3/4/4/6"},{arr:"r",g:"3/6/4/7"},{t:"BEFAST negative",k:"green",g:"3/7/4/9",for:["neg"]},
        {arr:"d",g:"4/4/5/6"},{arr:"d",g:"4/7/5/9"},
        {t:"BEFAST positive",k:"red",g:"5/4/6/6",for:["wake","early","mid","hi","lo","late"]},{slot:"neg",g:"5/7/6/9"},
        {arr:"d",g:"6/4/7/6"},{t:"Determine symptom onset / last known well",g:"7/4/8/6"},
        {bus:[12.5,37.5,62.5,87.5],g:"8/1/9/9"},
        {t:"Wake-up stroke or unknown onset",k:"amber",g:"9/1/10/3",for:["wake"]},{t:"Onset / last known well <b>≤8 hrs</b>",k:"red",g:"9/3/10/5",for:["early"]},{t:"Onset / last known well <b>&gt;8 hrs &amp; &lt;24 hrs</b>",k:"amber",g:"9/5/10/7",for:["mid","hi","lo"]},{t:"Onset / last known well <b>≥24 hrs</b>",k:"amber",g:"9/7/10/9",for:["late"]},
        {arr:"d",g:"10/1/11/3"},{arr:"d",g:"10/3/11/5"},{arr:"d",g:"10/5/11/7"},{arr:"d",g:"10/7/11/9"},
        {slot:"wake",g:"11/1/12/3"},{slot:"early",g:"11/3/12/5"},{slot:"mid",g:"11/5/12/7"},{slot:"late",g:"11/7/12/9"},
        {diag:1,g:"12/4/13/8"},
        {t:"RACE ≥ 5",k:"red",g:"13/4/14/6",for:["hi"]},{t:"RACE &lt; 5",k:"amber",g:"13/6/14/8",for:["lo"]},
        {arr:"d",g:"14/4/15/6"},{arr:"d",g:"14/6/15/8"},
        {slot:"hi",g:"15/4/16/6"},{slot:"lo",g:"15/6/16/8"},
        {t:"Wake-up or unknown-onset stroke should be treated as an acute stroke and transported P1 to HGH ED. RACE positive is defined as a RACE score of ≥5.",k:"note",g:"16/1/17/9"}]};
COURSES.push(
 { id:"stroke", title:"Stroke", category:"Module 4", hue:"--c-stroke", icon:"stroke", minutes:25, requires:["intro"],
   desc:"The changed time window, the destination and priority tree, and RACE.",
   coverage:"CPG 3.1",
   units:[
    {title:"Destination", lessons:[
     {id:"st-3", title:"Route Decisions", steps:[
      {type:"treefill", label:"Rebuild the decision tree", title:"Stroke transport destination decision tree", scope:"AP", body:"Drag each decision card into its box, or tap a card and then a box. Not every card belongs in the tree.",
       ...ST_TREE,
       distract:{d15:{t:"P1 to HGH ED if onset under 15 hours",look:"p1",why:"The 15-hour cut-off was removed in v2.6: the onset window decides, and RACE only between 8 and 24 hours.",old:"D8"},
        rall:{t:"Perform RACE for every BEFAST-positive patient",look:"race",why:"RACE is used only for BEFAST-positive patients last known well more than 8 and less than 24 hours ago."}},
       explain:"≤8 hours, or wake-up / unknown onset: P1 to HGH ED with prenotification via CC:E. More than 8 and less than 24 hours: perform RACE (≥5 P1 to HGH ED, <5 P2 to the nearest appropriate ED). 24 hours or more: P2 to the nearest appropriate ED. BEFAST negative: manage according to the clinical condition. The 15-hour cut-off is gone.", src:"CPG 3.1 p.64"},
      {type:"sort", drop:true, label:"Route each patient", scope:"AP", prompt:"Where does each patient go?", bins:["P1 to HGH ED","P2 to nearest ED","Treat per condition"], binTone:["p1","p2","n"], cardLabel:"Patient", tree:ST_TREE,
       cards:[{t:"BEFAST positive, last known well 7 hours ago",img:"sc/pt-st1.jpg",who:"Male · 58",at:"early",b:0,why:"≤8 hours: P1 to HGH ED with prenotification via CC:E."},
        {t:"BEFAST positive, last known well exactly 8 hours ago",img:"sc/pt-st2.jpg",who:"Female · 54",at:"early",b:0,why:"Exactly 8 hours is in the ≤8-hour branch: P1 to HGH ED."},
        {t:"BEFAST positive, last known well 10 hours ago, RACE 6",img:"sc/pt-st3.jpg",who:"Male · 76",at:"hi",b:0,why:">8 to <24 hours with RACE ≥5: P1 to HGH ED with prenotification."},
        {t:"BEFAST positive, last known well 12 hours ago, RACE 3",img:"sc/pt-st4.jpg",who:"Male · 45",at:"lo",old:"D8",ob:0,b:1,why:">8 to <24 hours with RACE <5: P2 to the nearest appropriate ED."},
        {t:"BEFAST positive, last known well exactly 24 hours ago",img:"sc/pt-st7.jpg",who:"Female · 79",at:"late",b:1,why:"≥24 hours: P2 to the nearest appropriate ED. RACE isn't used."},
        {t:"BEFAST positive, woke up with the symptoms, onset unknown",img:"sc/pt-st6.jpg",who:"Male · 61",at:"wake",b:0,why:"Wake-up or unknown onset is treated as acute: P1 to HGH ED with prenotification."},
        {t:"BEFAST negative: no balance, vision, face, arm or speech change",img:"sc/pt-st5.jpg",who:"Male · 63",at:"neg",b:2,why:"BEFAST negative: manage according to the clinical condition."}],
       explain:"≤8 hours, or wake-up / unknown onset: P1 to HGH ED with prenotification via CC:E. >8 to <24 hours: RACE decides (≥5 P1 to HGH ED, <5 P2 to the nearest appropriate ED). ≥24 hours: P2 to the nearest appropriate ED. BEFAST negative: manage according to the clinical condition.", src:"CPG 3.1 p.64"}
     ]}
    ]},
    {title:"RACE", lessons:[
     {id:"st-1", title:"RACE Video", steps:[
      {type:"video", title:"Required RACE video", scope:"AP", body:"Circular AS/SC 26-56 requires all crews to watch this RACE educational video. Watching it is recorded separately and does not by itself show accurate scoring.",
       url:"https://youtu.be/9-65gGKgx_k?si=fyOk2lX7LI0lJ4PY", src:"Circular p.2"},
      {type:"watch", title:"Performing the RACE assessment", scope:"AP", body:"How to perform each RACE item and score the patient's response.", src:"CPG 3.1 p.63"}
     ]},
     {id:"st-2", title:"RACE Guided Practice", steps:[
      {type:"read", title:"The RACE scale", scope:"AP", visual:"race", body:"RACE (Rapid Arterial oCclusion Evaluation) is used with BEFAST to spot a likely <b>large vessel occlusion</b>. It decides the destination only for BEFAST-positive patients last known well <b>more than 8 and less than 24 hours</b> ago.", src:"CPG 3.1 pp.63–64"},
      // PLACEHOLDER scores: replace with the instructor's label for each clip of patient A
      {type:"raceclip", mode:"guided", label:"Guided practice · Patient A", title:"Score each RACE item", scope:"AP", patient:"A", side:"right", placeholder:true,
       case:"Suspected stroke with right-sided weakness. Watch each clip and score the response.", score:{face:1,arm:2,leg:1,gaze:1,cort:1},
       pending:["Placeholder: the clips and their labelled scores are not in yet. Clips go in vid/stroke/ named by patient and item, e.g. A_face.mp4, A_arm.mp4, A_leg.mp4, A_gaze.mp4, A_cort.mp4; replace score with the instructor's label for each clip."], src:"CPG 3.1 p.63"}
     ]},
     {id:"st-rb", title:"RACE Practice", steps:[
      // PLACEHOLDER scores: replace with the instructor's label for each clip of patient B
      {type:"raceclip", mode:"solo", label:"Practice · Patient B", title:"Score RACE on your own", scope:"AP", patient:"B", side:"left", placeholder:true, route:{lkw:"14 hours ago"},
       case:"Suspected stroke with left-sided weakness, BEFAST positive. Watch each clip and score the response.", score:{face:2,arm:1,leg:0,gaze:0,cort:1},
       pending:["Placeholder: the clips and their labelled scores are not in yet. Clips go in vid/stroke/ named by patient and item, e.g. A_face.mp4, A_arm.mp4, A_leg.mp4, A_gaze.mp4, A_cort.mp4; replace score with the instructor's label for each clip."], src:"CPG 3.1 pp.63–64"}
     ]}
    ]},
    {title:"Module check", lessons:[{id:"st-x", title:"Stroke Check", mode:"exit", bank:"stroke"}]}
   ]},

);
