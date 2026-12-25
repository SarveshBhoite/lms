export interface InvoiceEmailParams {
  invoiceNumber: string;
  studentName: string;
  studentEmail: string;
  courseTitle: string;
  mode?: string;
  installmentTitle: string;
  amountPaid: number;
  totalFee: number;
  totalPaidSoFar: number;
  remainingBalance: number;
  paidDate: Date;
  utrNumber?: string | null;
}

export function formatInvoiceDate(d: Date): string {
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function buildInvoiceEmailHtml(p: InvoiceEmailParams): string {
  const remaining = Math.max(0, p.remainingBalance);
  const logoUrl = "https://lms.jvminstitute.com/jvm_logo-bg.png";

  return `
    <div style="font-family: Arial, Helvetica, sans-serif; color: #111827; max-width: 640px; margin: 16px auto; border: 1px solid #d1d5db; padding: 28px; background: #ffffff; font-size: 12.5px; line-height: 1.5;">
      <table style="width: 100%; border-collapse: collapse; border-bottom: 2px solid #111827; padding-bottom: 14px; margin-bottom: 20px;">
        <tr>
          <td style="vertical-align: top; padding-bottom: 14px;">
            <img src="${logoUrl}" alt="JVM Institute Pvt. Ltd." style="height: 38px; display: block; margin-bottom: 4px;" />
            <div style="font-size: 10px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #7C248C; margin-bottom: 4px;">Learn . Build . Get Placed</div>
            <div style="font-size: 11px; color: #4b5563;">
              <strong>JVM Institute Pvt. Ltd.</strong><br/>
              Baner, Pune, Maharashtra, India<br/>
              +91 84462 84162 | infojvminstitute@gmail.com | www.jvminstitute.com
            </div>
          </td>
          <td style="vertical-align: top; text-align: right; padding-bottom: 14px;">
            <div style="font-size: 20px; font-weight: 700; letter-spacing: 1px; color: #111827;">PAYMENT RECEIPT</div>
            <div style="font-size: 11.5px; color: #374151; margin-top: 6px;">
              <strong>Receipt No.:</strong> ${p.invoiceNumber}<br/>
              <strong>Date:</strong> ${formatInvoiceDate(p.paidDate)}<br/>
              <strong>Status:</strong> <strong>PAID</strong>
            </div>
          </td>
        </tr>
      </table>

      <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 12px;">
        <tr>
          <td style="vertical-align: top; width: 50%;">
            <div style="font-size: 10px; font-weight: 700; text-transform: uppercase; color: #6b7280; border-bottom: 1px solid #e5e7eb; padding-bottom: 3px; margin-bottom: 6px;">Received From</div>
            Name: <strong>${p.studentName}</strong><br/>
            Email: ${p.studentEmail}
          </td>
          <td style="vertical-align: top; width: 50%; text-align: right;">
            <div style="font-size: 10px; font-weight: 700; text-transform: uppercase; color: #6b7280; border-bottom: 1px solid #e5e7eb; padding-bottom: 3px; margin-bottom: 6px;">Payment Reference</div>
            Course: <strong>${p.courseTitle}${p.mode ? ` (${p.mode})` : ""}</strong><br/>
            ${p.utrNumber ? `UTR / Ref No.: <span style="font-family: monospace;">${p.utrNumber}</span>` : "Mode: Manual / UPI Verification"}
          </td>
        </tr>
      </table>

      <table style="width: 100%; border-collapse: collapse; margin-bottom: 18px; font-size: 12.5px;">
        <thead>
          <tr style="background: #f3f4f6;">
            <th style="text-align: left; padding: 9px 10px; border-top: 1px solid #d1d5db; border-bottom: 1px solid #d1d5db; font-size: 11px; text-transform: uppercase;">Description</th>
            <th style="text-align: left; padding: 9px 10px; border-top: 1px solid #d1d5db; border-bottom: 1px solid #d1d5db; font-size: 11px; text-transform: uppercase;">Date</th>
            <th style="text-align: right; padding: 9px 10px; border-top: 1px solid #d1d5db; border-bottom: 1px solid #d1d5db; font-size: 11px; text-transform: uppercase;">Amount (INR)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style="padding: 11px 10px; border-bottom: 1px solid #e5e7eb;">
              <strong>${p.courseTitle}</strong><br/>
              <span style="color: #4b5563; font-size: 11.5px;">${p.installmentTitle}</span>
            </td>
            <td style="padding: 11px 10px; border-bottom: 1px solid #e5e7eb;">${formatInvoiceDate(p.paidDate)}</td>
            <td style="padding: 11px 10px; border-bottom: 1px solid #e5e7eb; text-align: right; font-weight: 700;">₹${Math.round(p.amountPaid).toLocaleString("en-IN")}</td>
          </tr>
        </tbody>
      </table>

      <table style="width: 280px; margin-left: auto; border-collapse: collapse; font-size: 12.5px;">
        <tr>
          <td style="padding: 5px 4px; color: #4b5563;">Total Course Fee</td>
          <td style="padding: 5px 4px; text-align: right; font-weight: 600;">₹${Math.round(p.totalFee).toLocaleString("en-IN")}</td>
        </tr>
        <tr>
          <td style="padding: 5px 4px; color: #4b5563;">Amount Paid (This Receipt)</td>
          <td style="padding: 5px 4px; text-align: right; font-weight: 600;">₹${Math.round(p.amountPaid).toLocaleString("en-IN")}</td>
        </tr>
        <tr>
          <td style="padding: 6px 4px; border-top: 1px solid #d1d5db; font-weight: 700;">Total Paid to Date</td>
          <td style="padding: 6px 4px; border-top: 1px solid #d1d5db; text-align: right; font-weight: 700;">₹${Math.round(p.totalPaidSoFar).toLocaleString("en-IN")}</td>
        </tr>
        <tr>
          <td style="padding: 8px 4px; border-top: 2px solid #111827; border-bottom: 2px solid #111827; font-weight: 700; font-size: 13px;">Balance Due</td>
          <td style="padding: 8px 4px; border-top: 2px solid #111827; border-bottom: 2px solid #111827; text-align: right; font-weight: 700; font-size: 13px;">
            ${remaining === 0 ? "₹0 (Paid in Full)" : `₹${Math.round(remaining).toLocaleString("en-IN")}`}
          </td>
        </tr>
      </table>

      ${
        remaining === 0
          ? `<div style="margin-top: 20px; padding: 14px 16px; border: 1px solid #d1d5db; background: #f9fafb; font-size: 11px; color: #374151; line-height: 1.55;">
              <strong style="color: #111827; display: block; margin-bottom: 4px;">Placement Support Fees (Applicable to All Courses):</strong>
              At JVM Institute, placement support fees are payable after successful placement. Students can choose either of the following two payment options:<br/>
              <strong>• Option 1: Payment from First Salary</strong> — After getting placed, you need to pay an amount equivalent to your first month's salary (e.g., if your first month's salary is ₹90,000, you need to pay ₹90,000; if ₹80,000, you need to pay ₹80,000).<br/>
              <strong>• Option 2: One-Time Payment After Receiving the Offer Letter</strong> — Pay a fixed placement support fee of <strong>₹50,000</strong> on the first day after receiving your offer letter.
            </div>`
          : ""
      }

      <div style="margin-top: 26px; padding-top: 12px; border-top: 1px solid #e5e7eb; font-size: 11px; color: #6b7280; display: flex; justify-content: space-between; align-items: flex-end; gap: 16px;">
        <div>
          This is a computer-generated payment receipt issued by JVM Institute Pvt. Ltd. Please retain this receipt for your records.
        </div>
        <div style="text-align: center;">
          <div style="font-size: 11px; font-weight: 700; color: #111827; margin-bottom: 4px;">For JVM Institute Pvt. Ltd.</div>
          <div style="font-family: 'Brush Script MT', cursive, Georgia, serif; font-size: 24px; color: #1E3A8A; line-height: 1.2;">JVM</div>
          <div style="border-top: 1px solid #1E3A8A; padding-top: 4px; font-size: 10.5px; color: #111827; font-weight: 600; min-width: 140px;">Authorised Signature</div>
        </div>
      </div>
    </div>
  `;
}
