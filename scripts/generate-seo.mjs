import {unlink, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {getPublicSiteUrl} from './site-url.mjs';

const outputDirectory = resolve('dist');
const siteUrl = getPublicSiteUrl();
const sitemapPath = resolve(outputDirectory, 'sitemap.xml');

const robotsLines = ['User-agent: *', 'Allow: /'];
if (siteUrl) {
  robotsLines.push(`Sitemap: ${new URL('sitemap.xml', siteUrl).href}`);
}
await writeFile(resolve(outputDirectory, 'robots.txt'), `${robotsLines.join('\n')}\n`, 'utf8');

if (siteUrl) {
  const escapeXml = (value) =>
    value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const sitemap = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    `  <url><loc>${escapeXml(siteUrl)}</loc></url>`,
    '</urlset>',
    '',
  ].join('\n');
  await writeFile(sitemapPath, sitemap, 'utf8');
  console.log(`Generated sitemap for ${siteUrl}`);
} else {
  try {
    await unlink(sitemapPath);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  console.log('SITE_URL is not set; robots.txt is ready and sitemap.xml will be generated after deployment URL is configured.');
}
