import { jsPDF } from 'jspdf';
import type { Certificate } from '../types/domain';
import { formatLocalizedDate } from './academic';

export function downloadCertificatePdf(
  certificate: Certificate,
  universityName: string,
  verificationUrl: string
): void {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'pt',
    format: 'a4',
  });

  const width = doc.internal.pageSize.getWidth();
  const height = doc.internal.pageSize.getHeight();

  // Parchment-inspired clean white canvas & navy architectural border
  doc.setFillColor(250, 251, 253);
  doc.rect(0, 0, width, height, 'F');

  doc.setDrawColor(29, 78, 216);
  doc.setLineWidth(3);
  doc.rect(28, 28, width - 56, height - 56);

  doc.setDrawColor(180, 83, 9);
  doc.setLineWidth(1);
  doc.rect(36, 36, width - 72, height - 72);

  // Header
  doc.setFont('times', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(29, 78, 216);
  doc.text(universityName.toUpperCase(), width / 2, 95, { align: 'center' });

  doc.setFont('times', 'normal');
  doc.setFontSize(12);
  doc.setTextColor(100, 116, 139);
  doc.text('OFFICE OF THE REGISTRAR · OFFICIAL ACADEMIC RECORD', width / 2, 118, { align: 'center' });

  // Main Title
  doc.setFont('times', 'bold');
  doc.setFontSize(34);
  doc.setTextColor(15, 23, 42);
  doc.text('Certificate of Course Completion', width / 2, 178, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(13);
  doc.setTextColor(71, 85, 105);
  doc.text('This certifies that', width / 2, 224, { align: 'center' });

  // Student Name
  doc.setFont('times', 'bold');
  doc.setFontSize(30);
  doc.setTextColor(15, 23, 42);
  doc.text(certificate.studentNameSnapshot, width / 2, 268, { align: 'center' });

  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.75);
  doc.line(width / 2 - 170, 282, width / 2 + 170, 282);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(13);
  doc.setTextColor(71, 85, 105);
  doc.text('has satisfactorily completed all required coursework and assessments for', width / 2, 315, {
    align: 'center',
  });

  // Course Name
  doc.setFont('times', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(29, 78, 216);
  const splitTitle = doc.splitTextToSize(certificate.courseTitleSnapshot, width - 180);
  doc.text(splitTitle, width / 2, 352, { align: 'center' });

  // Metadata Row
  const issuedFormatted = formatLocalizedDate(certificate.issuedAt, 'UTC', 'en-US');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Issued on ${issuedFormatted}   |   Final Standing: ${certificate.finalGradePercent}%   |   Status: ${certificate.status.toUpperCase()}`,
    width / 2,
    418,
    { align: 'center' }
  );

  // Signature & Seal Row
  doc.setDrawColor(148, 163, 184);
  doc.line(100, 488, 290, 488);
  doc.line(width - 290, 488, width - 100, 488);

  doc.setFont('times', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text(certificate.instructorNameSnapshot, 195, 505, { align: 'center' });
  doc.text('Academic Registrar', width - 195, 505, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text('Lead Faculty Instructor', 195, 520, { align: 'center' });
  doc.text(universityName, width - 195, 520, { align: 'center' });

  // Verification Footer
  doc.setFont('courier', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  doc.text(`Credential ID: ${certificate.certificateCode}`, 64, height - 48);
  doc.text(`Verify at: ${verificationUrl}`, width - 64, height - 48, { align: 'right' });

  doc.save(`${certificate.certificateCode}.pdf`);
}
