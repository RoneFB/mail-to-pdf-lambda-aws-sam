import * as fs from 'fs';
import * as path from 'path';
import { EmlParserService } from '../src/services/eml-parser.service';

describe('EmlParserService', () => {
  let parserService: EmlParserService;

  beforeEach(() => {
    parserService = new EmlParserService();
  });

  it('deve fazer o parsing correto dos cabeçalhos do e-mail de teste', async () => {
    const emlPath = path.join(__dirname, 'test-emails', 'sample.eml');
    const emlBuffer = fs.readFileSync(emlPath);

    const parsed = await parserService.parse(emlBuffer);

    expect(parsed).toBeDefined();
    expect(parsed.headers.from).toBe('Sender <sender@example.com>');
    expect(parsed.headers.to).toBe('Recipient <recipient@example.com>');
    expect(parsed.headers.cc).toBe('CCed <cced@example.com>');
    expect(parsed.headers.subject).toBe('Test Email for PDF Conversion');
    expect(parsed.headers.date).toBeDefined(); // As the formatting depends on locales/timezone, we just check existence
  });

  it('deve extrair e preservar a formatação HTML do corpo do e-mail', async () => {
    const emlPath = path.join(__dirname, 'test-emails', 'sample.eml');
    const emlBuffer = fs.readFileSync(emlPath);

    const parsed = await parserService.parse(emlBuffer);

    expect(parsed.htmlContent).toContain('<h1 style="color: #4f46e5;">Olá, Mundo!</h1>');
    expect(parsed.htmlContent).toContain('Preserva imagens e formatação:');
    expect(parsed.htmlContent).toContain('<table');
  });

  it('deve converter imagens inline (cid) em URLs de dados Base64 no HTML', async () => {
    const emlPath = path.join(__dirname, 'test-emails', 'sample.eml');
    const emlBuffer = fs.readFileSync(emlPath);

    const parsed = await parserService.parse(emlBuffer);

    // The EML has an inline attachment with CID "inline-logo" and contentType "image/png"
    // The parser should replace <img src="cid:inline-logo" ...> with src="data:image/png;base64,..."
    expect(parsed.htmlContent).not.toContain('src="cid:inline-logo"');
    expect(parsed.htmlContent).toContain('src="data:image/png;base64,');
  });
});
