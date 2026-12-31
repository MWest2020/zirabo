// Asks Claude Haiku once, per candidate word, whether an ordinary native speaker would recognise it
// (Mark, mail 30 Dec 2026: 'laat een haiku agent een keer langslopen'):
//   node generator/groeiwoord-haiku.mjs [--dry-run]
//
// Candidates are every word the whole dictionary accepts on any rung; they go to
// data/<lang>/groeiwoord-candidates.txt, the answers to data/<lang>/groeiwoord-verdicts.json
// (word -> "yes"/"no"). Only words without a verdict are asked, through the Message Batches API.
// Needs ANTHROPIC_API_KEY in the environment or ~/.config/anthropic/api.env; the spend is added to
// ~/.local/state/api-ledger/ledger.tsv. Refuses to start when the estimate is above MAX_USD.
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { buildLadders, LANGS } from './groeiwoord.mjs';
import { isMain, ROOT } from './lib.mjs';

const MODEL = 'claude-haiku-5-5';
const PER_REQUEST = 40;
const MAX_USD = 2;
/** USD per million tokens, Message Batches API, prompts up to 100k tokens. */
const PRICE = { input: 0.05, output: 0.25 };
const NAMES = { nl: 'Dutch', en: 'English', de: 'German', fr: 'French', es: 'Spanish' };
const NOTES = {
  nl: '', en: '',
  de: ' Words are written in lower case and umlauts may be spelled out or dropped as usual in word games.',
  fr: ' Words are written in lower case without accents, as usual in word games: judge the accented word they stand for.',
  es: ' Words are written in lower case without accents, as usual in word games: judge the accented word they stand for.',
};

const API = 'https://api.anthropic.com/v1/messages/batches';

function apiKey() {
  if (process.env.ANTHROPIC_API_KEY) return process.env.ANTHROPIC_API_KEY;
  const env = readFileSync(join(homedir(), '.config/anthropic/api.env'), 'utf8');
  const m = env.match(/^(?:export )?ANTHROPIC_API_KEY=["']?([^"'\s]+)/m);
  if (!m) throw new Error('no ANTHROPIC_API_KEY');
  return m[1];
}

async function call(url, body) {
  const res = await fetch(url, {
    method: body ? 'POST' : 'GET',
    headers: { 'x-api-key': apiKey(), 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  return res.text();
}

function request(lang, list, id) {
  return {
    custom_id: id,
    params: {
      model: MODEL,
      max_tokens: 16000,
      output_config: {
        effort: 'low',
        format: {
          type: 'json_schema',
          schema: {
            type: 'object',
            additionalProperties: false,
            required: ['verdicts'],
            properties: {
              verdicts: {
                type: 'array',
                items: {
                  type: 'object',
                  additionalProperties: false,
                  required: ['word', 'answer'],
                  properties: { word: { type: 'string' }, answer: { type: 'string', enum: ['yes', 'no'] } },
                },
              },
            },
          },
        },
      },
      messages: [{
        role: 'user',
        content: `For each ${NAMES[lang]} word below answer: "Is this a normal, correctly spelled word that an ordinary adult native speaker of ${NAMES[lang]} would recognise (including normal inflections)?" yes or no. A word can have more than one meaning; one normal meaning is enough. Plurals, verb forms and adjective forms that people really use count; forms that only exist on paper in a word list do not.${NOTES[lang]} Give every word exactly once, spelled as given.\n\n${list.join('\n')}`,
      }],
    },
  };
}

const file = (lang, name) => join(ROOT, `data/${lang}/${name}`);
const verdictsOf = (lang) => (existsSync(file(lang, 'groeiwoord-verdicts.json'))
  ? JSON.parse(readFileSync(file(lang, 'groeiwoord-verdicts.json'), 'utf8')) : {});

async function main(dryRun) {
  const requests = [];
  const asked = new Map();
  const verdicts = {};
  const candidates = {};
  for (const lang of LANGS) {
    candidates[lang] = Object.values(buildLadders(lang).accept).flat().sort();
    writeFileSync(file(lang, 'groeiwoord-candidates.txt'), `${candidates[lang].join('\n')}\n`);
    verdicts[lang] = verdictsOf(lang);
    const todo = candidates[lang].filter((w) => !verdicts[lang][w]);
    for (let i = 0; i < todo.length; i += PER_REQUEST) {
      const id = `${lang}-${i / PER_REQUEST}`;
      asked.set(id, { lang, list: todo.slice(i, i + PER_REQUEST) });
      requests.push(request(lang, asked.get(id).list, id));
    }
    console.log(`${lang}: ${candidates[lang].length} candidates, ${todo.length} to ask`);
  }
  // generous: 4 characters a token in, and out 20 tokens a word plus 2000 of thinking a request
  const words = [...asked.values()].reduce((n, r) => n + r.list.length, 0);
  const estimate = (JSON.stringify(requests).length / 4 * PRICE.input + (words * 20 + requests.length * 2000) * PRICE.output) / 1e6;
  console.log(`${requests.length} requests, estimate USD ${estimate.toFixed(3)}`);
  if (estimate > MAX_USD) throw new Error(`estimate above USD ${MAX_USD}`);
  if (dryRun || !requests.length) return;

  let batch = JSON.parse(await call(API, { requests }));
  console.log(`batch ${batch.id}`);
  while (batch.processing_status !== 'ended') {
    await new Promise((r) => { setTimeout(r, 15000); });
    batch = JSON.parse(await call(`${API}/${batch.id}`));
  }
  const usage = { input: 0, output: 0 };
  let failed = 0;
  for (const line of (await call(batch.results_url)).split('\n').filter(Boolean)) {
    const { custom_id: id, result } = JSON.parse(line);
    if (result.type !== 'succeeded') { failed++; console.log(id, result.type, JSON.stringify(result.error ?? '')); continue; }
    const { message } = result;
    usage.input += message.usage.input_tokens;
    usage.output += message.usage.output_tokens;
    if (message.stop_reason !== 'end_turn') { failed++; console.log(id, message.stop_reason); continue; }
    const { lang, list } = asked.get(id);
    const wanted = new Set(list);
    for (const v of JSON.parse(message.content.find((c) => c.type === 'text').text).verdicts) {
      if (wanted.has(v.word)) verdicts[lang][v.word] = v.answer;
    }
  }
  const usd = (usage.input * PRICE.input + usage.output * PRICE.output) / 1e6;
  appendFileSync(join(homedir(), '.local/state/api-ledger/ledger.tsv'), `${new Date().toISOString()}\tgroeiwoord-haiku\t${usd.toFixed(4)}\n`);
  console.log(`USD ${usd.toFixed(4)} (${usage.input} in, ${usage.output} out), ${failed} requests failed`);
  for (const lang of LANGS) {
    const sorted = candidates[lang].filter((w) => verdicts[lang][w]).map((w) => [w, verdicts[lang][w]]);
    writeFileSync(file(lang, 'groeiwoord-verdicts.json'), `${JSON.stringify(Object.fromEntries(sorted), null, 0).replace(/,/g, ',\n')}\n`);
    console.log(`${lang}: ${sorted.filter(([, a]) => a === 'no').length} no, ${candidates[lang].length - sorted.length} without a verdict`);
  }
}

if (isMain(import.meta.url)) await main(process.argv.includes('--dry-run'));
