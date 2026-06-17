import { ParsedEmail } from '../interfaces/email.interface';
export declare class PdfGeneratorService {
    /**
     * Generates a PDF buffer from the parsed email content and returns the page count.
     */
    generate(parsedEmail: ParsedEmail): Promise<{
        pdfBuffer: Buffer;
        pageCount: number;
    }>;
    /**
     * Helper to look up common Chrome/Chromium installations on local development machines.
     */
    private getLocalChromePath;
    /**
     * Embeds styled print headers in the HTML body to replicate client print layouts.
     */
    private mergeHtml;
    /**
     * Helper to escape HTML tags to prevent XSS or layout breakage.
     */
    private escapeHtml;
}
