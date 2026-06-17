# Conversor de EML para PDF (AWS Lambda Node.js 20 & TypeScript)

Este projeto é uma função AWS Lambda desenvolvida em **Node.js 20** com **TypeScript** para converter arquivos de e-mail `.eml` em arquivos PDF de alta fidelidade visual. 

O projeto usa **Puppeteer** e **@sparticuz/chromium** para renderização fiel do HTML do e-mail, incluindo a preservação de imagens inline (`cid:`), tabelas e estilos CSS. A função é empacotada como uma **imagem de container Docker** (`PackageType: Image`) no AWS SAM para garantir que todas as dependências de sistema do Chromium (como bibliotecas NSS, fontes e bibliotecas gráficas) estejam instaladas corretamente tanto localmente quanto na nuvem.

---

## 📋 Pré-requisitos

Para executar e testar este projeto localmente, você precisará de:

1. **Node.js 20.x** e npm instalados.
2. **Docker** instalado e em execução (obrigatório para rodar a Lambda localmente).
3. **AWS SAM CLI** instalado.

---

## 📂 Estrutura do Projeto

A estrutura segue boas práticas de Clean Architecture e SOLID:

```text
.
├── src/
│   ├── handlers/
│   │   └── convert-email.handler.ts    # Handler de entrada da Lambda
│   ├── services/
│   │   ├── eml-parser.service.ts       # Parsing de EML e injeção de imagens inline
│   │   └── pdf-generator.service.ts    # Geração de PDF via Puppeteer/Chromium
│   └── interfaces/
│       └── email.interface.ts          # Definições de tipos e interfaces
├── events/
│   └── sample-event.json               # Evento JSON de teste local (EML em Base64)
├── tests/
│   ├── test-emails/
│   │   └── sample.eml                  # E-mail EML real com imagem inline e tabela para testes
│   ├── eml-parser.service.spec.ts      # Testes unitários do parser
│   └── integration.spec.ts             # Testes de integração da conversão completa
├── Dockerfile                          # Build multi-stage da Lambda e instalação de dependências do Chromium
├── template.yaml                       # Configuração do AWS SAM
├── package.json                        # Dependências do projeto
├── tsconfig.json                       # Configuração do TypeScript
└── README.md                           # Instruções de uso (este arquivo)
```

---

## 🛠️ Como Compilar e Construir o Projeto

O AWS SAM compila o código e monta a imagem Docker automaticamente. Execute o comando abaixo na raiz do projeto:

```bash
sam build
```

Este comando irá ler o `template.yaml`, acionar o `Dockerfile` e realizar o build da imagem contendo o código compilado e todas as dependências do sistema operacional necessárias para o Chromium funcionar.

---

## 🚀 Como Executar Localmente

Com a imagem construída, você pode invocar a função localmente simulando o ambiente da AWS Lambda usando o arquivo de evento de teste:

```bash
sam local invoke EmailToPdfFunction --event events/sample-event.json
```

### Formato do Evento de Entrada (`events/sample-event.json`)
A Lambda espera um objeto JSON com o nome do arquivo e o conteúdo do arquivo `.eml` codificado em Base64:

```json
{
  "fileName": "email.eml",
  "contentBase64": "..."
}
```

### Formato da Resposta de Saída
A resposta retornará se a conversão foi bem-sucedida, o número de páginas do PDF gerado e o arquivo PDF codificado em Base64:

```json
{
  "success": true,
  "pdfBase64": "JVBERi0xLjQK...",
  "pages": 1
}
```

*Dica: Você pode decodificar o valor de `pdfBase64` gerado no terminal para um arquivo `.pdf` no seu computador para visualizar o resultado.*

---

## 🧪 Como Executar os Testes

O projeto conta com testes unitários e de integração utilizando **Jest**.

### 1. Instalar as dependências na máquina host:
```bash
npm install
```

### 2. Rodar a suíte de testes completa:
```bash
npm run test
```

*Nota: Os testes de integração tentarão utilizar o navegador Chrome/Chromium instalado localmente no seu sistema operacional. Caso ele não seja encontrado, o teste de integração será ignorado graciosamente para não quebrar builds headless, mas os testes unitários serão executados integralmente.*

---

## ⚙️ Detalhes da Arquitetura e Decisões de Design

1. **Pacote de Imagem Docker (`PackageType: Image`)**: Escolhido para contornar o limite de 250MB da AWS Lambda ao usar Puppeteer + Chromium e para pré-instalar todas as bibliotecas Linux nativas requeridas pelo Chromium headless no Amazon Linux 2023 (evitando erros de falta de biblioteca como `libnss3.so`).
2. **Resolução de Imagens Inline (CIDs)**: O `EmlParserService` escaneia o corpo HTML do e-mail em busca de referências `cid:<content-id>`. Caso encontre, busca o anexo correspondente no e-mail e faz o inline utilizando Data URLs Base64 (`data:image/png;base64,...`), garantindo que o PDF gerado tenha todas as imagens originais incorporadas off-line.
3. **Cabeçalho de Impressão Profissional**: O `PdfGeneratorService` monta um cabeçalho profissional no topo do PDF com dados de `De`, `Para`, `Cc`, `Data` e `Assunto`, exatamente como os clientes Outlook, Gmail e Apple Mail exibem ao imprimir e-mails.
4. **Resiliência de Layout**: O arquivo PDF é gerado no padrão A4 com margens otimizadas, e regras CSS de `@media print` (`page-break-inside: avoid`) são injetadas para evitar que imagens, tabelas ou blocos importantes de texto sejam cortados de forma indesejada no meio de quebras de página.
