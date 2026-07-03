// tests/providers/avature.test.mjs — moved verbatim from test-all.mjs (#1440).
import { pass, fail, ROOT } from '../helpers.mjs';
import { join } from 'path';
import { pathToFileURL } from 'url';

console.log('\nProvider — avature (career-site SearchJobs parser)');

try {
  const avature = (await import(pathToFileURL(join(ROOT, 'providers/avature.mjs')).href)).default;
  const { parseArticles } = await import(pathToFileURL(join(ROOT, 'providers/avature.mjs')).href);

  if (avature.id === 'avature') pass('avature.id is "avature"');
  else fail(`avature.id is ${JSON.stringify(avature.id)}`);

  if (avature.detect({ name: 'X', careers_url: 'https://acme.avature.net/careers/SearchJobs' })) pass('avature.detect() claims a *.avature.net URL');
  else fail('avature.detect() should claim *.avature.net');
  if (avature.detect({ name: 'X', careers_url: 'https://evil.example/x.avature.net/y' }) === null) pass('avature.detect() rejects a path-spoofed URL');
  else fail('avature.detect() must reject path-spoofed URLs');

  // parseArticles — a compact fragment: one article with a locale-prefixed
  // JobDetail path + a posted date, one with no JobDetail link (dropped).
  const origin = 'https://acme.avature.net';
  const fragment = `
    <article class="article article--result" id="article--1">
      <div class="article__header"><div class="article__header__text">
        <h3 class="title"><a class="link" href="https://acme.avature.net/careers/JobDetail/Senior-PLM-Engineer-17304/17304?businessTitle=PLM">Senior PLM Engineer &amp; Architect</a></h3>
        <div class="article__header__text__subtitle"><span class="list-item-jobId">Job ID 17304</span><span class="list-item-posted">Posted 02-May-2026</span></div>
      </div></div>
    </article>
    <article class="article article--result" id="article--2">
      <h3 class="title"><a class="link" href="/en_US/searchjobs/JobDetail/Data-Engineer-900/900">Data Engineer</a></h3>
      <span class="list-item-location">Munich, Germany</span>
    </article>
    <article class="article article--result" id="article--3">
      <h3 class="title"><span>No link here</span></h3>
    </article>`;
  const arts = parseArticles(fragment, origin);

  if (arts.length === 2) pass('parseArticles returns 2 articles (link-less one dropped)');
  else fail(`parseArticles returned ${arts.length}, expected 2`);
  const a1 = arts.find((a) => a.id === '17304');
  if (a1 && a1.title === 'Senior PLM Engineer & Architect') pass('parseArticles decodes the title entity');
  else fail(`parseArticles title wrong: ${JSON.stringify(a1 && a1.title)}`);
  if (a1 && a1.url === 'https://acme.avature.net/careers/JobDetail/Senior-PLM-Engineer-17304/17304?businessTitle=PLM') pass('parseArticles keeps the absolute JobDetail URL');
  else fail(`parseArticles url wrong: ${JSON.stringify(a1 && a1.url)}`);
  if (a1 && a1.postedAt === Date.UTC(2026, 4, 2)) pass('parseArticles parses "Posted 02-May-2026"');
  else fail(`parseArticles postedAt wrong: ${JSON.stringify(a1 && a1.postedAt)}`);
  const a2 = arts.find((a) => a.id === '900');
  if (a2 && a2.url === 'https://acme.avature.net/en_US/searchjobs/JobDetail/Data-Engineer-900/900') pass('parseArticles resolves a relative locale-prefixed JobDetail path');
  else fail(`parseArticles relative url wrong: ${JSON.stringify(a2 && a2.url)}`);
  if (a2 && a2.location === 'Munich, Germany') pass('parseArticles extracts a rendered location when present');
  else fail(`parseArticles location wrong: ${JSON.stringify(a2 && a2.location)}`);
  if (parseArticles('<div>no articles</div>', origin).length === 0) pass('parseArticles returns [] when no articles present');
  else fail('parseArticles should return [] for markup with no articles');
} catch (e) {
  fail(`avature provider tests crashed: ${e.message}`);
}

