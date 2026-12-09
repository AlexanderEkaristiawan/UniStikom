export function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function layout({ title, bodyHtml, bodyText, ctaText, ctaUrl }) {
  const safeTitle = escapeHtml(title)
  const safeCtaText = ctaText ? escapeHtml(ctaText) : ''
  const safeCtaUrl = ctaUrl ? escapeHtml(ctaUrl) : ''

  const ctaHtml = safeCtaText && safeCtaUrl
    ? `<p style="margin:24px 0 0;"><a href="${safeCtaUrl}" style="display:inline-block;background:#1d4ed8;color:#ffffff;text-decoration:none;font-weight:600;font-size:15px;padding:12px 20px;border-radius:8px;">${safeCtaText}</a></p>`
    : ''

  const html = `<!doctype html>
<html lang="en">
<body style="margin:0;padding:24px 12px;background:#f8fafc;font-family:system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;">
    <tr>
      <td style="padding:20px 24px;background:#1d4ed8;color:#ffffff;">
        <div style="font-size:18px;font-weight:700;letter-spacing:-0.01em;">UniStikom</div>
      </td>
    </tr>
    <tr>
      <td style="padding:24px;">
        <h1 style="margin:0 0 12px;font-size:20px;line-height:1.3;color:#0f172a;">${safeTitle}</h1>
        <div style="font-size:15px;line-height:1.6;color:#334155;">${bodyHtml}</div>
        ${ctaHtml}
      </td>
    </tr>
    <tr>
      <td style="padding:16px 24px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;color:#475569;">
        UniStikom &middot; STIKOM Bali &middot; This is an automated message
      </td>
    </tr>
  </table>
</body>
</html>`

  const textLines = [
    'UniStikom',
    '=========',
    title,
    '',
    bodyText,
    ctaText && ctaUrl ? `\n${ctaText}: ${ctaUrl}` : '',
    '',
    '---',
    'UniStikom · STIKOM Bali · This is an automated message'
  ].filter(Boolean)

  return { html, text: textLines.join('\n') }
}

export function registerOtpTemplate({ code, verifyUrl }) {
  const safeCode = escapeHtml(code)
  const { html, text } = layout({
    title: 'Verify your email address',
    bodyHtml: `
      <p style="margin:0 0 12px;">Use the 6-digit code below to complete your UniStikom registration:</p>
      <p style="margin:16px 0;font-size:32px;font-weight:700;letter-spacing:6px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;color:#1e3a8a;background:#dbeafe;padding:14px 18px;border-radius:8px;text-align:center;">${safeCode}</p>
      <p style="margin:0 0 8px;">This code is valid for <strong>10 minutes</strong>.</p>
      <p style="margin:0;color:#475569;font-size:13px;">If you didn't request this, ignore this email.</p>
    `,
    bodyText: `Your UniStikom verification code is: ${code}\n\nThis code is valid for 10 minutes.\nIf you didn't request this, ignore this email.`,
    ctaText: 'Open verification page',
    ctaUrl: verifyUrl
  })
  return {
    subject: `Your UniStikom verification code: ${code}`,
    html,
    text
  }
}

export function loginOtpTemplate({ code }) {
  const safeCode = escapeHtml(code)
  const { html, text } = layout({
    title: 'Your UniStikom login code',
    bodyHtml: `
      <p style="margin:0 0 12px;">Enter this 6-digit code to finish signing in to UniStikom:</p>
      <p style="margin:16px 0;font-size:32px;font-weight:700;letter-spacing:6px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;color:#1e3a8a;background:#dbeafe;padding:14px 18px;border-radius:8px;text-align:center;">${safeCode}</p>
      <p style="margin:0 0 8px;">This code is valid for <strong>10 minutes</strong>.</p>
      <p style="margin:0;color:#475569;font-size:13px;">If you didn't request this, ignore this email.</p>
    `,
    bodyText: `Your UniStikom login code is: ${code}\n\nThis code is valid for 10 minutes.\nIf you didn't request this, ignore this email.`
  })
  return {
    subject: `Your UniStikom login code: ${code}`,
    html,
    text
  }
}

export function notificationEmailTemplate({ subject, title, summaryRows, ctaUrl }) {
  const rowsHtml = summaryRows
    .map(
      ([label, value]) =>
        `<tr><td style="padding:6px 10px 6px 0;font-weight:600;color:#475569;vertical-align:top;white-space:nowrap;">${escapeHtml(label)}</td><td style="padding:6px 0;color:#0f172a;">${escapeHtml(value)}</td></tr>`
    )
    .join('')

  const rowsText = summaryRows.map(([label, value]) => `${label}: ${value}`).join('\n')

  const { html, text } = layout({
    title,
    bodyHtml: `<table role="presentation" cellspacing="0" cellpadding="0" style="width:100%;border-collapse:collapse;">${rowsHtml}</table>`,
    bodyText: rowsText,
    ctaText: 'Open in UniStikom',
    ctaUrl
  })

  return { subject, html, text }
}
