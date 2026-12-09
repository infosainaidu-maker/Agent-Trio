import { jsPDF } from "jspdf";

const PAGE_BOTTOM = 280;

export function downloadPdf({ filename, title, subtitle, sections, coverImage }) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  let y = 20;

  if (coverImage) {
    doc.addImage(coverImage, "PNG", 0, 0, 210, 297);
    doc.addPage();
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text(title, 16, y);
  y += 8;

  if (subtitle) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(110);
    doc.text(doc.splitTextToSize(subtitle, 178), 16, y);
    y += 6 + doc.splitTextToSize(subtitle, 178).length * 4;
    doc.setTextColor(20);
  }

  sections.forEach((section) => {
    if (y > PAGE_BOTTOM) {
      doc.addPage();
      y = 20;
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text(section.heading, 16, y);
    y += 6;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    const lines = section.lines?.length ? section.lines : ["—"];
    lines.forEach((line) => {
      const wrapped = doc.splitTextToSize(String(line), 178);
      wrapped.forEach((piece) => {
        if (y > PAGE_BOTTOM) {
          doc.addPage();
          y = 20;
        }
        doc.text(piece, 16, y);
        y += 4.6;
      });
    });
    y += 4;
  });

  doc.save(filename);
  return String(doc.output("bloburl"));
}

export function downloadPng(filename, dataUrl) {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

/** PNG straight from a canvas — no DOM capture, so it always resolves. */
export function downloadCanvasPng(filename, canvas) {
  downloadPng(filename, canvas.toDataURL("image/png"));
}

/** Places a captured poster image on a full-bleed A4 page. */
export function downloadImagePdf({ filename, dataUrl }) {
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
  doc.addImage(dataUrl, "PNG", 0, 0, 210, 297);
  doc.save(filename);
  return String(doc.output("bloburl"));
}

/** Fits a captured poster onto one A4 page, keeping its proportions. */
export function downloadImagePagePdf({ filename, dataUrl, width, height, background = "#08081A", margin = 10 }) {
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
  const pageWidth = 210;
  const pageHeight = 297;

  const hex = String(background).replace("#", "");
  doc.setFillColor(
    parseInt(hex.slice(0, 2), 16) || 0,
    parseInt(hex.slice(2, 4), 16) || 0,
    parseInt(hex.slice(4, 6), 16) || 0,
  );
  doc.rect(0, 0, pageWidth, pageHeight, "F");

  const maxWidth = pageWidth - margin * 2;
  const maxHeight = pageHeight - margin * 2;
  const ratio = Math.min(maxWidth / (width || 1), maxHeight / (height || 1));
  const drawWidth = (width || maxWidth) * ratio;
  const drawHeight = (height || maxHeight) * ratio;

  doc.addImage(dataUrl, "PNG", (pageWidth - drawWidth) / 2, (pageHeight - drawHeight) / 2, drawWidth, drawHeight);
  doc.save(filename);
  return String(doc.output("bloburl"));
}

export function fileSlug(value) {
  return String(value || "event").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function downloadCsv(filename, rows) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const escape = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
  const csv = [headers.join(","), ...rows.map((row) => headers.map((header) => escape(row[header])).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}