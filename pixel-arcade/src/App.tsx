import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, Home, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react'

type Screen = 'home' | 'select' | 'snake' | 'pacman'
type Point = { x: number; y: number }
type Status = 'ready' | 'playing' | 'paused' | 'over' | 'won'
const SIZE = 20

function best(key: string) { return Number(localStorage.getItem(key) || 0) }
function saveBest(key: string, score: number) {
  if (score > best(key)) localStorage.setItem(key, String(score))
}
function randomFood(exclude: Point[]) {
  let p: Point
  do { p = { x: Math.floor(Math.random() * SIZE), y: Math.floor(Math.random() * SIZE) } }
  while (exclude.some(v => v.x === p.x && v.y === p.y))
  return p
}

function SnakeGame({ onBack }: { onBack: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const state = useRef({ snake: [{x: 8,y: 10},{x: 7,y: 10},{x: 6,y: 10}], dir: {x:1,y:0}, next: {x:1,y:0}, food: {x:14,y:10}, score:0, status:'ready' as Status })
  const [status, setStatus] = useState<Status>('ready')
  const [score, setScore] = useState(0)
  const [high, setHigh] = useState(() => best('pixel-snake-best'))
  const syncStatus = (s: Status) => { state.current.status = s; setStatus(s) }

  const reset = useCallback((start = true) => {
    state.current = { snake:[{x:8,y:10},{x:7,y:10},{x:6,y:10}], dir:{x:1,y:0}, next:{x:1,y:0}, food:{x:14,y:10}, score:0, status:start?'playing':'ready' }
    setScore(0); syncStatus(start?'playing':'ready')
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const map: Record<string, Point> = {
        ArrowUp:{x:0,y:-1}, w:{x:0,y:-1}, ArrowDown:{x:0,y:1}, s:{x:0,y:1},
        ArrowLeft:{x:-1,y:0}, a:{x:-1,y:0}, ArrowRight:{x:1,y:0}, d:{x:1,y:0}
      }
      const d = map[e.key]
      if (d) {
        e.preventDefault()
        const cur = state.current.dir
        if (!(d.x === -cur.x && d.y === -cur.y)) state.current.next = d
        if (state.current.status === 'ready') syncStatus('playing')
      }
      if (e.key === ' ' || e.key === 'Escape') { e.preventDefault(); if(state.current.status==='playing') syncStatus('paused'); else if(state.current.status==='paused') syncStatus('playing') }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    const ctx = canvas.current?.getContext('2d')
    if (!ctx) return
    let last = 0, accumulator = 0, raf = 0
    const cell = 20
    const draw = () => {
      ctx.fillStyle = '#030b12'; ctx.fillRect(0,0,400,400)
      ctx.strokeStyle = 'rgba(0,217,255,.10)'; ctx.lineWidth = 1
      for(let i=0;i<=SIZE;i++){ctx.beginPath();ctx.moveTo(i*cell,0);ctx.lineTo(i*cell,400);ctx.stroke();ctx.beginPath();ctx.moveTo(0,i*cell);ctx.lineTo(400,i*cell);ctx.stroke()}
      const g = state.current
      ctx.shadowBlur = 15; ctx.shadowColor = '#39ff14'
      g.snake.forEach((p,i)=>{ctx.fillStyle=i===0?'#d6ff83':'#39ff14';ctx.fillRect(p.x*cell+2,p.y*cell+2,cell-4,cell-4)})
      ctx.shadowColor='#ff3864';ctx.fillStyle='#ff3864';ctx.beginPath();ctx.arc(g.food.x*cell+10,g.food.y*cell+10,7,0,Math.PI*2);ctx.fill()
      ctx.shadowBlur=0
      if(g.status==='ready'||g.status==='paused'||g.status==='over'){
        ctx.fillStyle='rgba(0,0,0,.66)';ctx.fillRect(0,0,400,400)
        ctx.textAlign='center';ctx.fillStyle=g.status==='over'?'#ff4e85':'#00d9ff';ctx.font='18px "Press Start 2P"'
        ctx.fillText(g.status==='ready'?'READY?':g.status==='paused'?'PAUSED':'GAME OVER',200,180)
        ctx.font='10px "Space Mono"';ctx.fillStyle='#fff'
        ctx.fillText(g.status==='ready'?'Press an arrow key or START':g.status==='paused'?'Press RESUME to continue':'Press RESTART to play again',200,215)
      }
    }
    const tick = () => {
      const g = state.current
      if(g.status!=='playing') return
      g.dir = g.next
      const head = {x:g.snake[0].x+g.dir.x,y:g.snake[0].y+g.dir.y}
      const ate = head.x===g.food.x && head.y===g.food.y
      const body = ate ? g.snake : g.snake.slice(0,-1)
      if(head.x<0||head.y<0||head.x>=SIZE||head.y>=SIZE||body.some(p=>p.x===head.x&&p.y===head.y)){syncStatus('over');return}
      g.snake.unshift(head); if(!ate)g.snake.pop()
      else {g.score+=10;setScore(g.score);g.food=randomFood(g.snake);saveBest('pixel-snake-best',g.score);setHigh(best('pixel-snake-best'))}
    }
    const loop = (t:number) => {
      if(t-last>1000)last=t
      const delta=Math.min(t-last,80);last=t;accumulator+=delta
      if(accumulator>125){tick();accumulator=0}
      draw();raf=requestAnimationFrame(loop)
    }
    raf=requestAnimationFrame(loop)
    return ()=>cancelAnimationFrame(raf)
  }, [])

  const toggle = () => syncStatus(status==='playing'?'paused':'playing')
  return <GameShell title="SNAKE" score={score} high={high} status={status} onBack={onBack} onReset={()=>reset(true)} onToggle={toggle}>
    <canvas ref={canvas} width={400} height={400} className="game-canvas" aria-label="Snake game board" />
    <div className="touch-pad">
      <button onClick={()=>{state.current.next={x:0,y:-1};if(status==='ready')syncStatus('playing')}}>▲</button>
      <div><button onClick={()=>{state.current.next={x:-1,y:0};if(status==='ready')syncStatus('playing')}}>◀</button><button onClick={()=>{state.current.next={x:0,y:1};if(status==='ready')syncStatus('playing')}}>▼</button><button onClick={()=>{state.current.next={x:1,y:0};if(status==='ready')syncStatus('playing')}}>▶</button></div>
    </div>
  </GameShell>
}

const MAZE = [
"####################",
"#........##........#",
"#.##.###.##.###.##..#",
"#o##.###.##.###.##o.#",
"#..................#",
"#.##.#.######.#.##..#",
"#....#...##...#.....#",
"####.###.##.###.#####",
"####.#........#.#####",
"####.#.##  ##.#.#####",
"..... ..#  #.. ......",
"####.#.######.#.#####",
"####.#........#.#####",
"####.#.######.#.#####",
"#........##........#",
"#.##.###.##.###.##..#",
"#o.#..............#o#",
"##.#.#.######.#.#.###",
"#....#...##...#.....#",
"####################"
]

function PacmanGame({ onBack }: { onBack: () => void }) {
  const canvas=useRef<HTMLCanvasElement>(null)
  const game=useRef({ player:{x:1,y:1}, dir:{x:0,y:0}, next:{x:0,y:0}, ghosts:[{x:9,y:9,c:'#ff4b6e'},{x:10,y:9,c:'#ff8ce8'},{x:9,y:10,c:'#00e5ff'},{x:10,y:10,c:'#ffae42'}], pellets:new Set<string>(), score:0, lives:3, status:'ready' as Status, power:0 })
  const [status,setStatus]=useState<Status>('ready'),[score,setScore]=useState(0),[lives,setLives]=useState(3),[high,setHigh]=useState(()=>best('pixel-pacman-best'))
  const setGameStatus=(s:Status)=>{game.current.status=s;setStatus(s)}
  const reset=useCallback(()=>{
    const pellets=new Set<string>()
    MAZE.forEach((row,y)=>[...row].forEach((ch,x)=>{if(ch==='.'||ch==='o')pellets.add(`${x},${y}`)}))
    game.current={player:{x:1,y:1},dir:{x:0,y:0},next:{x:0,y:0},ghosts:[{x:9,y:9,c:'#ff4b6e'},{x:10,y:9,c:'#ff8ce8'},{x:9,y:10,c:'#00e5ff'},{x:10,y:10,c:'#ffae42'}],pellets,score:0,lives:3,status:'playing',power:0}
    setScore(0);setLives(3);setGameStatus('playing')
  },[])
  useEffect(()=>{
    const onKey=(e:KeyboardEvent)=>{
      const map:Record<string,Point>={ArrowUp:{x:0,y:-1},w:{x:0,y:-1},ArrowDown:{x:0,y:1},s:{x:0,y:1},ArrowLeft:{x:-1,y:0},a:{x:-1,y:0},ArrowRight:{x:1,y:0},d:{x:1,y:0}}
      if(map[e.key]){e.preventDefault();game.current.next=map[e.key];if(game.current.status==='ready')setGameStatus('playing')}
      if(e.key===' '||e.key==='Escape'){e.preventDefault();setGameStatus(game.current.status==='playing'?'paused':'playing')}
    }
    window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey)
  },[])
  useEffect(()=>{
    if (game.current.pellets.size === 0) {
      MAZE.forEach((row,y)=>[...row].forEach((ch,x)=>{if(ch==='.'||ch==='o')game.current.pellets.add(`${x},${y}`)}))
    }
    const ctx=canvas.current?.getContext('2d');if(!ctx)return
    let raf=0,last=0,acc=0
    const wall=(x:number,y:number)=>MAZE[y]?.[x]==='#'
    const tick=()=>{
      const g=game.current;if(g.status!=='playing')return
      const nx=g.player.x+g.next.x,ny=g.player.y+g.next.y
      if(!wall(nx,ny)){g.dir=g.next}
      const px=g.player.x+g.dir.x,py=g.player.y+g.dir.y
      if(!wall(px,py)){g.player={x:px,y:py}}
      const k=`${g.player.x},${g.player.y}`
      if(g.pellets.has(k)){g.pellets.delete(k);g.score+=10;setScore(g.score);if(MAZE[g.player.y][g.player.x]==='o')g.power=80;saveBest('pixel-pacman-best',g.score);setHigh(best('pixel-pacman-best'))}
      if(g.pellets.size===0){setGameStatus('won');return}
      g.ghosts.forEach(ghost=>{
        if(Math.random()<.42){const dirs=[{x:1,y:0},{x:-1,y:0},{x:0,y:1},{x:0,y:-1}].sort(()=>Math.random()-.5);for(const d of dirs){if(!wall(ghost.x+d.x,ghost.y+d.y)){ghost.x+=d.x;ghost.y+=d.y;break}}}
        if(ghost.x===g.player.x&&ghost.y===g.player.y){
          if(g.power>0){ghost.x=9;ghost.y=9;g.score+=50;setScore(g.score)}
          else {g.lives--;setLives(g.lives);if(g.lives<=0)setGameStatus('over');else {g.player={x:1,y:1};g.dir={x:0,y:0};g.next={x:0,y:0}}}
        }
      })
      if(g.power>0)g.power--
    }
    const draw=()=>{
      ctx.fillStyle='#02091a';ctx.fillRect(0,0,400,400)
      const cw=20,ch=20
      MAZE.forEach((row,y)=>[...row].forEach((v,x)=>{
        if(v==='#'){ctx.fillStyle='#102dff';ctx.shadowColor='#007bff';ctx.shadowBlur=7;ctx.fillRect(x*cw+1,y*ch+1,18,18);ctx.shadowBlur=0}
      }))
      const g=game.current
      g.pellets.forEach(k=>{const [x,y]=k.split(',').map(Number);const power=MAZE[y][x]==='o';ctx.fillStyle=power?'#fff29a':'#ffe8a3';ctx.beginPath();ctx.arc(x*cw+10,y*ch+10,power?4:2.3,0,Math.PI*2);ctx.fill()})
      ctx.fillStyle='#ffe600';ctx.shadowColor='#ffe600';ctx.shadowBlur=13;ctx.beginPath();ctx.arc(g.player.x*cw+10,g.player.y*ch+10,8,0.25,Math.PI*1.75);ctx.lineTo(g.player.x*cw+10,g.player.y*ch+10);ctx.fill();ctx.shadowBlur=0
      g.ghosts.forEach(gh=>{ctx.fillStyle=g.power>0?'#7c8cff':gh.c;ctx.beginPath();ctx.arc(gh.x*cw+10,gh.y*ch+10,8,Math.PI,0);ctx.lineTo(gh.x*cw+18,gh.y*ch+18);ctx.lineTo(gh.x*cw+14,gh.y*ch+14);ctx.lineTo(gh.x*cw+10,gh.y*ch+18);ctx.lineTo(gh.x*cw+6,gh.y*ch+14);ctx.lineTo(gh.x*cw+2,gh.y*ch+18);ctx.fill();ctx.fillStyle='#fff';ctx.fillRect(gh.x*cw+6,gh.y*ch+7,3,4);ctx.fillRect(gh.x*cw+12,gh.y*ch+7,3,4)})
      if(g.status!=='playing'){
        ctx.fillStyle='rgba(0,0,0,.72)';ctx.fillRect(0,0,400,400);ctx.textAlign='center';ctx.fillStyle=g.status==='won'?'#39ff14':'#00d9ff';ctx.font='16px "Press Start 2P"';ctx.fillText(g.status==='ready'?'READY?':g.status==='paused'?'PAUSED':g.status==='won'?'YOU WIN!':'GAME OVER',200,185);ctx.font='10px "Space Mono"';ctx.fillStyle='#fff';ctx.fillText(g.status==='ready'?'Press an arrow key or START':g.status==='paused'?'Press RESUME to continue':'Press RESTART to play again',200,218)
      }
    }
    const loop=(t:number)=>{acc+=Math.min(t-last,80);last=t;if(acc>165){tick();acc=0}draw();raf=requestAnimationFrame(loop)}
    raf=requestAnimationFrame(loop);return()=>cancelAnimationFrame(raf)
  },[])
  const toggle=()=>setGameStatus(status==='playing'?'paused':'playing')
  return <GameShell title="PAC-MAN" score={score} high={high} status={status} lives={lives} onBack={onBack} onReset={reset} onToggle={toggle}>
    <canvas ref={canvas} width={400} height={400} className="game-canvas" aria-label="Pac-Man game board"/>
    <div className="touch-pad">
      <button onClick={()=>{game.current.next={x:0,y:-1};if(status==='ready')setGameStatus('playing')}}>▲</button>
      <div><button onClick={()=>{game.current.next={x:-1,y:0};if(status==='ready')setGameStatus('playing')}}>◀</button><button onClick={()=>{game.current.next={x:0,y:1};if(status==='ready')setGameStatus('playing')}}>▼</button><button onClick={()=>{game.current.next={x:1,y:0};if(status==='ready')setGameStatus('playing')}}>▶</button></div>
    </div>
  </GameShell>
}

function GameShell({children,title,score,high,status,lives,onBack,onReset,onToggle}:{children:React.ReactNode,title:string,score:number,high:number,status:Status,lives?:number,onBack:()=>void,onReset:()=>void,onToggle:()=>void}){
  return <div className="game-view">
    <div className="game-top"><span className="game-name">{title}</span><span>SCORE <b>{String(score).padStart(4,'0')}</b></span><span>BEST <b>{String(high).padStart(4,'0')}</b></span>{lives!==undefined&&<span>LIVES <b>{lives}</b></span>}</div>
    {children}
    <div className="game-actions">
      <button onClick={onToggle} className="control-btn">{status==='playing'?<Pause size={14}/>:<Play size={14}/>} {status==='playing'?'PAUSE':status==='paused'?'RESUME':'START'}</button>
      <button onClick={onReset} className="control-btn"><RotateCcw size={14}/> RESTART</button>
      <button onClick={onBack} className="control-btn"><ArrowLeft size={14}/> GAMES</button>
    </div>
    <p className="hint">ARROW KEYS / WASD TO MOVE · SPACE TO PAUSE</p>
  </div>
}

export default function App(){
  const [screen,setScreen]=useState<Screen>('home')
  const [sound,setSound]=useState(false)
  const enter=()=>setScreen('select')
  return <main className="arcade-scene">
    <div className="ambient ambient-one"/><div className="ambient ambient-two"/>
    <div className="topbar"><div className="brand">✦ PIXEL ARCADE</div><div className="top-right"><span className="live-dot"/> ARCADE ONLINE <button className="sound" onClick={()=>setSound(!sound)} aria-label="Toggle sound">{sound?<Volume2/>:<VolumeX/>}</button></div></div>
    <section className="cabinet-wrap">
      <div className={`screen-overlay ${screen === 'snake' || screen === 'pacman' ? 'game-active' : ''}`}>
        {screen==='home'&&<div className="home-panel">
          <div className="eyebrow">✦ WELCOME PLAYER ONE ✦</div>
          <h1>INSERT COIN.<br/><span>ENTER THE GAME.</span></h1>
          <p>Step into the golden age of gaming.<br/>Pick your game and prove your skills.</p>
          <button className="play-button" onClick={enter}><span>▶</span> PLAY NOW</button>
          <div className="home-foot"><span>2 CLASSIC GAMES AVAILABLE</span><b>CREDITS: 02</b></div>
        </div>}
        {screen==='select'&&<div className="select-panel">
          <div className="screen-heading"><span>SELECT YOUR GAME</span><button onClick={()=>setScreen('home')}><Home size={15}/> HOME</button></div>
          <div className="game-options">
            <button className="game-option snake-option" onClick={()=>setScreen('snake')}>
              <div className="option-art snake-art"><span className="snake-pixel">■ ■ ■ ■<br/>　　■<br/>■ ■ ■</span><i>●</i></div>
              <strong>01 / SNAKE</strong><small>EAT · GROW · SURVIVE</small><em>PRESS TO PLAY ↗</em>
            </button>
            <button className="game-option pac-option" onClick={()=>setScreen('pacman')}>
              <div className="option-art pac-art"><span className="pac-face">◕</span><span className="ghosts">● ● ● ●</span><span className="pellets">· · · · · ·</span></div>
              <strong>02 / PAC-MAN</strong><small>CHASE · EAT · WIN</small><em>PRESS TO PLAY ↗</em>
            </button>
          </div>
          <div className="select-footer"><span>↑ ↓ SELECT&nbsp;&nbsp; ENTER TO START</span><span>INSERT COIN • HAVE FUN</span></div>
        </div>}
        {screen==='snake'&&<SnakeGame onBack={()=>setScreen('select')}/>}
        {screen==='pacman'&&<PacmanGame onBack={()=>setScreen('select')}/>}
      </div>
    </section>
    <div className="bottom-note"><span>★ EST. 198X</span><span>NO SAVE POINTS. JUST SKILL.</span><span>PLAYER 01 <b>●</b></span></div>
    <div className="mobile-launch">{screen==='home'&&<button className="play-button" onClick={enter}>▶ PLAY NOW</button>}</div>
  </main>
}
