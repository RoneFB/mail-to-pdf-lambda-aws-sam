export interface ConvertEmailRequest {
    fileName: string;
    contentBase64: string;
}
export interface MemoryUsageReport {
    /** Heap memory used in MB (V8 heap allocated for JS objects) */
    heapUsedMb: number;
    /** Total heap size in MB (total V8 heap capacity) */
    heapTotalMb: number;
    /** RSS (Resident Set Size) in MB — total process memory footprint */
    rssMb: number;
}
export interface ConvertEmailResponse {
    success: boolean;
    pdfBase64?: string;
    pages?: number;
    memoryUsage?: MemoryUsageReport;
    error?: string;
}
export interface EmailHeaders {
    from?: string;
    to?: string;
    cc?: string;
    subject?: string;
    date?: string;
}
export interface ParsedEmail {
    headers: EmailHeaders;
    htmlContent: string;
    textFallback?: string;
}
