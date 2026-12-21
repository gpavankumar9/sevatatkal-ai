import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import { writeFileSync, mkdirSync } from 'node:fs'

mkdirSync('tests/fixtures', { recursive: true })
const pdf = await PDFDocument.create()
const page = pdf.addPage([612, 792])
const helvetica = await pdf.embedFont(StandardFonts.Helvetica)
const form = pdf.getForm()

const name = form.createTextField('applicantName')
name.addToPage(page, { x: 170, y: 700, width: 320, height: 24, textColor: rgb(0, 0, 0), borderColor: rgb(0.5, 0.5, 0.5), font: helvetica })

const location = form.createTextField('location')
location.addToPage(page, { x: 170, y: 650, width: 320, height: 24, textColor: rgb(0, 0, 0), borderColor: rgb(0.5, 0.5, 0.5), font: helvetica })

const age = form.createTextField('age')
age.addToPage(page, { x: 170, y: 600, width: 100, height: 24, textColor: rgb(0, 0, 0), borderColor: rgb(0.5, 0.5, 0.5), font: helvetica })

const income = form.createTextField('income')
income.addToPage(page, { x: 170, y: 550, width: 160, height: 24, textColor: rgb(0, 0, 0), borderColor: rgb(0.5, 0.5, 0.5), font: helvetica })

const checkbox = form.createCheckBox('consentCheckbox')
checkbox.addToPage(page, { x: 170, y: 500, width: 18, height: 18 })

page.drawText('Synthetic application fixture - fictional values only', { x: 50, y: 740, size: 16, font: helvetica })
page.drawText('Applicant name', { x: 50, y: 706, size: 12, font: helvetica })
page.drawText('Location', { x: 50, y: 656, size: 12, font: helvetica })
page.drawText('Age', { x: 50, y: 606, size: 12, font: helvetica })
page.drawText('Income', { x: 50, y: 556, size: 12, font: helvetica })
page.drawText('Yes / no checkbox', { x: 50, y: 506, size: 12, font: helvetica })
page.drawText('Signature: ____________________________', { x: 50, y: 400, size: 12, font: helvetica })
page.drawText('UNSIGNED INITIAL APPLICATION DRAFT - review remaining sections', { x: 50, y: 350, size: 10, font: helvetica })

name.setText('Margaret Wilson')
location.setText('Boston')
age.setText('67')
income.setText('2500')
checkbox.check()

writeFileSync('tests/fixtures/synthetic-application.pdf', await pdf.save())
