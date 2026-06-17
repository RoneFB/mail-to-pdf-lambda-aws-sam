"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PdfGeneratorService = void 0;
const puppeteer_core_1 = __importDefault(require("puppeteer-core"));
const pdf_lib_1 = require("pdf-lib");
const fs = __importStar(require("fs"));
// Try to dynamically load @sparticuz/chromium so that tests on unsupported development OSes don't crash on import
let chromium;
try {
    chromium = require('@sparticuz/chromium');
}
catch (e) {
    // Silent fallback
}
class PdfGeneratorService {
    /**
     * Generates a PDF buffer from the parsed email content and returns the page count.
     */
    async generate(parsedEmail) {
        const fullHtml = this.mergeHtml(parsedEmail.htmlContent, parsedEmail.headers);
        let browser = null;
        try {
            const isLocal = !process.env.AWS_LAMBDA_FUNCTION_NAME && !process.env.AWS_EXECUTION_ENV;
            let launchOptions = {};
            if (isLocal) {
                // Local developer execution / test suite: attempt to locate standard local Chrome/Chromium installation
                const localChromePath = this.getLocalChromePath();
                if (localChromePath) {
                    launchOptions = {
                        executablePath: localChromePath,
                        args: ['--no-sandbox', '--disable-setuid-sandbox'],
                        headless: 'new',
                    };
                }
                else if (chromium) {
                    launchOptions = {
                        args: chromium.args,
                        defaultViewport: chromium.defaultViewport,
                        executablePath: await chromium.executablePath(),
                        headless: chromium.headless,
                    };
                }
                else {
                    throw new Error('Chrome local não encontrado. Por favor instale o Google Chrome ou certifique-se de estar rodando no container.');
                }
            }
            else {
                // AWS Lambda production or sam local invoke environment
                if (!chromium) {
                    throw new Error('O pacote @sparticuz/chromium não pôde ser carregado.');
                }
                launchOptions = {
                    args: chromium.args,
                    defaultViewport: chromium.defaultViewport,
                    executablePath: await chromium.executablePath(),
                    headless: chromium.headless,
                };
            }
            browser = await puppeteer_core_1.default.launch(launchOptions);
            const page = await browser.newPage();
            // Load content and wait until there are no more active network requests
            await page.setContent(fullHtml, { waitUntil: 'networkidle0' });
            // Generate the PDF
            const pdfUint8Array = await page.pdf({
                format: 'A4',
                printBackground: true,
                margin: {
                    top: '20mm',
                    bottom: '20mm',
                    left: '15mm',
                    right: '15mm',
                },
            });
            const pdfBuffer = Buffer.from(pdfUint8Array);
            // Extract the page count of the generated PDF using pdf-lib
            const pdfDoc = await pdf_lib_1.PDFDocument.load(pdfBuffer);
            const pageCount = pdfDoc.getPageCount();
            return {
                pdfBuffer,
                pageCount,
            };
        }
        finally {
            if (browser) {
                await browser.close();
            }
        }
    }
    /**
     * Helper to look up common Chrome/Chromium installations on local development machines.
     */
    getLocalChromePath() {
        const platform = process.platform;
        let paths = [];
        if (platform === 'win32') {
            paths = [
                'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
                'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
                'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
            ];
        }
        else if (platform === 'darwin') {
            paths = [
                '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
                '/Applications/Chromium.app/Contents/MacOS/Chromium',
            ];
        }
        else if (platform === 'linux') {
            paths = [
                '/usr/bin/google-chrome',
                '/usr/bin/chromium',
                '/usr/bin/chromium-browser',
            ];
        }
        for (const path of paths) {
            if (fs.existsSync(path)) {
                return path;
            }
        }
        return null;
    }
    /**
     * Embeds styled print headers in the HTML body to replicate client print layouts.
     */
    mergeHtml(parsedHtml, headers) {
        const { from = '', to = '', cc = '', subject = '', date = '' } = headers;
        const headerHtml = `
      <div class="email-print-header" style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; margin-bottom: 25px; padding-bottom: 20px; border-bottom: 2px solid #f3f4f6; color: #111827;">
        <h1 class="email-subject" style="font-size: 24px; font-weight: 700; color: #111827; margin: 0 0 16px 0; line-height: 1.25; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">${this.escapeHtml(subject)}</h1>
        <table class="email-meta-table" style="width: 100%; border-collapse: collapse; font-size: 13px; line-height: 1.5;">
          <tr style="height: 24px;">
            <td class="meta-label" style="width: 60px; color: #6b7280; font-weight: 600; padding: 2px 0; vertical-align: top;">De:</td>
            <td class="meta-value" style="color: #111827; font-weight: 700; padding: 2px 0; vertical-align: top;">${this.escapeHtml(from)}</td>
          </tr>
          <tr style="height: 24px;">
            <td class="meta-label" style="color: #6b7280; font-weight: 600; padding: 2px 0; vertical-align: top;">Data:</td>
            <td class="meta-value" style="color: #374151; padding: 2px 0; vertical-align: top;">${this.escapeHtml(date)}</td>
          </tr>
          <tr style="height: 24px;">
            <td class="meta-label" style="color: #6b7280; font-weight: 600; padding: 2px 0; vertical-align: top;">Para:</td>
            <td class="meta-value" style="color: #374151; padding: 2px 0; vertical-align: top;">${this.escapeHtml(to)}</td>
          </tr>
          ${cc ? `
          <tr style="height: 24px;">
            <td class="meta-label" style="color: #6b7280; font-weight: 600; padding: 2px 0; vertical-align: top;">Cc:</td>
            <td class="meta-value" style="color: #374151; padding: 2px 0; vertical-align: top;">${this.escapeHtml(cc)}</td>
          </tr>` : ''}
        </table>
      </div>
    `;
        const printStyles = `
      <style>
        @media print {
          body {
            background: white !important;
            color: #111827 !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .email-print-header {
            page-break-inside: avoid !important;
          }
          img {
            max-width: 100% !important;
            height: auto !important;
            page-break-inside: avoid !important;
          }
          table, pre, blockquote, tr {
            page-break-inside: avoid !important;
          }
        }
        body {
          margin: 0;
          padding: 0;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
          color: #1f2937;
          line-height: 1.5;
        }
        /* Ensure tables within email body are styled cleanly */
        table {
          max-width: 100% !important;
        }
      </style>
    `;
        // If there is no html/body tag, wrap the content completely
        if (!parsedHtml.includes('<body') && !parsedHtml.includes('<BODY')) {
            return `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            ${printStyles}
          </head>
          <body style="padding: 10px;">
            ${headerHtml}
            <div class="email-body-content">
              ${parsedHtml}
            </div>
          </body>
        </html>
      `;
        }
        // Otherwise, inject styles in head and headers in body
        let enhancedHtml = parsedHtml;
        const headIndex = enhancedHtml.toLowerCase().indexOf('</head>');
        if (headIndex !== -1) {
            enhancedHtml = enhancedHtml.substring(0, headIndex) + printStyles + enhancedHtml.substring(headIndex);
        }
        else {
            const htmlIndex = enhancedHtml.toLowerCase().indexOf('<html');
            if (htmlIndex !== -1) {
                const closingBracket = enhancedHtml.indexOf('>', htmlIndex);
                if (closingBracket !== -1) {
                    enhancedHtml = enhancedHtml.substring(0, closingBracket + 1) + `<head>${printStyles}</head>` + enhancedHtml.substring(closingBracket + 1);
                }
            }
        }
        const bodyRegex = /<body[^>]*>/i;
        const match = bodyRegex.exec(enhancedHtml);
        if (match) {
            const insertIndex = match.index + match[0].length;
            enhancedHtml = enhancedHtml.substring(0, insertIndex) + `\n${headerHtml}\n` + enhancedHtml.substring(insertIndex);
        }
        else {
            enhancedHtml = headerHtml + enhancedHtml;
        }
        return enhancedHtml;
    }
    /**
     * Helper to escape HTML tags to prevent XSS or layout breakage.
     */
    escapeHtml(unsafe) {
        return unsafe
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }
}
exports.PdfGeneratorService = PdfGeneratorService;
