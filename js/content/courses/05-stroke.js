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
// RACE practice patients (raceclip): cases, clips, cue times and scores from the user's activity "RACE Score the Patient".
// Weak side per clip (checked 2026-12-29): face droop, gaze and arm 2 show the LEFT side; arm 1, leg 1 and leg 2 the RIGHT side. So each patient is put together from clips of one side:
// left (agnosia) = 1, 2, 3; right (aphasia) = 4, 9; no weakness (aphasia) = 5, 8 (8: the case was written to match the video, 2026-12-29: gaze to his right, no weakness, closes his eyes but makes no fist). A third number in cue = the video the clip comes from. Never mix sides when changing a patient.
// win: mid (>8 to <24 h, RACE decides) | early | late (time alone, no video). test: 0 aphasia, 1 agnosia. cue = [start, end] s of each item in vid/stroke/patient<id>.mp4.
// Patients 2 and 5 originally "woke" with the symptoms; that is left out here, because CPG 3.1 p.64 treats a wake-up stroke as P1 without RACE.
const RACE_PT=[
 {id:1,win:"mid",who:"67-year-old male",lkw:"23:00 last night (8½ hours ago)",story:"His wife found him slumped on the sofa at 07:30 this morning.",bef:"left facial droop, left arm weakness",test:1,score:{face:2,arm:2,leg:0,gaze:1,cort:2},cue:{face:[.5,6.9],arm:[6.9,28.1],leg:[22.1,57,3],gaze:[34.5,78.1],cort:[78.17,97.6]}},
 {id:2,win:"mid",who:"54-year-old male",lkw:"02:00 (12 hours ago)",story:"He couldn't use his left arm properly at 14:00.",bef:"left arm weakness, mild facial droop",test:1,score:{face:1,arm:2,leg:0,gaze:1,cort:1},cue:{face:[.5,4.7],arm:[7.07,28.25,4],leg:[22.1,57,3],gaze:[28.5,72.1],cort:[72.17,88.77]}},
 {id:3,win:"mid",who:"72-year-old male",lkw:"09:00 this morning (10 hours ago)",story:"At a family gathering at 19:00, his family noticed his face looked different.",bef:"facial droop, left arm weakness",test:1,score:{face:1,arm:2,leg:0,gaze:0,cort:0},cue:{face:[.5,4.7],arm:[7.07,28.25,4],leg:[22.1,57],gaze:[57.03,76.8],cort:[61.53,78.97,4]}},
 {id:4,win:"mid",who:"61-year-old male",lkw:"16:00 yesterday (16 hours ago)",story:"A colleague found him at his desk at 08:00, unable to stand.",bef:"right arm and leg weakness",test:0,score:{face:0,arm:1,leg:1,gaze:0,cort:2},cue:{face:[.5,7.05],arm:[6.9,24.25,9],leg:[22.1,28.5,2],gaze:[41.77,61.5],cort:[82.47,89.5,5]}},
 {id:5,win:"mid",who:"58-year-old male",lkw:"22:00 last night (9 hours ago)",story:"His family say he is not making sense.",bef:"confused speech, not following instructions, no arm or leg weakness",test:0,score:{face:0,arm:0,leg:0,gaze:0,cort:2},cue:{face:[.5,7.05],arm:[7.07,27.75],leg:[27.77,62.7],gaze:[62.7,82.45],cort:[82.47,89.5]}},
 {id:8,win:"mid",who:"63-year-old male",lkw:"21:00 last night (11 hours ago)",story:"At breakfast his wife noticed he was not looking at her and was slow to respond.",bef:"eyes and speech affected, no arm or leg weakness",test:0,score:{face:0,arm:0,leg:0,gaze:1,cort:1},cue:{face:[.5,7.05],arm:[7.07,27.75],leg:[27.77,62.7],gaze:[62.7,106.35],cort:[106.37,114.07]}},
 {id:9,win:"mid",who:"69-year-old male",lkw:"08:00 yesterday (23 hours ago)",story:"His daughter found him on the bathroom floor at 07:00.",bef:"right arm and leg weakness",test:0,score:{face:0,arm:1,leg:2,gaze:0,cort:2},cue:{face:[.5,7.05,4],arm:[6.9,24.25],leg:[24.27,37.75],gaze:[41.77,61.5,4],cort:[82.47,89.5,5]}},
 {id:6,win:"early",who:"65-year-old male",lkw:"3 hours ago (witnessed onset)",story:"A colleague saw his face suddenly droop and his speech become slurred during a meeting.",bef:"left facial droop, slurred speech"},
 {id:7,win:"late",who:"70-year-old male",lkw:"08:00 yesterday (26 hours ago)",story:"His son visited at 10:00 and found him weak on one side.",bef:"left arm drift, mild facial droop"},
 {id:10,win:"early",who:"56-year-old male",lkw:"13:30 today (7½ hours ago)",story:"His left arm went weak at 13:30. His wife called the ambulance at 21:00.",bef:"left arm weakness"}];
COURSES.push(
 { id:"stroke", title:"Stroke", category:"Module 4", hue:"--c-stroke", icon:"stroke", minutes:35, requires:["intro"],
   desc:"The changed time window, the destination and priority tree, and RACE.",
   coverage:"CPG 3.1",
   units:[
    {title:"Updates", lessons:[
     {id:"st-0", title:"What Changed?", steps:[
      {type:"today", who:"Stroke", sit:"Last known well 10 hours ago", sub:"BEFAST positive", short:"Last known well 10 hours ago", prompt:"BEFAST positive, last known well 10 hours ago: what decides the destination?", options:["Time alone: P1 to HGH ED","The RACE score","Time alone: P2 to HGH ED"], old:0, answer:1,
       was:"Under 15 hours: P1 to HGH ED", now:"Between 8 and 24 hours, perform RACE. 5 or more: P1 to HGH ED with prenotification. Under 5: P2 to the nearest appropriate ED", src:"CPG 3.1 p.64 (v2.5 p.59)"},
      {type:"today", who:"Stroke", sit:"Last known well 18 hours ago", sub:"BEFAST positive", short:"Last known well 18 hours ago", prompt:"BEFAST positive, last known well 18 hours ago: could this patient still go P1?", options:["Yes, if RACE is 5 or more","No, always P2 after 15 hours","Yes, always P1 under 24 hours"], old:1, answer:0,
       was:"Over 15 hours: always P2", now:"Yes. RACE 5 or more: P1 to HGH ED with prenotification", src:"CPG 3.1 p.64 (v2.5 p.59)"},
      {type:"today", who:"Stroke", sit:"Last known well 30 hours ago", sub:"BEFAST positive", short:"Last known well 30 hours ago", prompt:"BEFAST positive, last known well 30 hours ago: where do you transport?", options:["P1 to HGH ED with prenotification","P2 to HGH ED with prenotification","P2 to the nearest appropriate ED"], old:1, answer:2,
       was:"P2 to HGH ED with prenotification", now:"24 hours or more: P2 to the nearest appropriate ED. RACE isn't used", src:"CPG 3.1 p.64 (v2.5 p.59)"},
      {type:"todaysum", title:"Your changes"}
     ]}
    ]},
    {title:"Destination", lessons:[
     {id:"st-3", title:"Route Decisions", steps:[
      {type:"treefill", label:"Rebuild the decision tree", title:"Stroke transport destination decision tree", scope:"AP", body:"Drag each decision card into its box, or tap a card and then a box. Not every card belongs in the tree.",
       ...ST_TREE,
       distract:{d15:{t:"P1 to HGH ED if onset under 15 hours",look:"p1",why:"The 15-hour cut-off was removed in v2.6: the onset window decides, and RACE only between 8 and 24 hours.",old:"s15"},
        rall:{t:"Perform RACE for every BEFAST-positive patient",look:"race",why:"RACE is used only for BEFAST-positive patients last known well more than 8 and less than 24 hours ago."}},
       explain:"≤8 hours, or wake-up / unknown onset: P1 to HGH ED with prenotification via CC:E. More than 8 and less than 24 hours: perform RACE (≥5 P1 to HGH ED, <5 P2 to the nearest appropriate ED). 24 hours or more: P2 to the nearest appropriate ED. BEFAST negative: manage according to the clinical condition. The 15-hour cut-off is gone.", src:"CPG 3.1 p.64"},
      {type:"sort", drop:true, label:"Route each patient", scope:"AP", prompt:"Where does each patient go?", bins:["P1 to HGH ED","P2 to nearest ED","Treat per condition"], binTone:["p1","p2","n"], cardLabel:"Patient", tree:ST_TREE,
       cards:[{t:"BEFAST positive, last known well 7 hours ago",img:"sc/pt-st1.jpg",who:"Male · 58",at:"early",b:0,why:"≤8 hours: P1 to HGH ED with prenotification via CC:E."},
        {t:"BEFAST positive, last known well exactly 8 hours ago",img:"sc/pt-st2.jpg",who:"Female · 54",at:"early",b:0,why:"Exactly 8 hours is in the ≤8-hour branch: P1 to HGH ED."},
        {t:"BEFAST positive, last known well 10 hours ago, RACE 6",img:"sc/pt-st3.jpg",who:"Male · 76",at:"hi",b:0,why:">8 to <24 hours with RACE ≥5: P1 to HGH ED with prenotification."},
        {t:"BEFAST positive, last known well 12 hours ago, RACE 3",img:"sc/pt-st4.jpg",who:"Male · 45",at:"lo",old:"s15",ob:0,b:1,why:">8 to <24 hours with RACE <5: P2 to the nearest appropriate ED."},
        {t:"BEFAST positive, last known well exactly 24 hours ago",img:"sc/pt-st7.jpg",who:"Female · 79",at:"late",b:1,why:"≥24 hours: P2 to the nearest appropriate ED. RACE isn't used."},
        {t:"BEFAST positive, woke up with the symptoms, onset unknown",img:"sc/pt-st6.jpg",who:"Male · 61",at:"wake",b:0,why:"Wake-up or unknown onset is treated as acute: P1 to HGH ED with prenotification."},
        {t:"BEFAST negative: no balance, vision, face, arm or speech change",img:"sc/pt-st5.jpg",who:"Male · 63",at:"neg",b:2,why:"BEFAST negative: manage according to the clinical condition."}],
       explain:"≤8 hours, or wake-up / unknown onset: P1 to HGH ED with prenotification via CC:E. >8 to <24 hours: RACE decides (≥5 P1 to HGH ED, <5 P2 to the nearest appropriate ED). ≥24 hours: P2 to the nearest appropriate ED. BEFAST negative: manage according to the clinical condition.", src:"CPG 3.1 p.64"}
     ]}
    ]},
    {title:"RACE", lessons:[
     {id:"st-1", title:"RACE Video", steps:[
      // hidden (user, 2026-12-29): the HMCAS video replaces the YouTube video of Circular AS/SC 26-56
      {type:"video", hide:true, title:"Required RACE video", scope:"AP", body:"Circular AS/SC 26-56 requires all crews to watch this RACE educational video. Watching it is recorded separately and does not by itself show accurate scoring.",
       url:"https://youtu.be/9-65gGKgx_k?si=fyOk2lX7LI0lJ4PY", src:"Circular p.2"},
      {type:"watch", title:"Performing the RACE assessment", scope:"AP", body:"How to perform each RACE item and score the patient's response.", file:"vid/stroke/race-video.mp4", poster:"vid/stroke/race-video.jpg", mins:10, src:"CPG 3.1 p.63"}
     ]},
     {id:"st-2", title:"RACE Guided Practice", steps:[
      {type:"read", title:"The RACE scale", scope:"AP", visual:"race", body:"RACE (Rapid Arterial oCclusion Evaluation) is used with BEFAST to spot a likely <b>large vessel occlusion</b>. It decides the destination only for BEFAST-positive patients last known well <b>more than 8 and less than 24 hours</b> ago.", src:"CPG 3.1 pp.63–64"},
      {type:"raceclip", mode:"guided", label:"Guided practice", title:"Score each RACE item", scope:"AP", patients:[1], src:"CPG 3.1 pp.63–64; HMCAS RACE video"}
     ]},
     {id:"st-rb", title:"RACE Practice", steps:[
      {type:"raceclip", mode:"solo", title:"Score the patient", scope:"AP", patients:[2,3,4,5,8,9,6,7,10], goal:5, src:"CPG 3.1 pp.63–64; HMCAS RACE video"}
     ]}
    ]},
    {title:"Module check", lessons:[{id:"st-x", title:"Stroke Check", mode:"exit", bank:"stroke"}]}
   ]},

);
