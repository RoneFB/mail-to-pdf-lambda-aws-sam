import { ParsedEmail } from '../interfaces/email.interface';
export declare class EmlParserService {
    /**
     * Helper to format mailparser AddressObject to a readable string
     */
    private formatAddress;
    /**
     * Helper to escape special regex characters
     */
    private escapeRegExp;
    /**
     * Parses EML buffer and formats its content
     */
    parse(emlBuffer: Buffer): Promise<ParsedEmail>;
}
