const nodemailer = require("nodemailer")
const fs = require("fs")
const path = require("path")

// global email handeling function 
const sendEmail = async ({ to, subject, text, htmlTemplate, variables = {} }) => {
    try {

        // getting all necessary credentials from .env
        const host = process.env.SMTP_HOST
        const port = Number(process.env.SMTP_PORT)
        const from = process.env.SMTP_FROM

        const user = process.env.SMTP_USER
        const pass = process.env.SMTP_PASS


        // creating transporter
        const transporter = nodemailer.createTransport({
            host,
            port,
            secure: port === 465,
            auth: { user, pass }
        })

        // deside which html template to send
        let html = ''

        if (htmlTemplate) {
            const filePath = path.join(__dirname, "templates", htmlTemplate)
            html = fs.readFileSync(filePath, "utf-8")

            // adding variables into html
            for (const [key, value] of Object.entries(variables)) {
                html = html.replaceAll(`{{${key}}}`, value)
            }
        }


        // sending mail
        await transporter.sendMail({
            from: from || user,
            to,
            replyTo: user,
            subject,
            text,
            html
        })
    } catch (error) {
        console.error("Email send failed:", error.message);
        throw error;
    }
}


module.exports = sendEmail
