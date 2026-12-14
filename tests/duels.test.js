import assert from 'node:assert/strict';
import test from 'node:test';
import {random} from '../app/src/main/assets/puzzles.js';
import {answers,isWord,normalize} from '../app/src/main/assets/words-pt-BR.js';
import {deal,levels,cardCount,collect,reveal,botChoice,newMatch,matchGrade,marks,keyboard,
  answerFor,newPuzzle,submit,wordGrade,hintPosition} from '../app/src/main/assets/duels.js';

test('714 respostas únicas com acentos, rotação diária, C e Ç',()=>{
  assert.equal(new Set(answers.map(normalize)).size,714);
  assert.equal(new Set(answers.map((_,i)=>answerFor({seed:i-15,round:0}))).size,714);
  for(const word of answers){
    assert.ok(/^[A-Z]{5}$/.test(normalize(word))&&isWord(word));
    assert.deepEqual(marks(word,normalize(word)),[2,2,2,2,2]);
  }
  for(const w of ['pRAiA','AÇÃO','ACAO','maçãs','AVIÃO','avião','nuvem','pão','café']){
    assert.equal(isWord(w),w.length===5,w);
  }
  assert.equal(normalize('çãéüô'),'CAEUO');
  assert.equal(isWord('ZZZZZ'),false);
});
test('duplicatas consomem primeiro a posição exata e mantêm a melhor pista no teclado',()=>{
  assert.deepEqual(marks('ARARA','RAIOS'),[1,1,0,0,0]);
  assert.deepEqual(marks('FALTA','ARARA'),[1,0,0,0,2]);
  assert.deepEqual(marks('LIMÃO','MAMÃO'),[0,0,2,2,2]);
  assert.deepEqual(marks('PRAÇA','CARTA'),[1,1,1,0,2]);
  assert.equal(keyboard('PRAIA',['FALTA','ARARA']).A,2);
  const p=newPuzzle();
  for(const word of ['ZZZZZ','BOI','']){
    p.draft=word;assert.ok(submit(p,'LIMÃO'));assert.equal(p.rows.length,0);
  }
  p.draft='LIVRO';assert.equal(submit(p,'LIMÃO'),undefined);
  p.draft='livro';assert.ok(submit(p,'LIMÃO'));assert.equal(p.rows.length,1);
  p.hint=hintPosition(p,'LIMÃO');assert.equal(p.hint,2);
  p.draft='limao';submit(p,'LIMÃO');assert.equal(wordGrade(p,'LIMÃO'),'good');
  assert.equal(hintPosition({rows:['PRATO','BAIXA','FAZIA']},'PRAIA'),undefined);
  const six=newPuzzle();
  for(const word of ['OUTRO','SABER','PULAR','NOITE','TERRA','PEDRA']){
    assert.equal(wordGrade(six,'AVIÃO'),undefined);
    six.draft=word;assert.equal(submit(six,'AVIÃO'),undefined);
  }
  assert.equal(wordGrade(six,'AVIÃO'),'miss');
  six.rows[5]='AVIAO';assert.equal(wordGrade(six,'AVIÃO'),'good');
});
test('dois toques, bloqueio e turnos, recuperação da última dupla, jogo solo',()=>{
  const deck=deal(17,0),m=newMatch('hard'),pair=deck.lastIndexOf(deck[0]);
  assert.deepEqual(deck,deal(17,0));assert.notDeepEqual(deck,deal(17,1));
  assert.equal(reveal(m,deck,0,'bot'),false);
  assert.ok(reveal(m,deck,0,'you'));
  assert.equal(reveal(m,deck,0,'you'),false);
  assert.ok(reveal(m,deck,pair,'you'));
  assert.equal(reveal(m,deck,4,'you'),false);
  assert.ok(collect(m,deck));assert.equal(m.turn,'you');
  assert.equal(reveal(m,deck,0,'you'),false);
  assert.equal(collect(m,deck),undefined);
  assert.equal(m.you,1);assert.equal(m.seen.length,0);
  const s=newMatch('solo');
  const other=deck.findIndex(x=>x!==deck[0]);
  reveal(s,deck,0,'you');reveal(s,deck,other,'you');collect(s,deck);
  assert.equal(s.turn,'you');assert.equal(s.misses,1);
  for(const face of new Set(deck)){
    reveal(s,deck,deck.indexOf(face),'you');
    reveal(s,deck,deck.lastIndexOf(face),'you');collect(s,deck);
  }
  assert.equal(matchGrade(s),'perfect');
  s.misses=12;assert.equal(matchGrade(s),'miss');
});
test('bot conhece apenas as cartas abertas e aproveita pares dos dois jogadores',()=>{
  const m=newMatch('hard');
  m.seen=[[2,4],[5,3],[8,4]];
  assert.equal(botChoice(m,random(2)),2);
  m.open=[8];assert.equal(botChoice(m,random(3)),2);
  m.removed=[2,8];m.open=[];m.seen=[[5,3]];
  const options=new Set();
  for(let i=0;i<500;i++)options.add(botChoice(m,random(i)));
  assert.equal(options.size,19);
  assert.ok(!options.has(2)&&!options.has(8)&&!options.has(5));
});
test('3.000 partidas completas contra o mesmo jogador simulado, com memória média',()=>{
  const wins=[];
  for(const level of ['easy','medium','hard']){
    let won=0;
    for(let seed=1;seed<=1000;seed++){
      const deck=deal(seed,0);
      assert.ok(deck.every(i=>deck.filter(d=>d===i).length===2));
      const m=newMatch(level),player=newMatch('medium');
      const rng=random(seed*73249);
      while(m.removed.length<cardCount){
        assert.ok(m.flips<500);
        const i=botChoice(m.turn==='you'?player:m,rng);
        assert.ok(reveal(m,deck,i,m.turn));
        assert.ok(reveal(player,deck,i,m.turn));
        assert.ok(m.seen.length<=levels[level].capacity);
        collect(m,deck);collect(player,deck);
      }
      assert.equal(m.you+m.bot,11);
      assert.equal(matchGrade(m)==='miss',m.bot>m.you);
      if(m.bot>m.you)won++;
    }
    wins.push(won);
  }
  console.log('Vitórias do bot em 1.000 partidas por nível:',wins);
  assert.ok(wins[1]>wins[0]+100&&wins[2]>wins[1]+100);
});
