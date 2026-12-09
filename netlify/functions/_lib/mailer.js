import nodemailer from 'nodemailer'

let transporter

const getTransporter = () => (transporter ??= nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 465,
  secure: true,
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD
  }
}))

export const sendMail = ({ to, subject, html, text }) =>
  getTransporter().sendMail({
    from: `"${process.env.MAIL_FROM_NAME || 'UniStikom'}" <${process.env.GMAIL_USER}>`,
    to,
    subject,
    html,
    text
  })
