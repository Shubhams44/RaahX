import PDFDocument from 'pdfkit';

/**
 * Computes median from an array of numeric package values.
 */
const computeMedian = (values = []) => {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median =
    sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  return Number(median.toFixed(2));
};

/**
 * Builds an RFC-4180 CSV string from headers and row arrays.
 */
const buildCsvString = (headers, rows) => {
  const escapeCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  return [
    headers.map(escapeCell).join(','),
    ...rows.map((r) => r.map(escapeCell).join(','))
  ].join('\n');
};

/**
 * Generates an institutional PDF placement report buffer using PDFKit.
 */
const generatePdfReportBuffer = ({
  institutionName = 'Institution Placement Cell',
  reportTitle = 'Placement Report',
  summaryMetrics = [],
  headers = [],
  rows = []
}) =>
  new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 40, size: 'A4' });
    const chunks = [];

    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Header
    doc.fillColor('#0F172A').fontSize(18).font('Helvetica-Bold').text(institutionName);
    doc.fillColor('#2563EB').fontSize(13).font('Helvetica-Bold').text(`RaahX · ${reportTitle}`);
    doc
      .fillColor('#64748B')
      .fontSize(9)
      .font('Helvetica')
      .text(`Generated on: ${new Date().toLocaleString('en-IN')}`);
    doc.moveDown(1);

    // Summary KPIs
    if (summaryMetrics.length > 0) {
      doc.fillColor('#0F172A').fontSize(11).font('Helvetica-Bold').text('Executive Summary');
      doc.moveDown(0.4);
      summaryMetrics.forEach((item) => {
        doc
          .fillColor('#334155')
          .fontSize(10)
          .font('Helvetica')
          .text(`• ${item.label}: ${item.value}`);
      });
      doc.moveDown(1);
    }

    // Table
    doc.fillColor('#0F172A').fontSize(11).font('Helvetica-Bold').text('Detailed Breakdown');
    doc.moveDown(0.5);

    if (rows.length === 0) {
      doc.fillColor('#64748B').fontSize(10).font('Helvetica').text('No matching placement records found.');
    } else {
      const usableWidth = doc.page.width - 80;
      const colWidth = usableWidth / Math.max(1, headers.length);

      const drawRow = (cells, isHeader = false) => {
        const y = doc.y;
        if (y > doc.page.height - 60) {
          doc.addPage();
        }
        const rowY = doc.y;
        doc
          .fillColor(isHeader ? '#2563EB' : '#1E293B')
          .font(isHeader ? 'Helvetica-Bold' : 'Helvetica')
          .fontSize(9);

        cells.forEach((cell, idx) => {
          doc.text(String(cell ?? '—'), 40 + idx * colWidth, rowY, {
            width: colWidth - 6,
            ellipsis: true
          });
        });

        doc.moveDown(0.7);
        if (isHeader) {
          doc
            .moveTo(40, doc.y)
            .lineTo(doc.page.width - 40, doc.y)
            .strokeColor('#CBD5E1')
            .stroke();
          doc.moveDown(0.3);
        }
      };

      drawRow(headers, true);
      rows.forEach((row) => drawRow(row, false));
    }

    doc.end();
  });

export { computeMedian, buildCsvString, generatePdfReportBuffer };

