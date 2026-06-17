"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmlParserService = void 0;
const mailparser_1 = require("mailparser");
class EmlParserService {
    /**
     * Helper to format mailparser AddressObject to a readable string
     */
    formatAddress(address) {
        if (!address)
            return undefined;
        const addresses = Array.isArray(address) ? address : [address];
        return addresses
            .map((addr) => {
            if (addr.text) {
                // Clean up double quotes wrapping the name part (e.g. "Sender" <sender@example.com> -> Sender <sender@example.com>)
                return addr.text.replace(/^"|"(?=\s*<)/g, '');
            }
            if (addr.value) {
                return addr.value
                    .map((v) => (v.name ? `${v.name.replace(/^"|"$/g, '')} <${v.address}>` : v.address))
                    .join(', ');
            }
            return '';
        })
            .filter(Boolean)
            .join(', ');
    }
    /**
     * Helper to escape special regex characters
     */
    escapeRegExp(str) {
        return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }
    /**
     * Parses EML buffer and formats its content
     */
    async parse(emlBuffer) {
        const mail = await (0, mailparser_1.simpleParser)(emlBuffer);
        // Format headers
        const headers = {
            from: this.formatAddress(mail.from),
            to: this.formatAddress(mail.to),
            cc: this.formatAddress(mail.cc),
            subject: mail.subject || '(Sem Assunto)',
            date: mail.date
                ? mail.date.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })
                : undefined,
        };
        // Extract HTML or fallback to text
        let htmlContent = mail.html || '';
        if (!htmlContent && mail.text) {
            // Simple fallback to convert plain text to HTML
            const escapedText = mail.text
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#039;');
            htmlContent = `<html><body style="font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; white-space: pre-wrap; line-height: 1.5; padding: 20px; color: #333;">${escapedText}</body></html>`;
        }
        // Process inline images (CIDs)
        if (mail.attachments && htmlContent) {
            for (const attachment of mail.attachments) {
                if (attachment.cid && attachment.content) {
                    const base64Data = attachment.content.toString('base64');
                    const contentType = attachment.contentType || 'image/png';
                    const dataUrl = `data:${contentType};base64,${base64Data}`;
                    // Normalize the CID by stripping brackets if present in the mailparser object
                    const cleanCid = attachment.cid.replace(/[<>]/g, '');
                    // Match variations such as:
                    // cid:cleanCid
                    // cid:<cleanCid>
                    const cidRegex = new RegExp(`cid:<?${this.escapeRegExp(cleanCid)}>?`, 'g');
                    htmlContent = htmlContent.replace(cidRegex, dataUrl);
                }
            }
        }
        return {
            headers,
            htmlContent,
        };
    }
}
exports.EmlParserService = EmlParserService;
