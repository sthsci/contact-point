import { PDFDocument, PDFFont, PDFPage, rgb } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import type { Meeting, Person, Signature } from "./domain.ts";
import { londonDate } from "./domain.ts";
import type { AbsenceRequest } from "./absence.ts";

export type PrintAssets = { template: Uint8Array; font: Uint8Array };
type Box = { x: number; top: number; width: number; height: number };
type Continued = { label: string; lines: string[] };
const date = (value: string) =>
  value ? value.slice(0, 10).split("-").reverse().join("/") : "";
const shortDate = (value: string) =>
  value
    ? `${value.slice(8, 10)}/${value.slice(5, 7)}/${value.slice(2, 4)}`
    : "";
function normalText(value: string) {
  return value
    .replace(/\r\n?/g, "\n")
    .replace(/\t/g, "    ")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");
}
export function wrapPrintText(
  value: string,
  font: PDFFont,
  size: number,
  width: number,
) {
  const supported = new Set(font.getCharacterSet());
  const text = normalText(value);
  for (const char of text)
    if (char !== "\n" && !supported.has(char.codePointAt(0)!))
      throw new Error(
        `The print font does not support “${char}”. Ask the operator to configure a suitable font; no text has been omitted.`,
      );
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    if (!paragraph) {
      lines.push("");
      continue;
    }
    let line = "";
    for (const word of paragraph.split(/ +/)) {
      const candidate = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, size) <= width) {
        line = candidate;
        continue;
      }
      if (line) {
        lines.push(line);
        line = "";
      }
      for (const char of word) {
        if (line && font.widthOfTextAtSize(line + char, size) > width) {
          lines.push(line);
          line = "";
        }
        line += char;
      }
    }
    lines.push(line);
  }
  return lines;
}
async function initialise(assets: PrintAssets, title: string) {
  const source = await PDFDocument.load(assets.template);
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const [page] = await pdf.copyPages(source, [0]);
  pdf.addPage(page);
  const font = await pdf.embedFont(assets.font, { subset: true });
  pdf.setTitle(title);
  pdf.setAuthor("");
  pdf.setSubject(
    "Generated from the saved application record using the supplied form template",
  );
  return { pdf, page, font, continued: [] as Continued[] };
}
function drawLine(
  page: PDFPage,
  font: PDFFont,
  text: string,
  x: number,
  top: number,
  size: number,
) {
  if (text)
    page.drawText(text, {
      x,
      y: page.getHeight() - top - size,
      size,
      font,
      color: rgb(0, 0, 0),
    });
}
function field(
  page: PDFPage,
  font: PDFFont,
  text: string,
  box: Box,
  label: string,
  continued: Continued[],
  size = 10,
) {
  if (!text) return;
  const lines = wrapPrintText(text, font, size, box.width);
  const capacity = Math.max(1, Math.floor(box.height / (size * 1.25)));
  const overflow = lines.length > capacity;
  const visible = overflow ? lines.slice(0, Math.max(0, capacity - 1)) : lines;
  if (overflow) {
    visible.push("See continuation page.");
    continued.push({ label, lines: wrapPrintText(text, font, 10, 485) });
  }
  visible.forEach((line, index) =>
    drawLine(page, font, line, box.x, box.top + index * size * 1.25, size),
  );
}
function signature(
  page: PDFPage,
  font: PDFFont,
  value: Signature | undefined,
  box: Box,
) {
  if (!value) return;
  if (value.method === "typed") {
    let size = Math.min(10, box.height - 3);
    while (font.widthOfTextAtSize(value.name, size) > box.width && size > 6)
      size -= 0.25;
    if (font.widthOfTextAtSize(value.name, size) > box.width)
      throw new Error(
        "The signature name is too long for the original signature box. Ask the administrator to review the print format.",
      );
    wrapPrintText(value.name, font, size, box.width);
    drawLine(
      page,
      font,
      value.name,
      box.x,
      box.top + (box.height - size) / 2 - 1,
      size,
    );
    return;
  }
  const points = value.strokes.flat();
  if (!points.length) return;
  const minX = Math.min(...points.map((p) => p[0] * 520)),
    maxX = Math.max(...points.map((p) => p[0] * 520));
  const minY = Math.min(...points.map((p) => p[1] * 160)),
    maxY = Math.max(...points.map((p) => p[1] * 160));
  const scale = Math.min(
    box.width / Math.max(1, maxX - minX),
    box.height / Math.max(1, maxY - minY),
  );
  const offsetX = box.x + (box.width - (maxX - minX) * scale) / 2;
  const offsetY = box.top + (box.height - (maxY - minY) * scale) / 2;
  for (const stroke of value.strokes)
    for (let i = 1; i < stroke.length; i++) {
      const transform = (p: number[]) => ({
        x: offsetX + (p[0] * 520 - minX) * scale,
        y: page.getHeight() - offsetY - (p[1] * 160 - minY) * scale,
      });
      page.drawLine({
        start: transform(stroke[i - 1]),
        end: transform(stroke[i]),
        thickness: 0.7,
        color: rgb(0, 0, 0),
      });
    }
}
function finishContinuations(
  pdf: PDFDocument,
  font: PDFFont,
  continued: Continued[],
  identity: string,
  title: string,
) {
  for (const section of continued) {
    let page: PDFPage | undefined;
    let top = 0;
    for (const line of section.lines) {
      if (!page || top > 775) {
        page = pdf.addPage([595.304, 841.89]);
        drawLine(page, font, `${title}: continuation`, 55, 40, 12);
        drawLine(page, font, identity, 55, 62, 9);
        drawLine(page, font, section.label, 55, 87, 11);
        drawLine(page, font, `Page ${pdf.getPageCount()}`, 485, 810, 8);
        top = 110;
      }
      drawLine(page, font, line, 55, top, 10);
      top += 13;
    }
  }
}
export async function supervisoryReportPdf(
  meeting: Meeting,
  student: Person,
  assets: PrintAssets,
) {
  const { pdf, page, font, continued } = await initialise(
    assets,
    "Supervisory meeting report form",
  );
  const f = meeting.fields;
  field(
    page,
    font,
    date(f.meetingDate),
    { x: 370, top: 130, width: 171, height: 15 },
    "Date of meeting",
    continued,
  );
  // Preserve the original box and label; remove unselected meeting options.
  page.drawRectangle({
    x: 366,
    y: page.getHeight() - 163.7,
    width: 178,
    height: 17.55,
    color: rgb(1, 1, 1),
  });
  field(
    page,
    font,
    f.format === "Face-to-face" ? "Face-to-Face" : f.format,
    { x: 372, top: 148, width: 168, height: 14 },
    "Meeting format",
    continued,
    9,
  );
  field(
    page,
    font,
    student.name,
    { x: 153, top: 167, width: 189, height: 17 },
    "Candidate name",
    continued,
    9.5,
  );
  const supervisorLines = wrapPrintText(f.supervisorsPresent, font, 9, 189);
  if (supervisorLines.length <= 4)
    supervisorLines.forEach((line, i) =>
      drawLine(page, font, line, i < 2 ? 153 : 352, 188 + (i % 2) * 10.8, 9),
    );
  else
    field(
      page,
      font,
      f.supervisorsPresent,
      { x: 153, top: 188, width: 189, height: 20 },
      "Supervisors present",
      continued,
      9,
    );
  field(
    page,
    font,
    f.discussion,
    { x: 55, top: 255, width: 483, height: 151 },
    "Items discussed",
    continued,
  );
  field(
    page,
    font,
    f.courses,
    { x: 55, top: 464, width: 483, height: 150 },
    "Graduate School courses attended",
    continued,
  );
  field(
    page,
    font,
    date(f.nextMeeting),
    { x: 375, top: 641, width: 162, height: 16 },
    "Date of next meeting",
    continued,
  );
  signature(page, font, meeting.supervisorSignature, {
    x: 201,
    top: 667,
    width: 150,
    height: 16,
  });
  signature(page, font, meeting.studentSignature, {
    x: 200,
    top: 702,
    width: 149,
    height: 16,
  });
  finishContinuations(
    pdf,
    font,
    continued,
    `Record ${meeting.id} · ${student.name}`,
    "Supervisory meeting report",
  );
  return pdf.save();
}
export async function absenceRequestPdf(
  record: AbsenceRequest,
  assets: PrintAssets,
) {
  const { pdf, page, font, continued } = await initialise(
    assets,
    "PGR absence request form",
  );
  const f = record.fields;
  field(
    page,
    font,
    record.studentName,
    { x: 200, top: 292, width: 325, height: 16 },
    "Student name",
    continued,
  );
  field(
    page,
    font,
    record.studentCid,
    { x: 200, top: 312, width: 325, height: 16 },
    "Student CID",
    continued,
  );
  field(
    page,
    font,
    shortDate(f.from),
    { x: 234, top: 334, width: 125, height: 15 },
    "Start date",
    continued,
  );
  field(
    page,
    font,
    f.returnUnknown ? "Not yet known" : shortDate(f.to),
    { x: 394, top: 334, width: 130, height: 15 },
    "Return date",
    continued,
  );
  field(
    page,
    font,
    f.daysRequested === null ? "" : String(f.daysRequested),
    { x: 203, top: 431, width: 320, height: 28 },
    "Days requested",
    continued,
  );
  signature(page, font, record.studentSignature, {
    x: 203,
    top: 471,
    width: 310,
    height: 24,
  });
  field(
    page,
    font,
    record.studentSignature
      ? shortDate(londonDate(new Date(record.studentSignature.signedAt)))
      : "",
    { x: 203, top: 502, width: 315, height: 15 },
    "Student signature date",
    continued,
  );
  field(
    page,
    font,
    record.supervisorName,
    { x: 203, top: 552, width: 315, height: 18 },
    "Supervisor name",
    continued,
  );
  signature(page, font, record.supervisorSignature, {
    x: 203,
    top: 580,
    width: 310,
    height: 31,
  });
  field(
    page,
    font,
    record.supervisorSignature
      ? shortDate(londonDate(new Date(record.supervisorSignature.signedAt)))
      : "",
    { x: 203, top: 620, width: 315, height: 14 },
    "Supervisor signature date",
    continued,
  );
  signature(page, font, record.adminSignature, {
    x: 203,
    top: 721,
    width: 310,
    height: 22,
  });
  field(
    page,
    font,
    record.adminSignature
      ? shortDate(londonDate(new Date(record.adminSignature.signedAt)))
      : "",
    { x: 203, top: 750, width: 315, height: 14 },
    "Administrator signature date",
    continued,
  );
  finishContinuations(
    pdf,
    font,
    continued,
    `Request ${record.id} · ${record.studentName}`,
    "PGR absence request",
  );
  return pdf.save();
}
