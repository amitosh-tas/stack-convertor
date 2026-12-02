import path from 'node:path';
import archiver from 'archiver';

export function streamZip(response, name, files) {
  const filename = String(name).replace(/[^a-z0-9-_]/gi, '-').slice(0, 50) + '.zip';
  response.attachment(filename);
  const zip = archiver('zip', { zlib: { level: 8 } });
  zip.on('error', error => response.destroy(error));
  zip.pipe(response);

  for (const [file, content] of Object.entries(files)) {
    if (typeof content === 'string' && !file.includes('..') && !path.isAbsolute(file)) {
      zip.append(content, { name: file });
    }
  }
  zip.finalize();
}
