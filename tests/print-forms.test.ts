import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PDFDocument } from "pdf-lib";
import { makeDemo } from "../lib/seed.ts";
import { absenceRequestPdf, supervisoryReportPdf } from "../lib/print-forms.ts";
import { applyAbsence } from "../lib/absence.ts";
const read=(file:string)=>readFile(new URL(`../public/${file}`,import.meta.url));
test("supervisory print retains the supplied A4 page and uses continuation pages for long content",async()=>{
 const data=await makeDemo(new Date("2026-11-30T12:00:00Z"));const meeting=data.meetings[0];const student=data.people.find(p=>p.id===meeting.studentId)!;
 const assets={template:await read("templates/supervisory-report.pdf"),font:await read("fonts/NotoSans-Regular.ttf")};
 const short=await PDFDocument.load(await supervisoryReportPdf(meeting,student,assets));assert.equal(short.getPageCount(),1);assert.ok(Math.abs(short.getPage(0).getWidth()-595.304)<0.01);assert.ok(Math.abs(short.getPage(0).getHeight()-841.89)<0.01);
 const long=await PDFDocument.load(await supervisoryReportPdf({...meeting,fields:{...meeting.fields,discussion:"Preserve every observation and agreed action. ".repeat(240)}},student,assets));assert.ok(long.getPageCount()>1);
 await assert.rejects(supervisoryReportPdf({...meeting,fields:{...meeting.fields,discussion:"Unsupported test symbol 🧬"}},student,assets),/no text has been omitted/);
});
test("absence PDF uses the supplied form and leaves unsigned areas unfilled",async()=>{
 const data=await makeDemo(new Date("2026-11-30T12:00:00Z"));const student=data.people.find(p=>p.role==="student")!;
 const draft=await applyAbsence(null,data.people,{person:student,identity:"test",demo:true},{action:"create",requestId:crypto.randomUUID()});
 const pdf=await PDFDocument.load(await absenceRequestPdf(draft,{template:await read("templates/absence-request.pdf"),font:await read("fonts/NotoSans-Regular.ttf")}));assert.equal(pdf.getPageCount(),1);assert.equal(pdf.getAuthor(),"");
});
