import { NextRequest, NextResponse } from 'next/server'

const CONTACT_TO = 'support@mcofsi.org'

function escapeHtml(value: unknown): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, email, phone, subject, message, newsletter } = body

    // Validate required fields
    if (!name || !email || !subject || !message) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Sent over HTTPS through Resend, because free hosts commonly block SMTP ports.
    const apiKey = process.env.RESEND_API_KEY
    if (!apiKey) {
      throw new Error('RESEND_API_KEY is not set')
    }

    // Email content
    const emailPayload = {
      // Until a domain is verified in Resend, this default sender can only
      // deliver to the Resend account's own address.
      from: process.env.CONTACT_FROM || 'MCSI Website <onboarding@resend.dev>',
      to: [CONTACT_TO],
      reply_to: String(email),
      subject: `Contact Form: ${subject}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #002537; border-bottom: 2px solid #003d52; padding-bottom: 10px;">
            New Contact Form Submission
          </h2>
          
          <div style="background-color: #f0f7f8; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="color: #002537; margin-top: 0;">Contact Information</h3>
            <p><strong>Name:</strong> ${escapeHtml(name)}</p>
            <p><strong>Email:</strong> ${escapeHtml(email)}</p>
            ${phone ? `<p><strong>Phone:</strong> ${escapeHtml(phone)}</p>` : ''}
            <p><strong>Subject:</strong> ${escapeHtml(subject)}</p>
            ${newsletter ? '<p><strong>Newsletter:</strong> Yes, they want to subscribe</p>' : ''}
          </div>
          
          <div style="background-color: white; padding: 20px; border-left: 4px solid #002537; margin: 20px 0;">
            <h3 style="color: #002537; margin-top: 0;">Message</h3>
            <p style="line-height: 1.6; white-space: pre-wrap;">${escapeHtml(message)}</p>
          </div>
          
          <div style="background-color: #002537; color: white; padding: 15px; border-radius: 8px; text-align: center; margin-top: 30px;">
            <p style="margin: 0; font-size: 14px;">
              This message was sent from the MCSI website contact form
            </p>
          </div>
        </div>
      `,
      // Also include a plain text version
      text: `
New Contact Form Submission

Name: ${name}
Email: ${email}
${phone ? `Phone: ${phone}` : ''}
Subject: ${subject}
${newsletter ? 'Newsletter: Yes, they want to subscribe' : ''}

Message:
${message}

---
This message was sent from the MCSI website contact form
      `
    }

    // Send email
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(emailPayload),
    })

    if (!response.ok) {
      throw new Error(`Resend responded with ${response.status}: ${await response.text()}`)
    }

    return NextResponse.json(
      { message: 'Email sent successfully' },
      { status: 200 }
    )

  } catch (error) {
    console.error('Error sending email:', error)
    return NextResponse.json(
      { error: 'Failed to send email' },
      { status: 500 }
    )
  }
}
