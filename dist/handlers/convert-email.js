"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handler = void 0;
const eml_parser_service_1 = require("../services/eml-parser.service");
const pdf_generator_service_1 = require("../services/pdf-generator.service");
const parserService = new eml_parser_service_1.EmlParserService();
const pdfGeneratorService = new pdf_generator_service_1.PdfGeneratorService();
/** Converts bytes to MB with 2 decimal places */
function toMb(bytes) {
    return Math.round((bytes / 1024 / 1024) * 100) / 100;
}
/** Captures current process memory and returns a formatted MemoryUsageReport */
function captureMemory() {
    const mem = process.memoryUsage();
    return {
        heapUsedMb: toMb(mem.heapUsed),
        heapTotalMb: toMb(mem.heapTotal),
        rssMb: toMb(mem.rss),
    };
}
/**
 * AWS Lambda handler entry point.
 * Receives EML filename and base64 content, returns generated PDF in base64.
 */
const handler = async (event) => {
    const memBefore = captureMemory();
    // Structured log of incoming request metadata
    console.log(JSON.stringify({
        message: 'Recebida requisição para conversão de e-mail',
        fileName: event.fileName,
        contentLength: event.contentBase64 ? event.contentBase64.length : 0,
        memoryBefore: memBefore,
    }));
    try {
        // 1. Validation
        if (!event.contentBase64) {
            throw new Error("O campo 'contentBase64' é obrigatório.");
        }
        // 2. Decode Base64 EML string to Buffer
        let emlBuffer;
        try {
            emlBuffer = Buffer.from(event.contentBase64, 'base64');
        }
        catch (err) {
            throw new Error(`Falha ao decodificar contentBase64: ${err.message}`);
        }
        // 3. Parse EML
        console.log(JSON.stringify({ message: 'Iniciando parsing do EML' }));
        const parsedEmail = await parserService.parse(emlBuffer);
        // 4. Generate PDF
        console.log(JSON.stringify({ message: 'Iniciando geração do PDF via Puppeteer' }));
        const { pdfBuffer, pageCount } = await pdfGeneratorService.generate(parsedEmail);
        // 5. Capture final memory snapshot
        const memAfter = captureMemory();
        // 6. Build response
        console.log(JSON.stringify({
            message: 'Conversão concluída com sucesso',
            pages: pageCount,
            pdfSizeKb: Math.round(pdfBuffer.length / 1024),
            memoryBefore: memBefore,
            memoryAfter: memAfter,
            memoryDeltaMb: {
                heapUsedMb: Math.round((memAfter.heapUsedMb - memBefore.heapUsedMb) * 100) / 100,
                rssMb: Math.round((memAfter.rssMb - memBefore.rssMb) * 100) / 100,
            },
        }));
        return {
            success: true,
            pdfBase64: pdfBuffer.toString('base64'),
            pages: pageCount,
            memoryUsage: memAfter,
        };
    }
    catch (error) {
        console.error(JSON.stringify({
            message: 'Erro no processamento da conversão de e-mail',
            error: error.message,
            stack: error.stack,
            memoryAtError: captureMemory(),
        }));
        return {
            success: false,
            error: error.message || 'Erro interno desconhecido.',
        };
    }
};
exports.handler = handler;
