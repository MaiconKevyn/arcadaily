import {cells,sortedShape,trace} from './engine.js';
import {icon} from './icons.js';
export const help={
 Echo:'Memorize as casas durante três segundos. Quando apagarem, toque nas mesmas casas, em qualquer ordem. São três rodadas. Acerte 10 das 12 casas para ganhar uma estrela.',
 Solo:'Toque na única forma que aparece uma vez. Cada grade aceita um palpite. Acerte quatro das cinco para ganhar uma estrela.',
 Mosaic:'Arraste uma peça até o tabuleiro ou selecione-a e toque no destino do primeiro bloco, lendo da esquerda para a direita, de cima para baixo. Evite as casas com ×. Use a seta para desfazer. Encaixe tudo em quatro colocações para ganhar uma estrela.',
 Prism:'Toque nos espelhos para inverter a inclinação. O raio precisa passar pela estrela e chegar ao portal verde. Use o menor número possível de giros para ganhar uma estrela.',
 Pulse:'Toque em Iniciar. Quando o marcador branco cruzar a faixa verde, aperte o botão central. As próximas passagens começam automaticamente. Acerte pelo menos sete das dez para ganhar uma estrela.'
};
const names=['Triângulo','Círculo','Quadrado','Estrela','Hexágono','Coração','Losango','Cruz'];
export function scoreText(game,r){
 if(!r.low)return r.score+'/'+r.max+' acertos';
 return r.score+(game==='Prism'?' giros':' colocações');
}
const button=(key,title,content,cls='cream round')=>'<button data-act="'+key+'" aria-label="'+title+'" class="'+cls+'">'+content+'</button>';
const cell=(i,content='',label='Casa '+(i+1))=>'<button class="cell" data-cell="'+i+'" aria-label="'+label+'">'+content+'</button>';
function dots(run,n){
 return '<div class="dots">'+cells(n).map(i=>{
   const past=i<run.round;
   return '<i class="'+(past?(run.hits[i]?'hit':'miss'):i===run.round?'active':'')+'">'+(past?run.hits[i]?icon('check'):'×':'')+'</i>';
 }).join('')+'</div>';
}
function shape(n,i){
 const outlines=[
  'M43 11Q50 -1 57 11L96 82Q103 95 88 95H12Q-3 95 4 82Z',
  'M50 2a48 48 0 1 0 .1 0',
  'M19 3H81Q97 3 97 19V81Q97 97 81 97H19Q3 97 3 81V19Q3 3 19 3',
  'M45 8Q50 -2 55 8L66 29L91 34Q102 36 94 45L76 63L80 87Q82 99 71 93L50 82L29 93Q18 99 20 87L24 63L6 45Q-2 36 9 34L34 29Z',
  'M30 6H70Q76 6 79 12L97 44Q100 50 97 56L79 88Q76 94 70 94H30Q24 94 21 88L3 56Q0 50 3 44L21 12Q24 6 30 6',
  'M50 94C-51 32 31 -20 50 22C69 -20 151 32 50 94',
  'M44 5Q50 -1 56 5L95 44Q101 50 95 56L56 95Q50 101 44 95L5 56Q-1 50 5 44Z',
  'M34 4H66V34H96V66H66V96H34V66H4V34H34Z'
 ];
 const colors=[['#d875ff','#9b19e2','#641493'],['#5dc7ff','#1688f4','#073ab4'],['#ff9bbe','#ff4584','#cb1941'],['#fff487','#ffca05','#ec8000'],['#6dffe5','#0de0bd','#009284'],['#ff917a','#ff4427','#be1518'],['#c7ff50','#84d912','#3b8b08'],['#b2aaff','#7065ef','#4122b8']][n];
 return '<svg class="shape" viewBox="0 0 100 104" aria-hidden="true"><defs><linearGradient id="g'+i+'" x2=".23" y2="1"><stop stop-color="'+colors[0]+'"/><stop offset=".55" stop-color="'+colors[1]+'"/><stop offset="1" stop-color="'+colors[2]+'"/></linearGradient></defs><path d="'+outlines[n]+'" transform="translate(0 5)" fill="'+colors[2]+'"/><path d="'+outlines[n]+'" fill="url(#g'+i+')" stroke="#fff6" stroke-width="1.5" stroke-linejoin="round"/></svg>';
}
function piece(s,id){
 const a=sortedShape(s),cols=1+Math.max(...a.map(p=>p[0])),rows=1+Math.max(...a.map(p=>p[1]));
 return '<button aria-label="Peça '+(id+1)+'" class="piece" data-piece="'+id+'"><span class="blocks color'+id+'" style="--cols:'+cols+';--rows:'+rows+'">'+a.map(([x,y],j)=>'<b style="grid-area:'+(y+1)+'/'+(x+1)+'" data-anchor="'+j+'"></b>').join('')+'</span></button>';
}
export function showShapes(app,run,data,selected){
 const grid=app.querySelector('.mosaic-grid');
 grid.innerHTML=cells(16).map(i=>{
   const fixed=(1<<i)&data.holes;
   const item=run.placed.find(p=>(1<<i)&p.mask);
   const kind=fixed?'fixed':item?'block color'+item.id:'empty';
   return '<button class="'+kind+'" data-cell="'+i+'" aria-label="Casa '+(i+1)+'" '+(fixed||item?'disabled':'')+'>'+(fixed?'×':'')+'</button>';
 }).join('');
 const rack=app.querySelector('.rack');
 rack.innerHTML=data.shapes.map((s,i)=>run.placed.some(p=>p.id===i)?'':piece(s,i)).join('');
 rack.querySelector('[data-piece="'+selected+'"]')?.classList.add('chosen');
 app.querySelector('.instruction').textContent=selected===null?'Encaixe as peças restantes':'Toque no destino do primeiro bloco';
}
function prismBoard(p){
 const [x,y]=p.exit;
 const portal=x===5?'right-edge':y<0?'top-edge':'bottom-edge';
 return '<div class="prism-grid">'+cells(25).map(i=>{
    if(p.mirrors.includes(i))return cell(i,'<i></i>','Espelho '+(p.mirrors.indexOf(i)+1));
    return '<span>'+(i===p.star?icon('star'):'')+'</span>';
 }).join('')+'<div class="source" style="top:'+((p.row+.5)*20)+'%"></div><div class="portal '+portal+'" style="--pos:'+(((x===5?y:x)+.5)*20)+'%"></div><svg class="light" viewBox="0 0 500 500"><polyline fill="none"/></svg></div>';
}
export function updateBeam(app,p,bits){
 const grid=app.querySelector('.prism-grid');
 const {path,star,won}=trace(p,bits);
 p.mirrors.forEach((v,i)=>grid.querySelector('[data-cell="'+v+'"]').classList.toggle('down',!!(bits&(1<<i))));
 grid.querySelector('polyline').setAttribute('points',path.map(([x,y])=>[100*x,100*y].join(',')).join(' '));
 grid.classList.toggle('charged',star);
 return won;
}
export function drawGame(run,data,brand,sound){
 const {game,round}=run;
 let title,instruction,play,tools;
 switch(game){
 case 'Echo':
  title='Rodada '+(round+1)+'/3';instruction='Memorize as casas acesas';
  play='<div class="keys echo-grid">'+cells(16).map(i=>cell(i)).join('')+'</div>';
  tools='<div class="meter"><div><i class="fill"></i></div><span class="seconds">3 s</span></div>';break;
 case 'Solo':
  title='Rodada '+(round+1)+'/5';instruction='Toque na forma sem par';
  play='<div class="keys solo-grid">'+data[round].map((n,i)=>cell(i,shape(n,i),names[n])).join('')+'</div>';tools=dots(run,5);break;
 case 'Mosaic':
  title='';instruction='Encaixe as peças restantes';
  play='<div class="mosaic-grid"></div>';
  tools='<div class="rack"></div>'+button('undo','Desfazer',icon('undo'));break;
 case 'Prism':
  title=run.moves+(run.moves===1?' giro':' giros');instruction='Leve a luz pela estrela até a saída';
  play=prismBoard(data);
  tools=button('help','Ajuda para girar espelhos',icon('undo')+' Gire os espelhos','cream hint');break;
 case 'Pulse':{
  const [,left,w]=data[round];
  title='Tentativa '+(round+1)+'/10';instruction='';
  play='<div class="timing">'+icon('arrow')+'<div class="track"><div class="zone" style="left:'+left+'%;width:'+w+'%"></div><i class="marker"></i></div>'+
       '<div class="dial">'+button('pulse','Toque de precisão','INICIAR','pulse-btn')+'</div></div>';
  tools=dots(run,10);break;
 }
 }
 return '<div class="page play '+game+'"><header class="beach">'+button('home','Início',icon('back'))+brand+button('pause','Pausar',icon('pause'))+
  '<div class="game-name"><h1>'+game+'</h1><div class="sub">'+title+'</div></div></header>'+
  '<h2 class="instruction" aria-live="polite">'+instruction+'</h2><div class="arena"><div class="tray">'+play+'</div></div>'+
  '<div class="tools">'+tools+'</div><footer class="cream">'+button('sound','Som',icon(sound?'sound':'mute'))+
  button('mode','Escolher modo',icon('sun')+(run.practice?'Treino livre':'Desafio do dia'),'mode')+button('help','Como jogar',icon('help'))+'</footer></div>';
}
