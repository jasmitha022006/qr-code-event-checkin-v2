const XLSX = require('xlsx');
const PDFDocument = require('pdfkit');
const Attendance = require('../models/Attendance');
const { asyncHandler } = require('../middleware/errorHandler');

const fetchRows = async (eventId) => {
  const records = await Attendance.find({ eventId })
    .populate({ path: 'participantId', populate: { path: 'userId', select: 'name email' } })
    .sort({ checkInTime: 1 });

  return records.map((r) => ({
    Name: r.participantId?.userId?.name || 'N/A',
    Email: r.participantId?.userId?.email || 'N/A',
    Status: r.status,
    CheckInTime: r.checkInTime?.toLocaleString() || '',
  }));
};

// @route GET /api/export/csv?eventId=...
const exportCSV = asyncHandler(async (req, res) => {
  if (!req.query.eventId) return res.status(400).json({ message: 'eventId is required' });
  const rows = await fetchRows(req.query.eventId);

  const escape = (val) => `"${String(val).replace(/"/g, '""')}"`;
  const header = 'Name,Email,Status,CheckInTime\n';
  const body = rows
    .map((r) => [r.Name, r.Email, r.Status, r.CheckInTime].map(escape).join(','))
    .join('\n');

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename=attendance.csv');
  res.send(header + body);
});

// @route GET /api/export/excel?eventId=...
const exportExcel = asyncHandler(async (req, res) => {
  if (!req.query.eventId) return res.status(400).json({ message: 'eventId is required' });
  const rows = await fetchRows(req.query.eventId);

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Attendance');
  const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename=attendance.xlsx');
  res.send(buffer);
});

// @route GET /api/export/pdf?eventId=...
const exportPDF = asyncHandler(async (req, res) => {
  if (!req.query.eventId) return res.status(400).json({ message: 'eventId is required' });
  const rows = await fetchRows(req.query.eventId);

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename=attendance.pdf');

  const doc = new PDFDocument({ margin: 40 });
  doc.pipe(res);

  doc.fontSize(18).text('Attendance Report', { align: 'center' }).moveDown();
  if (rows.length === 0) {
    doc.fontSize(12).text('No attendance records for this event yet.');
  }
  rows.forEach((r, i) => {
    doc.fontSize(11).text(`${i + 1}. ${r.Name} | ${r.Email} | ${r.Status} | ${r.CheckInTime}`);
  });

  doc.end();
});

module.exports = { exportCSV, exportExcel, exportPDF };
