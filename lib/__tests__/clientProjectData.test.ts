import { readFileSync, readdirSync } from 'node:fs';
import { expect, it } from 'vitest';

// A value import of lib/projects in a client file ships every record to the browser, unpublished ones included.
// Only direct imports are checked, and only in files that declare 'use client'.
it('never imports project data into a client component', () => {
  const files = ['app', 'components', 'hooks'].flatMap(dir =>
    readdirSync(dir, { recursive: true, encoding: 'utf8' })
      .filter(file => /\.tsx?$/.test(file))
      .map(file => `${dir}/${file}`)
  );
  const offenders = files.filter(file => {
    const source = readFileSync(file, 'utf8');
    return /^'use client'/.test(source) && /import (?!type\b)[^;]*from '@\/lib\/projects'/.test(source);
  });
  expect(files.length).toBeGreaterThan(0);
  expect(offenders).toEqual([]);
});
