import PDFDocument from 'pdfkit';
import { Document, HeadingLevel, Packer, Paragraph } from 'docx';

export const buildGenerationExport = async (generation, format) => {
  const heading = generation.category || 'Generation';
  const metadata = `Created: ${new Date(generation.createdAt).toLocaleString()}\n\nPrompt:\n${generation.prompt}\n\n`;
  const markdown = `# ${heading}\n\n${metadata}${generation.content}\n`;

  if (format === 'md') {
    return {
      contentType: 'text/markdown; charset=utf-8',
      extension: 'md',
      buffer: Buffer.from(markdown, 'utf8'),
    };
  }

  if (format === 'docx') {
    const document = new Document({
      sections: [{
        children: [
          new Paragraph({ text: heading, heading: HeadingLevel.HEADING_1 }),
          new Paragraph({ text: `Created: ${new Date(generation.createdAt).toLocaleString()}` }),
          new Paragraph({ text: 'Prompt', heading: HeadingLevel.HEADING_2 }),
          new Paragraph({ text: generation.prompt }),
          new Paragraph({ text: 'Output', heading: HeadingLevel.HEADING_2 }),
          ...generation.content.split(/\r?\n/).map((text) => new Paragraph({ text })),
        ],
      }],
    });
    return {
      contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      extension: 'docx',
      buffer: await Packer.toBuffer(document),
    };
  }

  if (format === 'pdf') {
    const buffer = await new Promise((resolve, reject) => {
      const document = new PDFDocument({ margin: 56 });
      const chunks = [];
      document.on('data', (chunk) => chunks.push(chunk));
      document.on('end', () => resolve(Buffer.concat(chunks)));
      document.on('error', reject);
      document.fontSize(20).text(heading);
      document.moveDown().fontSize(10).fillColor('#555').text(`Created: ${new Date(generation.createdAt).toLocaleString()}`);
      document.moveDown().fillColor('#111').fontSize(14).text('Prompt');
      document.moveDown(0.5).fontSize(11).text(generation.prompt);
      document.moveDown().fontSize(14).text('Output');
      document.moveDown(0.5).fontSize(11).text(generation.content);
      document.end();
    });
    return { contentType: 'application/pdf', extension: 'pdf', buffer };
  }

  return null;
};
