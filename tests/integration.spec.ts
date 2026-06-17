import * as fs from 'fs';
import * as path from 'path';
import { handler } from '../src/handlers/convert-email';
import { ConvertEmailRequest } from '../src/interfaces/email.interface';

describe('Integration - EML to PDF Converter Handler', () => {
  jest.setTimeout(30000);

  it('deve converter com sucesso o evento de e-mail de teste em PDF base64', async () => {
    const eventPath = path.join(__dirname, '..', 'events', 'sample-event.json');
    const eventPayload: ConvertEmailRequest = JSON.parse(fs.readFileSync(eventPath, 'utf8'));

    try {
      const response = await handler(eventPayload);

      expect(response).toBeDefined();
      if (!response.success && response.error && response.error.includes('Chrome local não encontrado')) {
        console.warn('Ignorando teste de integração: Chrome não instalado no host.');
        return;
      }

      expect(response.success).toBe(true);
      expect(response.pdfBase64).toBeDefined();
      expect(response.pdfBase64!.length).toBeGreaterThan(0);
      expect(response.pages).toBeDefined();
      expect(response.pages).toBeGreaterThanOrEqual(1);

      // Verify the PDF header magic bytes (JVBER... is base64 for %PDF)
      expect(response.pdfBase64!.substring(0, 5)).toBe('JVBER');
    } catch (err: any) {
      if (err.message.includes('Chrome local não encontrado') || err.message.includes('Failed to launch the browser')) {
        console.warn('Ignorando teste de integração: Chrome não instalado no host.');
        return;
      }
      throw err;
    }
  });
});
