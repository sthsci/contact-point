import { test } from "node:test";
import assert from "node:assert/strict";
import { applyAbsence, cleanAbsence, digestAbsence, canReadAbsence } from "../lib/absence.ts";
import type { AbsenceRequest } from "../lib/absence.ts";
import type { Session } from "../lib/domain.ts";
import { makeDemo } from "../lib/seed.ts";
const now=new Date("2026-11-30T12:00:00Z");
async function fixture(){const data=await makeDemo(now);const session=(id:string):Session=>({person:data.people.find(p=>p.id===id)!,identity:`test-${id}`,demo:true});const student=session("student"),supervisor=session("supervisor"),admin=session("admin");const draft=await applyAbsence(null,data.people,student,{action:"create",requestId:crypto.randomUUID()},now);const fields={from:"2026-12-20",to:"2026-12-30",returnUnknown:false,daysRequested:1};const sign=(s:Session)=>({name:s.person.name,method:"typed",consent:true});const submitted=await applyAbsence(draft,data.people,student,{action:"submit",revision:draft.revision,fields,signature:sign(student)},now);return{data,student,supervisor,admin,draft,submitted,sign,session};}
test("absence follows student, supervisor and administrator stages; notification must be explicitly confirmed",async()=>{
 const f=await fixture();assert.equal(f.submitted.fields.daysRequested,11);assert.equal(f.submitted.status,"awaiting_supervisor");
 await assert.rejects(applyAbsence(f.submitted,f.data.people,f.admin,{action:"record",revision:f.submitted.revision,signature:f.sign(f.admin)},now),/Supervisor approval/);
 const approved=await applyAbsence(f.submitted,f.data.people,f.supervisor,{action:"approve",revision:f.submitted.revision,signature:f.sign(f.supervisor)},now);
 assert.equal(approved.status,"awaiting_admin");assert.equal(approved.studentSignature!.digest,approved.supervisorSignature!.digest);
 await assert.rejects(applyAbsence(approved,f.data.people,f.admin,{action:"record",revision:approved.revision,signature:f.sign(f.admin)},now),/Confirm that/);
 const recorded=await applyAbsence(approved,f.data.people,f.admin,{action:"record",revision:approved.revision,signature:f.sign(f.admin),notification:{confirmed:true,date:"2026-11-30",reference:"Fictional acceptance reference"}},now);
 assert.equal(recorded.status,"recorded");assert.equal(recorded.adminSignature!.digest,await digestAbsence(recorded));assert.equal(recorded.notification!.reference,"Fictional acceptance reference");
 await assert.rejects(applyAbsence(recorded,f.data.people,f.student,{action:"save",revision:recorded.revision,fields:f.submitted.fields},now),/locked/);
 const amended=await applyAbsence(recorded,f.data.people,f.student,{action:"amend",revision:recorded.revision,feedback:"Return date changed"},now);
 assert.equal(amended.status,"draft");assert.equal(amended.studentSignature,undefined);assert.equal(amended.adminSignature,undefined);assert.equal(amended.notification,undefined);assert.equal(amended.history.at(-1)!.snapshot!.adminSignature!.digest,recorded.adminSignature!.digest);
});
test("absence roles, unrelated accounts and stale revisions cannot bypass review",async()=>{
 const f=await fixture();const unrelated=f.session("supervisor-2");assert.equal(canReadAbsence(f.submitted,unrelated),false);
 for(const s of [f.student,f.admin,unrelated])await assert.rejects(applyAbsence(f.submitted,f.data.people,s,{action:"approve",revision:f.submitted.revision,signature:f.sign(s)},now));
 await assert.rejects(applyAbsence(f.submitted,f.data.people,f.supervisor,{action:"approve",revision:1,signature:f.sign(f.supervisor)},now),/changed/);
 const changed=structuredClone(f.submitted);changed.fields.to="2027-01-01";
 await assert.rejects(applyAbsence(changed,f.data.people,f.supervisor,{action:"approve",revision:changed.revision,signature:f.sign(f.supervisor)},now),/no longer matches/);
 await assert.rejects(applyAbsence(null,f.data.people,f.admin,{action:"create",requestId:crypto.randomUUID()},now),/Only students/);
});
test("unknown return dates are supported and date/day errors are rejected",()=>{
 assert.deepEqual(cleanAbsence({from:"2026-12-20",to:"",returnUnknown:true,daysRequested:12},true),{from:"2026-12-20",to:"",returnUnknown:true,daysRequested:12});
 for(const fields of [{from:"2026-02-30",to:"2026-03-01",returnUnknown:false,daysRequested:1},{from:"2026-12-20",to:"2026-12-19",returnUnknown:false,daysRequested:1},{from:"2026-12-20",to:"",returnUnknown:false,daysRequested:1},{from:"2026-12-20",to:"",returnUnknown:true,daysRequested:0},{from:"2026-12-20",to:"2026-12-21",returnUnknown:true,daysRequested:2}])assert.throws(()=>cleanAbsence(fields,true));
});
test("corrections archive signatures and require a fresh student signature; withdrawal retains history",async()=>{
 const f=await fixture();const returned=await applyAbsence(f.submitted,f.data.people,f.supervisor,{action:"return",revision:f.submitted.revision,feedback:"Confirm the return date."},now);
 assert.equal(returned.status,"returned");assert.equal(returned.studentSignature,undefined);assert.equal(returned.history.at(-1)!.snapshot!.studentSignature!.digest,f.submitted.studentSignature!.digest);
 const revised=await applyAbsence(returned,f.data.people,f.student,{action:"submit",revision:returned.revision,fields:{...returned.fields,to:"2026-12-31"},signature:f.sign(f.student)},now);
 assert.notEqual(revised.studentSignature!.digest,f.submitted.studentSignature!.digest);
 const withdrawn=await applyAbsence(revised,f.data.people,f.student,{action:"withdraw",revision:revised.revision},now);assert.equal(withdrawn.status,"withdrawn");assert.ok(withdrawn.history.length>revised.history.length);
 const declined=await applyAbsence(f.submitted,f.data.people,f.supervisor,{action:"decline",revision:f.submitted.revision,feedback:"Dates not approved."},now);assert.equal(declined.status,"declined");assert.equal(declined.feedback,"Dates not approved.");
});
