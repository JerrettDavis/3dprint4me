export function buildInquiryNotificationPayload(row, env = process.env) {
  const entry = row.inquiry.context?.entryPoint;
  const label = entry === 'machine4me' ? 'machine4.me' : entry === 'jdhpro' ? 'JDH Productions' : null;
  return {
    from: env.REQUEST_FROM_EMAIL,
    to: [env.REQUEST_TO_EMAIL],
    reply_to: row.inquiry.replyEmail,
    subject: `[${row.id}] ${label ? `${label} inquiry` : 'Quick inquiry'}`,
    text: `${label ? `${label} inquiry` : 'Quick inquiry'} ${row.id}\n\n${JSON.stringify(row.inquiry, null, 2)}\n\nPrivate attachments (open through authenticated Blob storage):\n${row.files.map(file => `${file.name}: ${file.path}`).join('\n')}\n\nThis inquiry has no binding estimate or payment.`
  };
}

export async function sendInquiryEmail(id,payload,transport=fetch) {
  const response=await transport('https://api.resend.com/emails',{
    method:'POST',headers:{Authorization:`Bearer ${process.env.RESEND_API_KEY}`,'Content-Type':'application/json','Idempotency-Key':`quick-inquiry/${id}/owner`},
    body:JSON.stringify(payload),signal:AbortSignal.timeout(10000)
  });
  if(!response.ok) throw new Error('Inquiry notification unavailable.');
}
