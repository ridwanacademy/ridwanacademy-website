// Quick-import reader: the common ways quizzes are written must still be understood.
global.window={};require("../app/quizimport.js");const P=window.RQuiz;let bad=0;
const check=(name,txt,want)=>{const r=P.fromText(txt);const got=r.questions.map(q=>[q.type,[].concat(q.key).join("+")]);const ok=JSON.stringify(got)===JSON.stringify(want);if(!ok){bad++;console.log("❌",name,JSON.stringify(got),"expected",JSON.stringify(want))}else console.log("✅",name)};
check("answer line",`Quiz\n1. Q one?\nA. a1\nB. a2\nAnswer: B\n2. T or F\nTrue\nFalse\nAnswer: True`,[[0,"a2"],[1,"True"]]);
check("star and key at end",`Quiz\n1. Q?\na) x\nb) y *\n2. Two right?\na) p ✓\nb) q\nc) r ✓\n3- Last?\nA- m\nB- n\nAnswer key\n3-A`,[[0,"y"],[4,"p+r"],[0,"m"]]);
check("arabic",`اختبار\n١- سؤال؟\nأ) واحد\nب) اثنان\nالجواب: ب`,[[0,"اثنان"]]);
check("google forms copy",`Title\nWhich one?\nRed\nBlue *\nWhy?\nBecause\nReason *`,[[0,"Blue"],[0,"Reason"]]);
process.exit(bad?1:0);
