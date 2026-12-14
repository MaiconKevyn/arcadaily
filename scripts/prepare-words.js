// Usage: node scripts/prepare-words.js /path/to/br-utf8.txt
// Source and attribution in assets.md. Only five-letter guesses, no proper names.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

const input=readFileSync(process.argv[2]);
if(createHash('sha256').update(input).digest('hex')!=='36ae3cead899c9746d116d2332422bc5ba23476132449d9f06911ef396bf3558'){
  throw Error('Versão diferente do vocabulário. Revise antes de atualizar.');
}
const words=new Set();
for(const word of input.toString('utf8').split(/\r?\n/)){
  if(!/^[a-záàãâéêíóôõúç]{5}$/.test(word))continue;
  words.add(word.normalize('NFD').replace(/\p{M}/gu,'').toUpperCase());
}
const list=[...words].sort();
const rows=[];
while(list.length)rows.push(list.splice(0,20).join(' '));
writeFileSync('app/src/main/assets/guesses-pt-BR.js',
  '// Gerado por scripts/prepare-words.js · br.ispell, Ricardo Ueda Karpischek e Paulo Feofiloff (IME-USP)\n'+
  '// https://users.ime.usp.br/~pf/dicios/ · CC BY 4.0 · https://creativecommons.org/licenses/by/4.0/\n'+
  'export const guesses=`'+rows.join('\n')+'`.split(/\\s+/);\n');
console.log(words.size+' palpites únicos');
