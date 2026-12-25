// Tests app/firestore.rules with invented people. Run by GitHub: firebase emulators:exec "node test.mjs"
import {initializeTestEnvironment as init,assertSucceeds as ok,assertFails as no} from '@firebase/rules-unit-testing';
import {doc,getDoc,setDoc,updateDoc,deleteDoc,collection,query,where,getDocs} from 'firebase/firestore';
import fs from 'fs';
const env=await init({projectId:'demo-ridwan',firestore:{rules:fs.readFileSync(new URL('../../app/firestore.rules',import.meta.url),'utf8'),host:'127.0.0.1',port:8080}});
const D='2027-01-10';
await env.withSecurityRulesDisabled(async c=>{const d=c.firestore(),s=(p,x)=>setDoc(doc(d,p),x);
 for(const [u,r] of [['ad','admin'],['pr','principal'],['t1','teacher'],['t2','teacher'],['t3','teacher'],['pa','parent'],['px','parent'],['st','student']])await s('users/'+u,{role:r,name:u,email:u+'@x.co',perms:r==='principal'?['students','classes']:[]});
 await s('students/s1',{name:'One',teacherUids:['t1'],parentEmails:['pa@x.co'],studentEmail:'st@x.co'});await s('students/s2',{name:'Two',teacherUids:['t3'],parentEmails:['px@x.co'],studentEmail:''});
 await s('classes/c1',{name:'C1',teacherUid:'t1',studentIds:['s1']});await s('classes/c2',{name:'C2',teacherUid:'t3',studentIds:['s2']});
 await s('subs/c1_'+D,{classId:'c1',date:D,uid:'t2',teacherUid:'t1',sids:['s1'],roster:[]});
 await s('subteach/c1_fiqh',{cid:'c1',sub:'fiqh',uid:'t1',ct:'t1',sids:['s1']});
 await s('absreq/a1',{sid:'s1',teacherUids:['t1'],parentEmails:['pa@x.co','st@x.co'],from:D,to:D,reason:'x',state:'new',by:'pa',at:1})});
const as=u=>env.authenticatedContext(u,{email:u+'@x.co'}).firestore(),anon=env.unauthenticatedContext().firestore();let n=0,bad=0;
const t=async(name,p)=>{n++;try{await p;console.log('ok   '+name)}catch(e){bad++;console.log('FAIL '+name+' · '+String(e.message).slice(0,200))}};
const les=(o={})=>({classId:'c1',className:'C1',date:D,sid:'s1',teacherUid:'t1',subUid:'t2',att:'P',parentEmails:['pa@x.co'],...o}),L=(d,x,id)=>setDoc(doc(d,'lessons/'+(id||`${x.classId}_${x.date}_${x.sid}`)),x);
// substitute teacher
await t('substitute records the assigned class and day',ok(L(as('t2'),les())));
await t('substitute reads what he recorded',ok(getDocs(query(collection(as('t2'),'lessons'),where('classId','==','c1'),where('subUid','==','t2')))));
await t('substitute saves the register',ok(setDoc(doc(as('t2'),'attendance/c1_'+D),{classId:'c1',date:D,records:{},teacherUid:'t1',subUid:'t2'})));
await t('substitute: another day refused',no(L(as('t2'),les({date:'2027-01-11'}))));
await t('substitute: another class refused',no(L(as('t2'),les({classId:'c2',sid:'s2',teacherUid:'t3'}))));
await t('substitute: student outside the class refused',no(L(as('t2'),les({sid:'s2'}))));
await t('substitute: another lesson id refused',no(L(as('t2'),les(),'c2_x_s2')));
await t('substitute cannot take the class over',no(L(as('t2'),les({teacherUid:'t2'}))));
await t('another teacher cannot pose as substitute',no(L(as('t3'),les({subUid:'t3'}))));
await t('substitute cannot read the student file',no(getDoc(doc(as('t2'),'students/s1'))));
await t('substitute reads his assignment',ok(getDocs(query(collection(as('t2'),'subs'),where('uid','==','t2')))));
await t('others cannot read the assignment',no(getDoc(doc(as('t3'),'subs/c1_'+D))));
await t('family cannot read the assignment',no(getDoc(doc(as('pa'),'subs/c1_'+D))));
await t('teacher cannot assign a substitute',no(setDoc(doc(as('t2'),'subs/c2_'+D),{classId:'c2',date:D,uid:'t2',teacherUid:'t3',sids:['s2']})));
await t('Admin assigns a substitute',ok(setDoc(doc(as('ad'),'subs/c2_'+D),{classId:'c2',date:D,uid:'t1',teacherUid:'t3',sids:['s2']})));
await t('Principal (view only) cannot assign',no(setDoc(doc(as('pr'),'subs/c1_2027-02-01'),{uid:'t2'})));
// class teacher as before
await t('class teacher records his class',ok(L(as('t1'),{...les({date:'2027-01-12'}),subUid:''})));
await t('class teacher sees and corrects the substitute lesson',ok(updateDoc(doc(as('t1'),`lessons/c1_${D}_s1`),{trk:1})));
await t('teacher cannot record another class',no(L(as('t1'),les({classId:'c2',sid:'s2',date:'2027-01-13',subUid:''}))));
await t('family reads its lessons',ok(getDocs(query(collection(as('pa'),'lessons'),where('parentEmails','array-contains','pa@x.co')))));
await env.withSecurityRulesDisabled(async c=>{for(const k of ['scores','rewards','trackers','notes','exams','pub','certificates','fees','dms'])for(const [i,e] of [['p1','pa@x.co'],['p2','px@x.co']])await setDoc(doc(c.firestore(),k+'/'+i),{sid:'s1',studentId:'s1',teacherUid:'t1',teacherUids:['t1'],parentEmails:[e]})});
for(const k of ['students','scores','rewards','trackers','notes','exams','pub','certificates','fees','dms']){await t('parent lists own '+k,ok(getDocs(query(collection(as('pa'),k),where('parentEmails','array-contains','pa@x.co')))));await t('parent cannot list all '+k,no(getDocs(collection(as('pa'),k))));await t('parent cannot list another family’s '+k,no(getDocs(query(collection(as('pa'),k),where('parentEmails','array-contains','px@x.co')))))}
await t('other family cannot read them',no(getDoc(doc(as('px'),`lessons/c1_${D}_s1`))));
// make-up classes
const mk=(o={})=>({kind:'makeup',classId:'c1',className:'C1',orig:D,date:'2027-01-14',time:'16:00',state:'set',teacherUid:'t1',by:'t1',...o});
await t('class teacher sets a make-up',ok(setDoc(doc(as('t1'),'dayplan/m_c1'),mk())));
await t('class teacher edits it',ok(setDoc(doc(as('t1'),'dayplan/m_c1'),mk({time:'17:00'}))));
await t('teacher cannot set one for another class',no(setDoc(doc(as('t1'),'dayplan/m_c2'),mk({classId:'c2'}))));
await t('teacher cannot announce a substitute',no(setDoc(doc(as('t1'),'dayplan/s_c1'),mk({kind:'sub'}))));
await t('family sees make-ups',ok(getDocs(query(collection(as('pa'),'dayplan'),where('date','>=',D)))));
await t('visitors see nothing',no(getDocs(collection(anon,'dayplan'))));
await t('family cannot change make-ups',no(deleteDoc(doc(as('pa'),'dayplan/m_c1'))));
await t('class teacher removes it',ok(deleteDoc(doc(as('t1'),'dayplan/m_c1'))));
// absence requests
const ab=(o={})=>({sid:'s1',studentName:'One',teacherUids:['t1'],parentEmails:['pa@x.co','st@x.co'],from:D,to:D,reason:'Ill',state:'new',by:'pa',byName:'pa',at:1,...o});
await t('parent sends a request',ok(setDoc(doc(as('pa'),'absreq/n1'),ab())));
await t('student login sends a request',ok(setDoc(doc(as('st'),'absreq/n2'),ab({by:'st'}))));
await t('parent cannot send for another child',no(setDoc(doc(as('px'),'absreq/n3'),ab({by:'px',parentEmails:['px@x.co']}))));
await t('parent cannot send it already accepted',no(setDoc(doc(as('pa'),'absreq/n4'),ab({state:'yes'}))));
await t('parent cannot accept it',no(updateDoc(doc(as('pa'),'absreq/a1'),{state:'yes',aBy:'pa'})));
await t('family lists its requests',ok(getDocs(query(collection(as('pa'),'absreq'),where('parentEmails','array-contains','pa@x.co')))));
await t('student login lists its requests',ok(getDocs(query(collection(as('st'),'absreq'),where('parentEmails','array-contains','st@x.co')))));
await t('other family cannot read it',no(getDoc(doc(as('px'),'absreq/a1'))));
await t('teacher lists requests',ok(getDocs(query(collection(as('t1'),'absreq'),where('teacherUids','array-contains','t1')))));
await t('other teacher cannot accept',no(updateDoc(doc(as('t3'),'absreq/a1'),{state:'yes',answer:'',aBy:'t3',aName:'',aAt:1})));
await t('teacher cannot change the reason',no(updateDoc(doc(as('t1'),'absreq/a1'),{reason:'z',state:'yes',aBy:'t1'})));
await t('teacher accepts',ok(updateDoc(doc(as('t1'),'absreq/a1'),{state:'yes',answer:'',aBy:'t1',aName:'',aAt:1})));
await t('answered request cannot be withdrawn',no(deleteDoc(doc(as('pa'),'absreq/a1'))));
await t('waiting request can be withdrawn',ok(deleteDoc(doc(as('pa'),'absreq/n1'))));
await t('Admin lists all',ok(getDocs(query(collection(as('ad'),'absreq'),where('to','>=','2026-01-01')))));
// report card marks
const rc=(o={})=>({sid:'s1',yr:'2027',sem:1,shared:false,teacherUids:['t1'],parentEmails:['pa@x.co'],comment:'Good',at:1,...o});
await t('teacher adds a comment to a card',ok(setDoc(doc(as('t1'),'repcards/2027_1_s1'),rc({by:'t1'}))));
await t('teacher cannot create a card with marks',no(setDoc(doc(as('t1'),'repcards/2027_2_s1'),rc({by:'t1',sem:2,marks:{fiqh:{m:90}}}))));
await t('teacher cannot add marks to a card',no(updateDoc(doc(as('t1'),'repcards/2027_1_s1'),{marks:{fiqh:{m:90}},by:'t1'})));
await t('Admin sets marks',ok(updateDoc(doc(as('ad'),'repcards/2027_1_s1'),{marks:{hifz:{m:90}},by:'ad'})));
await t('teacher still edits the comment afterwards',ok(updateDoc(doc(as('t1'),'repcards/2027_1_s1'),{comment:'Better',by:'t1'})));
const sm=(o={})=>({cid:'c1',sub:'fiqh',sid:'s1',yk:'2027',yr:'2027',sem:1,card:'2027_1_s1',uid:'t1',ct:'t1',by:'t1',m:88,x:null,r:'',...o});
await t('assigned subject teacher enters marks',ok(setDoc(doc(as('t1'),'submarks/2027_1_s1_fiqh'),sm())));
await t('unassigned teacher cannot',no(setDoc(doc(as('t3'),'submarks/2027_1_s1_fiqh'),sm({uid:'t3',by:'t3'}))));
console.log(`${n-bad}/${n} passed`);await env.cleanup();process.exit(bad?1:0);
