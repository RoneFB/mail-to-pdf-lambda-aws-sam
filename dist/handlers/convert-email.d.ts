import { ConvertEmailRequest, ConvertEmailResponse } from '../interfaces/email.interface';
/**
 * AWS Lambda handler entry point.
 * Receives EML filename and base64 content, returns generated PDF in base64.
 */
export declare const handler: (event: ConvertEmailRequest) => Promise<ConvertEmailResponse>;
