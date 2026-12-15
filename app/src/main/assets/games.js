import {cells,sortedShape,trace} from './engine.js';
import {tableBoard} from './table.js';
import {icon} from './icons.js';
import {modeNames,total,multiplier,rules} from './session.js';
import {presets} from './difficulty.js';

export const help={
 Memória:'Vire duas cartas. Um par vale um ponto e dá outra jogada. Se errar, a vez passa ao adversário. O bot só lembra cartas já vistas. No modo Sozinho, encontre todos os pares dentro do limite de erros. No Infinito ou Treino, você pode trocar o tamanho da mesa, o baralho e jogar em 2 jogadores no mesmo aparelho.',
 Palavra:'Descubra a palavra em seis tentativas de cinco letras. Digite sem acentos e use C para Ç. A dica revela uma posição na própria grade. No Modo Difícil, pistas verdes e amarelas precisam ser reutilizadas nas tentativas seguintes.',
 Echo:'Memorize os blocos azuis. Quando apagarem, toque nas mesmas casas. No Modo Ordem (Infinito/Treino), reproduza na sequência exata em que acenderam. A rapidez dá pontos extras e o contorno azul mostra casas esquecidas.',
 Solo:'Toque no único símbolo que aparece uma vez antes de acabar o tempo. Os demais aparecem duas ou três vezes. Observe a silhueta, a cor e o detalhe central de cada forma.',
 Mosaic:'Arraste cada peça ou selecione-a e toque no destino do bloco marcado. Evite as casas com ×. Desfazer devolve a peça, mas a jogada conta. A dica mostra um encaixe possível ou sugere desfazer.',
 Prism:'Gire os espelhos para levar a luz por todas as estrelas até o portal verde. A dica destaca um espelho que precisa girar e Resetar volta os espelhos ao início da fase. Menos giros dão mais pontos.',
 Pulse:'Toque em Iniciar. Aperte de novo quando o marcador branco cruzar a faixa verde. O centro dourado vale um Perfeito. No nível Mestre, algumas passagens invertem a direção da esquerda para a direita.'
};
export function instructions(r){
 if(r.game==='Memória'||r.game==='Palavra'){
   const word=r.game==='Palavra';
   const legend=word?'<div class="legend"><b data-mark="2">Lugar certo</b><b data-mark="1">Outro lugar</b><b data-mark="0">Ausente</b></div>':'';
   const goal=word?'Descubra a palavra':'Vença a partida';
   return '<p>'+help[r.game]+'</p>'+legend+(r.mode==='practice'||r.opponent==='local'?'':'<p>'+goal+(r.mode==='daily'?' para ganhar uma estrela.':' para avançar. Uma derrota custa uma vida.')+'</p>');
 }
 const puzzle=['Mosaic','Prism'].includes(r.game);
 const goal=r.mode==='endless'?'Três vidas. '+(puzzle?'Uma dica por fase. Exceder o limite de jogadas custa uma vida. ':'Cada erro custa uma vida. ')+
   'A cada três acertos seguidos, o multiplicador aumenta até ×4.':
   r.legacy?'Partida da versão anterior. Valem as regras originais.':
   'Estrela com '+rules.stars[r.game]+' de '+total(r.game?r:r)+(puzzle?' soluções no mínimo de jogadas, sem dicas.':' acertos.');
 const detail=r.legacy&&r.game==='Solo'?'Toque na única forma que aparece uma vez.':help[r.game];
 return '<p>'+detail+'</p><p>'+goal+'</p>';
}

// Three distinct visual palettes & shape sets for Solo, each with exact visual centroids [cx, cy]
// so inner badges never clip asymmetrical silhouettes like crescents or triangles.
const soloSets={
 classic:{
  names:['Triângulo','Círculo','Quadrado','Estrela','Hexágono','Coração','Losango','Cruz','Lua','Flor'],
  outlines:[
   'M43 11Q50 -1 57 11L96 82Q103 95 88 95H12Q-3 95 4 82Z',
   'M50 2a48 48 0 1 0 .1 0',
   'M19 3H81Q97 3 97 19V81Q97 97 81 97H19Q3 97 3 81V19Q3 3 19 3',
   'M45 8Q50 -2 55 8L66 29L91 34Q102 36 94 45L76 63L80 87Q82 99 71 93L50 82L29 93Q18 99 20 87L24 63L6 45Q-2 36 9 34L34 29Z',
   'M30 6H70Q76 6 79 12L97 44Q100 50 97 56L79 88Q76 94 70 94H30Q24 94 21 88L3 56Q0 50 3 44L21 12Q24 6 30 6',
   'M50 94C-51 32 31 -20 50 22C69 -20 151 32 50 94',
   'M44 5Q50 -1 56 5L95 44Q101 50 95 56L56 95Q50 101 44 95L5 56Q-1 50 5 44Z',
   'M34 4H66V34H96V66H66V96H34V66H4V34H34Z',
   'M68 5C29 28 48 79 95 67A48 48 0 1 1 68 5Z',
   'M50 21C64 -15 105 16 78 38C119 48 93 93 66 73C73 109 27 109 34 73C7 93 -19 48 22 38C-5 16 36 -15 50 21Z'
  ],
  centers:[[50,64],[50,50],[50,50],[50,54],[50,50],[50,48],[50,50],[50,50],[31,56],[50,54]],
  colors:[
   ['#d875ff','#9b19e2','#641493'],['#5dc7ff','#1688f4','#073ab4'],['#ff9bbe','#ff4584','#cb1941'],
   ['#fff487','#ffca05','#ec8000'],['#6dffe5','#0de0bd','#009284'],['#ff917a','#ff4427','#be1518'],
   ['#c7ff50','#84d912','#3b8b08'],['#b2aaff','#7065ef','#4122b8'],['#ffca77','#ff842a','#bb400a'],
   ['#ff9cdb','#ee45b2','#9d2677']
  ]
 },
 beach:{
  names:['Concha','Sol','Gota','Estrela-mar','Bandeira','Âncora','Onda','Folha','Peixe','Escudo'],
  outlines:[
   'M50 8C80 8 96 36 92 66L76 92H24L8 66C4 36 20 8 50 8Z',
   'M50 4L60 22L80 14L76 34L96 42L80 56L92 74L72 76L72 96L50 86L28 96L28 76L8 74L20 56L4 42L24 34L20 14L40 22Z',
   'M50 4C32 28 12 46 12 66a38 38 0 0 0 76 0C88 46 68 28 50 4Z',
   'M45 8Q50 -2 55 8L66 29L91 34Q102 36 94 45L76 63L80 87Q82 99 71 93L50 82L29 93Q18 99 20 87L24 63L6 45Q-2 36 9 34L34 29Z',
   'M14 8H86V64L50 94L14 64Z',
   'M50 6L88 26L78 88H22L12 26Z',
   'M8 58C18 22 44 12 68 24C84 32 94 50 92 74C82 88 24 94 8 58Z',
   'M18 82C6 42 30 8 88 12C90 66 56 96 18 82Z',
   'M12 50C24 22 52 16 74 36L94 20V80L74 64C52 84 24 78 12 50Z',
   'M50 6L90 22V54C90 76 70 90 50 96C30 90 10 76 10 54V22Z'
  ],
  centers:[[50,54],[50,52],[50,62],[50,54],[50,48],[50,52],[52,54],[52,48],[46,50],[50,50]],
  colors:[
   ['#ffd29d','#ff894c','#c94518'],['#fff275','#ffb703','#db7500'],['#7be3ff','#00a8e8','#0063a6'],
   ['#ff99ac','#ff4d6d','#b8183b'],['#a8ff78','#38b000','#1e6b00'],['#98f5e1','#00b4a2','#006e6e'],
   ['#90e0ef','#0077b6','#023e8a'],['#d4fc79','#65c420','#2d7a0c'],['#ffbe76','#f06529','#a83308'],
   ['#c7b8ff','#7b5bf2','#4727b0']
  ]
 },
 cosmos:{
  names:['Foguete','Planeta','Cristal','Estrela','Hexágono','Lua','Cometa','Escudo','Sino','Orbe'],
  outlines:[
   'M50 4C70 20 76 46 76 74L92 92H8L24 74C24 46 30 20 50 4Z',
   'M50 14a36 36 0 1 0 .1 0M6 58Q50 76 94 42',
   'M50 4L88 36L72 94H28L12 36Z',
   'M50 4L61 36L96 50L61 64L50 96L39 64L4 50L39 36Z',
   'M30 6H70Q76 6 79 12L97 44Q100 50 97 56L79 88Q76 94 70 94H30Q24 94 21 88L3 56Q0 50 3 44L21 12Q24 6 30 6',
   'M68 5C29 28 48 79 95 67A48 48 0 1 1 68 5Z',
   'M14 14L88 28L72 72L28 88Z',
   'M50 6L92 24L82 76L50 96L18 76L8 24Z',
   'M22 14H78L92 84H8Z',
   'M50 4a46 46 0 1 0 .1 0'
  ],
  centers:[[50,58],[50,50],[50,52],[50,50],[50,50],[31,56],[50,50],[50,50],[50,54],[50,50]],
  colors:[
   ['#ff9a8b','#ff4b5c','#b01630'],['#8ce9ff','#1a8fe3','#0a4499'],['#e0aaff','#9d4edd','#5a189a'],
   ['#fff38a','#ffc300','#d47f00'],['#72efdd','#00bfa6','#006d67'],['#ffd166','#f77f00','#ad4600'],
   ['#ff99c8','#f15bb5','#9b1d70'],['#a0c4ff','#4361ee','#24249c'],['#caffbf','#52b788','#1b6e49'],
   ['#bdb2ff','#7209b7','#3c096c']
  ]
 }
};

export function scoreText(game,r){
 if(r.summary)return r.summary;
 if(!r.low)return r.score+'/'+r.max+(r.puzzle?' perfeitos':' acertos');
 return r.score+(game==='Prism'?' giros':' colocações');
}
const button=(key,title,content,cls='cream round')=>'<button data-act="'+key+'" aria-label="'+title+'" class="'+cls+'">'+content+'</button>';
const cell=(i,content='',label='Casa '+(i+1))=>'<button class="cell" data-cell="'+i+'" aria-label="'+label+'">'+content+'</button>';

function shape(id,i,theme='classic'){
 const set=soloSets[theme]||soloSets.classic;
 const n=id%set.names.length;
 const colors=set.colors[n];
 const [cx,cy]=set.centers[n];
 const detail=id>=10
  ?'<g transform="translate('+cx+' '+cy+')"><circle r="15" fill="#fff9df" stroke="#4a1535" stroke-width="4.5"/><circle r="5.5" fill="#4a1535"/></g>'
  :'';
 return '<svg class="shape" viewBox="0 0 100 104" aria-hidden="true"><defs><linearGradient id="g'+i+'" x2=".23" y2="1"><stop stop-color="'+colors[0]+'"/><stop offset=".55" stop-color="'+colors[1]+'"/><stop offset="1" stop-color="'+colors[2]+'"/></linearGradient></defs><path d="'+set.outlines[n]+'" transform="translate(0 5)" fill="'+colors[2]+'"/><path d="'+set.outlines[n]+'" fill="url(#g'+i+')" stroke="#fff7" stroke-width="1.6" stroke-linejoin="round"/>'+detail+'</svg>';
}
function piece(s,id){
 const a=sortedShape(s),cols=1+Math.max(...a.map(p=>p[0])),rows=1+Math.max(...a.map(p=>p[1]));
 return '<button aria-label="Peça '+(id+1)+'" class="piece" data-piece="'+id+'"><span class="blocks color'+id+'" style="--cols:'+cols+';--rows:'+rows+'">'+a.map(([x,y],j)=>'<b style="grid-area:'+(y+1)+'/'+(x+1)+'" data-anchor="'+j+'"></b>').join('')+'</span></button>';
}
export function showShapes(app,run,data,selected){
 const grid=app.querySelector('.mosaic-grid');
 grid.innerHTML=cells(data.size**2).map(i=>{
   const fixed=(1<<i)&data.holes;
   const item=run.placed.find(p=>(1<<i)&p.mask);
   const kind=fixed?'fixed':item?'block color'+item.id:'empty';
   return '<button class="'+kind+'" data-cell="'+i+'" aria-label="Casa '+(i+1)+'" '+(fixed||item?'disabled':'')+'>'+(fixed?'×':'')+'</button>';
 }).join('');
 const rack=app.querySelector('.rack');
 rack.innerHTML=data.shapes.map((s,i)=>run.placed.some(p=>p.id===i)?'':piece(s,i)).join('');
 rack.querySelector('[data-piece="'+selected+'"]')?.classList.add('chosen');
 app.querySelector('.instruction').textContent=selected===null?'Encaixe as peças nas casas livres':'Toque onde vai o bloco com ponto';
}
function prismBoard(p){
 const [x,y]=p.exit;
 const portal=x===5?'right-edge':y<0?'top-edge':'bottom-edge';
 return '<div class="prism-grid">'+cells(25).map(i=>{
    if(p.mirrors.includes(i))return cell(i,'<i></i>','Espelho '+(p.mirrors.indexOf(i)+1));
    return '<span>'+(i===p.star||i===p.second?icon('star'):'')+'</span>';
 }).join('')+'<div class="source" style="top:'+((p.row+.5)*20)+'%"></div><div class="portal '+portal+'" style="--pos:'+(((x===5?y:x)+.5)*20)+'%"></div><svg class="light" viewBox="0 0 500 500"><polyline class="beam-glow" fill="none"/><polyline class="beam-flow" fill="none"/></svg></div>';
}
export function updateBeam(app,p,bits){
 const grid=app.querySelector('.prism-grid');
 const {path,star,second,won}=trace(p,bits);
 p.mirrors.forEach((v,i)=>grid.querySelector('[data-cell="'+v+'"]').classList.toggle('down',!!(bits&(1<<i))));
 const pts=path.map(([x,y])=>[100*x,100*y].join(',')).join(' ');
 grid.querySelectorAll('polyline').forEach(line=>line.setAttribute('points',pts));
 grid.children[p.star].classList.toggle('charged',star);
 if(p.second!=null)grid.children[p.second].classList.toggle('charged',!!second);
 grid.querySelector('.portal')?.classList.toggle('lit',won);
 return won;
}
export function statusLine(r,b){
 const presetTag=r.mode!=='daily'&&r.opts?.preset&&r.opts.preset!=='classic'?' · '+presets[r.opts.preset].label:'';
 if(r.game==='Prism'||r.game==='Mosaic'){
   const unit=r.game==='Prism'?'giros':'jogadas';
   if(r.mode!=='endless'&&r.moves===1)return '1 '+unit.slice(0,-1);
   return r.moves+(r.mode==='endless'?' / '+b.limit:'')+' '+unit+presetTag;
 }
 if(r.game==='Memória'||r.game==='Palavra'){
   const hard=r.game==='Palavra'&&r.opts?.hard?' · Difícil':'';
   return r.mode==='endless'?'Nível '+r.level+hard:hard.slice(3);
 }
 if(r.mode!=='endless')return 'Rodada '+(r.round+1)+' / '+total(r);
 return 'Nível '+r.level+presetTag+(b?.ordered?' · Ordem':'');
}
export function hearts(n){
 return cells(rules.hearts).map(i=>'<span class="'+(i<n?'':'lost')+'">'+icon('heart')+'</span>').join('');
}
export function drawGame(run,data,brand,sound,best){
 const {game,mode}=run,infinite=mode==='endless';
 const meter='<div class="meter"><div><i class="fill"></i></div><span class="seconds"></span></div>';
 const hint=button('hint','Dica',icon('idea'));
 let instruction,play,tools;
 switch(game){
 case 'Memória':
 case 'Palavra':
  ({instruction,play,tools}=tableBoard(run,data));break;
 case 'Echo':
  instruction=data.ordered?'Memorize a ordem ('+data.row.length+' casas)':'Memorize '+data.row.length+' casas';
  play='<div class="keys echo-grid">'+cells(data.size**2).map(i=>cell(i)).join('')+'</div>';
  tools=meter;break;
 case 'Solo':{
  const set=soloSets[data.theme]||soloSets.classic;
  instruction='Qual símbolo aparece só uma vez?';
  play='<div class="keys solo-grid">'+data.row.map((n,i)=>cell(i,shape(n,i,data.theme),set.names[n%10]+(n>=10?' com miolo':''))).join('')+'</div>';
  tools=data.ms?meter:'Escolha uma forma';break;
 }
 case 'Mosaic':
  instruction='Encaixe as peças nas casas livres';
  play='<div class="mosaic-grid"></div>';
  tools='<div class="rack"></div><div class="piece-actions">'+button('undo','Desfazer',icon('undo'))+(run.legacy?'':hint)+'</div>';break;
 case 'Prism':
  instruction=data.second!=null?'Acenda as duas estrelas e saia':'Leve a luz pela estrela até a saída';
  play=prismBoard(data);
  tools='<span class="par">'+icon('star')+' Ideal · '+data.goal+(data.goal===1?' giro':' giros')+'</span>'+
    '<div class="prism-actions">'+button('resetPrism','Resetar espelhos',icon('undo'),'cream round')+' '+
    button('hint','Dica de espelho',icon('idea')+' Dica','cream hint')+'</div>';break;
 case 'Pulse':
  instruction=data.reverse?'Passagem invertida · toque para iniciar':'Toque para iniciar a passagem';
  play='<div class="timing'+(data.reverse?' reverse':'')+'">'+icon(data.reverse?'arrowLeft':'arrow')+'<div class="track"><div class="zone" style="left:'+data.left+'%;width:'+data.width+'%"></div><i class="ghost-mark"></i><i class="marker"></i></div>'+
    '<div class="dial">'+button('pulse','Toque de precisão','INICIAR','pulse-btn')+'</div></div>';
  tools='<span class="timing-note">Mire no centro dourado</span>';break;
 }
 const progress=infinite?'<div class="hearts" aria-label="'+run.lives+' vidas">'+hearts(run.lives)+'</div>':
  '<div class="rounds">'+cells(total(run)).map(i=>'<b class="'+(i===run.round?'now':i<run.round?(run.hits[i]?'ok':'fail'):'')+'"></b>').join('')+'</div>';
 const puzzle=game==='Prism'||game==='Mosaic';
 const table=game==='Memória'||game==='Palavra';
 const target=infinite?best:run.legacy?'—':table?(game==='Memória'?(run.opponent==='local'?'2P':'Vencer'):'Acertar'):rules.stars[game]+' / '+total(run);
 const tuneBtn=mode!=='daily'||game==='Palavra'?button('tune','Ajustes do jogo',icon('tune')):'';
 return '<div class="page play '+game+'" style="--side:'+(data.size||4)+'"><header class="beach">'+button('home','Início',icon('back'))+brand+button('pause','Pausar',icon('pause'))+
  '<div class="game-name"><h1>'+(game==='Palavra'?'Encontre a palavra':game)+'</h1><div class="sub">'+(game==='Palavra'?(run.opts?.hard?'Modo Difícil':''):statusLine(run,data))+'</div></div>'+
  '<div class="progress">'+(infinite&&(puzzle||game==='Palavra')?'<span>Nível '+run.level+'</span>':'')+progress+'</div></header>'+
  '<div class="hud"><div><small>Pontos</small><strong id="points">'+run.points+'</strong></div>'+
  '<div><small>Combo</small><strong id="combo">'+run.combo+' · ×'+multiplier(run.combo)+'</strong></div>'+
  '<div><small>'+icon(infinite?'cup':'star')+(infinite?'Recorde':'Meta')+'</small><strong id="best">'+target+'</strong></div></div>'+
  '<h2 class="instruction" aria-live="polite">'+instruction+'</h2><div class="arena"><div class="tray">'+play+'</div></div>'+
  '<div class="tools">'+tools+'</div><footer class="cream">'+button('sound','Som',icon(sound?'sound':'mute'))+tuneBtn+
  button('mode','Escolher modo',icon(infinite?'infinity':'sun')+modeNames[mode],'mode')+button('help','Como jogar',icon('help'))+'</footer></div>';
}
