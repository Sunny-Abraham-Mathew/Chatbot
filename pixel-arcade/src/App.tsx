import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowLeft, Eye, EyeOff, FileText, Gamepad2, Home, Menu, Pause, Play, RotateCcw, Trophy, Volume2, VolumeX, X, Zap } from 'lucide-react'
import { isArcadeSoundEnabled, playArcadeEffect, setArcadeSoundEnabled, unlockArcadeAudio } from './arcadeAudio'
import AdvertisementCarousel from './components/AdvertisementCarousel'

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
    if (start) playArcadeEffect('start')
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
        if (state.current.status === 'ready') { syncStatus('playing'); playArcadeEffect('start') }
      }
      if (e.key === ' ' || e.key === 'Escape') {
        e.preventDefault()
        if(state.current.status==='playing') { syncStatus('paused'); playArcadeEffect('pause') }
        else if(state.current.status==='paused') { syncStatus('playing'); playArcadeEffect('resume') }
      }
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
      if(head.x<0||head.y<0||head.x>=SIZE||head.y>=SIZE||body.some(p=>p.x===head.x&&p.y===head.y)){syncStatus('over');playArcadeEffect('gameOver');return}
      g.snake.unshift(head); if(!ate)g.snake.pop()
      else {g.score+=10;setScore(g.score);g.food=randomFood(g.snake);saveBest('pixel-snake-best',g.score);setHigh(best('pixel-snake-best'));playArcadeEffect('pickup')}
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

  const toggle = () => {
    if (status==='playing') { syncStatus('paused'); playArcadeEffect('pause') }
    else { syncStatus('playing'); playArcadeEffect(status==='paused'?'resume':'start') }
  }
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
  type GhostKind = 'red'|'pink'|'blue'|'orange'
  type GhostState = { x:number;y:number;dir:Point;c:string;kind:GhostKind;start:Point }
  const canvas=useRef<HTMLCanvasElement>(null)
  const game=useRef({
    player:{x:1,y:1}, dir:{x:0,y:0}, next:{x:0,y:0},
    ghosts:[
      {x:9,y:9,dir:{x:-1,y:0},c:'#ff4b6e',kind:'red',start:{x:9,y:9}} as GhostState,
      {x:10,y:9,dir:{x:1,y:0},c:'#ff8ce8',kind:'pink',start:{x:10,y:9}} as GhostState,
      {x:9,y:10,dir:{x:0,y:-1},c:'#00e5ff',kind:'blue',start:{x:9,y:10}} as GhostState,
      {x:10,y:10,dir:{x:0,y:1},c:'#ffae42',kind:'orange',start:{x:10,y:10}} as GhostState,
    ],
    pellets:new Set<string>(),score:0,lives:3,status:'ready' as Status,power:0,collisionCooldown:0
  })
  const [status,setStatus]=useState<Status>('ready'),[score,setScore]=useState(0),[lives,setLives]=useState(3),[high,setHigh]=useState(()=>best('pixel-pacman-best'))
  const setGameStatus=(s:Status)=>{game.current.status=s;setStatus(s)}
  const pelletsFromMaze=()=>{
    const pellets=new Set<string>()
    MAZE.forEach((row,y)=>[...row].forEach((ch,x)=>{if(ch==='.'||ch==='o')pellets.add(`${x},${y}`)}))
    return pellets
  }
  const reset=useCallback(()=>{
    game.current={
      player:{x:1,y:1},dir:{x:0,y:0},next:{x:0,y:0},
      ghosts:[
        {x:9,y:9,dir:{x:-1,y:0},c:'#ff4b6e',kind:'red',start:{x:9,y:9}},
        {x:10,y:9,dir:{x:1,y:0},c:'#ff8ce8',kind:'pink',start:{x:10,y:9}},
        {x:9,y:10,dir:{x:0,y:-1},c:'#00e5ff',kind:'blue',start:{x:9,y:10}},
        {x:10,y:10,dir:{x:0,y:1},c:'#ffae42',kind:'orange',start:{x:10,y:10}},
      ],
      pellets:pelletsFromMaze(),score:0,lives:3,status:'playing',power:0,collisionCooldown:0
    }
    setScore(0);setLives(3);setGameStatus('playing');playArcadeEffect('start')
  },[])
  useEffect(()=>{
    game.current.pellets=pelletsFromMaze()
    const onKey=(e:KeyboardEvent)=>{
      const map:Record<string,Point>={ArrowUp:{x:0,y:-1},w:{x:0,y:-1},ArrowDown:{x:0,y:1},s:{x:0,y:1},ArrowLeft:{x:-1,y:0},a:{x:-1,y:0},ArrowRight:{x:1,y:0},d:{x:1,y:0}}
      if(map[e.key]){e.preventDefault();game.current.next=map[e.key];if(game.current.status==='ready'){setGameStatus('playing');playArcadeEffect('start')}}
      if(e.key===' '||e.key==='Escape'){
        e.preventDefault()
        if(game.current.status==='playing'){setGameStatus('paused');playArcadeEffect('pause')}
        else if(game.current.status==='paused'){setGameStatus('playing');playArcadeEffect('resume')}
      }
    }
    window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey)
  },[])
  useEffect(()=>{
    const ctx=canvas.current?.getContext('2d');if(!ctx)return
    let raf=0,last=0,acc=0
    const wall=(x:number,y:number)=>MAZE[y]?.[x]==='#'||MAZE[y]?.[x]==undefined
    const available=(x:number,y:number,dir:Point)=>{
      const directions=[{x:0,y:-1},{x:-1,y:0},{x:0,y:1},{x:1,y:0}]
      return directions.filter(d=>!(d.x===-dir.x&&d.y===-dir.y)&&!wall(x+d.x,y+d.y))
    }
    const targetFor=(ghost:GhostState)=>{
      const g=game.current
      if(ghost.kind==='red')return g.player
      if(ghost.kind==='pink')return {x:g.player.x+g.dir.x*4,y:g.player.y+g.dir.y*4}
      if(ghost.kind==='blue')return {x:g.player.x+(g.player.x>10?-6:6),y:g.player.y+(g.player.y>10?-4:4)}
      const distance=Math.abs(ghost.x-g.player.x)+Math.abs(ghost.y-g.player.y)
      return distance<6?{x:18,y:18}:g.player
    }
    const chooseGhostDirection=(ghost:GhostState)=>{
      const g=game.current
      let choices=available(ghost.x,ghost.y,ghost.dir)
      if(choices.length===0)choices=[{x:-ghost.dir.x,y:-ghost.dir.y}].filter(d=>!wall(ghost.x+d.x,ghost.y+d.y))
      if(choices.length===0)return ghost.dir
      if(g.power>0){
        const target=g.player
        return choices.sort((a,b)=>{
          const da=Math.abs(ghost.x+a.x-target.x)+Math.abs(ghost.y+a.y-target.y)
          const db=Math.abs(ghost.x+b.x-target.x)+Math.abs(ghost.y+b.y-target.y)
          return db-da
        })[0]
      }
      const target=targetFor(ghost)
      return choices.sort((a,b)=>{
        const da=Math.abs(ghost.x+a.x-target.x)+Math.abs(ghost.y+a.y-target.y)
        const db=Math.abs(ghost.x+b.x-target.x)+Math.abs(ghost.y+b.y-target.y)
        if(da===db&&ghost.kind==='blue')return Math.random()-.5
        return da-db
      })[0]
    }
    const tick=()=>{
      const g=game.current;if(g.status!=='playing')return
      if(g.collisionCooldown>0)g.collisionCooldown--
      if(g.power>0)g.power--
      const nx=g.player.x+g.next.x,ny=g.player.y+g.next.y
      if(!wall(nx,ny))g.dir=g.next
      const px=g.player.x+g.dir.x,py=g.player.y+g.dir.y
      if(!wall(px,py))g.player={x:px,y:py}
      const key=`${g.player.x},${g.player.y}`
      if(g.pellets.has(key)){
        g.pellets.delete(key)
        const powerPellet=MAZE[g.player.y]?.[g.player.x]==='o'
        g.score+=powerPellet?50:10
        setScore(g.score)
        if(powerPellet){g.power=72;playArcadeEffect('power')}
        else playArcadeEffect('pellet')
        saveBest('pixel-pacman-best',g.score);setHigh(best('pixel-pacman-best'))
      }
      if(g.pellets.size===0){setGameStatus('won');playArcadeEffect('win');return}
      g.ghosts.forEach(ghost=>{
        const next=chooseGhostDirection(ghost)
        const movedX=ghost.x+next.x,movedY=ghost.y+next.y
        if(!wall(movedX,movedY)){ghost.dir=next;ghost.x=movedX;ghost.y=movedY}
        if(ghost.x===g.player.x&&ghost.y===g.player.y){
          if(g.power>0){
            g.score+=200;setScore(g.score);saveBest('pixel-pacman-best',g.score);setHigh(best('pixel-pacman-best'))
            ghost.x=ghost.start.x;ghost.y=ghost.start.y;ghost.dir={x:-ghost.dir.x,y:-ghost.dir.y}
            playArcadeEffect('ghost')
          }else if(g.collisionCooldown===0){
            g.lives--;setLives(g.lives);g.collisionCooldown=6
            playArcadeEffect('gameOver')
            if(g.lives<=0)setGameStatus('over')
            else {g.player={x:1,y:1};g.dir={x:0,y:0};g.next={x:0,y:0}}
          }
        }
      })
    }
    const draw=()=>{
      ctx.fillStyle='#02091a';ctx.fillRect(0,0,400,400)
      const cw=20,ch=20
      MAZE.forEach((row,y)=>[...row].forEach((v,x)=>{if(v==='#'){ctx.fillStyle='#102dff';ctx.shadowColor='#007bff';ctx.shadowBlur=7;ctx.fillRect(x*cw+1,y*ch+1,18,18);ctx.shadowBlur=0}}))
      const g=game.current
      g.pellets.forEach(k=>{const [x,y]=k.split(',').map(Number);const power=MAZE[y]?.[x]==='o';ctx.fillStyle=power?'#fff29a':'#ffe8a3';ctx.beginPath();ctx.arc(x*cw+10,y*ch+10,power?4:2.3,0,Math.PI*2);ctx.fill()})
      ctx.fillStyle='#ffe600';ctx.shadowColor='#ffe600';ctx.shadowBlur=13
      ctx.beginPath();ctx.arc(g.player.x*cw+10,g.player.y*ch+10,8,.25,Math.PI*1.75);ctx.lineTo(g.player.x*cw+10,g.player.y*ch+10);ctx.fill();ctx.shadowBlur=0
      g.ghosts.forEach(gh=>{
        ctx.fillStyle=g.power>0?'#7c8cff':gh.c
        ctx.beginPath();ctx.arc(gh.x*cw+10,gh.y*ch+10,8,Math.PI,0);ctx.lineTo(gh.x*cw+18,gh.y*ch+18);ctx.lineTo(gh.x*cw+14,gh.y*ch+14);ctx.lineTo(gh.x*cw+10,gh.y*ch+18);ctx.lineTo(gh.x*cw+6,gh.y*ch+14);ctx.lineTo(gh.x*cw+2,gh.y*ch+18);ctx.fill()
        ctx.fillStyle='#fff';ctx.fillRect(gh.x*cw+6,gh.y*ch+7,3,4);ctx.fillRect(gh.x*cw+12,gh.y*ch+7,3,4)
        if(g.power>0){ctx.fillStyle='#fff';ctx.fillRect(gh.x*cw+7,gh.y*ch+13,6,2)}
      })
      if(g.status!=='playing'){
        ctx.fillStyle='rgba(0,0,0,.72)';ctx.fillRect(0,0,400,400);ctx.textAlign='center';ctx.fillStyle=g.status==='won'?'#39ff14':'#00d9ff';ctx.font='16px "Press Start 2P"';ctx.fillText(g.status==='ready'?'READY?':g.status==='paused'?'PAUSED':g.status==='won'?'YOU WIN!':'GAME OVER',200,185);ctx.font='10px "Space Mono"';ctx.fillStyle='#fff';ctx.fillText(g.status==='ready'?'Press an arrow key or START':g.status==='paused'?'Press RESUME to continue':'Press RESTART to play again',200,218)
      }
    }
    const loop=(t:number)=>{const delta=Math.min(t-last,80);last=t;if(delta>0)acc+=delta;if(acc>165){tick();acc=0}draw();raf=requestAnimationFrame(loop)}
    raf=requestAnimationFrame(loop);return()=>cancelAnimationFrame(raf)
  },[])
  const toggle=()=>{if(status==='playing'){setGameStatus('paused');playArcadeEffect('pause')}else{setGameStatus('playing');playArcadeEffect(status==='paused'?'resume':'start')}}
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

function ArcadeMascots(){
  return <>
    <div className="arcade-mascot snake-mascot" aria-hidden="true"><div className="snake-mascot-body"><i/><i/><i/><i/></div><span>HI!</span></div>
    <div className="arcade-mascot pac-mascot" aria-hidden="true"><div className="pac-mascot-body"><b/><i/></div><span>PLAY!</span></div>
  </>
}

function ArcadeStatus(){
  return <div className="arcade-status-strip" aria-label="Arcade status">
    <div><i/> ARCADE STATUS: <b>OPEN</b></div>
    <div>GAMES AVAILABLE: <b>02</b></div>
    <div>PLAYER MODE: <b>SINGLE PLAYER</b></div>
    <div>SYSTEM: <b>ONLINE</b></div>
    <span className="ticker" aria-hidden="true">★ INSERT COIN ★ NO PAYWALLS ★ JUST PURE ARCADE FUN ★ </span>
  </div>
}

function ArcadeExtras({launch}:{launch:(game:'snake'|'pacman')=>void}){
  const [credits,setCredits]=useState(0)
  const [coinMessage,setCoinMessage]=useState(false)
  const [coinActive,setCoinActive]=useState(false)
  const snakeBest=best('pixel-snake-best')
  const pacmanBest=best('pixel-pacman-best')
  const records=[
    {rank:'01',player:'NOVA',score:Math.max(9850,pacmanBest)},
    {rank:'02',player:'CYAN',score:Math.max(7420,snakeBest)},
    {rank:'03',player:'PIXEL-8',score:6200},
    {rank:'04',player:'GHOST',score:4850},
    {rank:'05',player:'PLAYER 1',score:3500},
  ]
  const insertCoin=()=>{
    setCredits(value=>value+1)
    setCoinActive(true)
    setCoinMessage(true)
    window.setTimeout(()=>setCoinActive(false),700)
    window.setTimeout(()=>setCoinMessage(false),2200)
  }
  return <section className="arcade-extras" aria-label="Arcade attractions">
    <ArcadeMascots/>
    <div className="attractions-grid">
      <div className="leaderboard">
        <div className="leaderboard-head"><span>DEMO RECORDS</span><b>LEGENDS NEVER DIE</b></div>
        <div className="leaderboard-table"><div className="leaderboard-row leaderboard-label"><span>RANK</span><span>PLAYER</span><span>SCORE</span></div>
          {records.map((record,index)=><div className={`leaderboard-row ${index===0?'top-record':''}`} key={record.rank}><span>{record.rank}</span><span>{record.player}</span><span>{String(record.score).padStart(6,'0')}<i>{index===0?'_':''}</i></span></div>)}
        </div>
      </div>
      <div className={`coin-machine ${coinActive?'coin-active':''}`}>
        <span className="coin-heading">INSERT COIN</span>
        <div className="coin-slot"><i/></div>
        <div className="coin-credits">CREDIT <b>{String(credits).padStart(2,'0')}</b></div>
        {coinMessage&&<div className="credit-added">CREDIT ADDED!</div>}
        <button onClick={insertCoin}><span className="mini-coin"/> INSERT COIN</button>
      </div>
    </div>
    <div className="poster-heading"><span>WALL OF CHALLENGES</span><b>ARCADE POSTERS</b></div>
    <div className="poster-grid">
      <button className="arcade-poster snake-poster" onClick={()=>launch('snake')}><span>THE SNAKE CHALLENGE</span><div className="poster-snake">■ ■ ■<br/>　　■<br/>■ ■ ■</div><small>GROW · SURVIVE · WIN</small></button>
      <button className="arcade-poster pac-poster" onClick={()=>launch('pacman')}><span>PAC-MAN MAZE RUN</span><div className="poster-pac">●<i>· · · ·</i></div><small>CHASE THE HIGH SCORE</small></button>
      <button className="arcade-poster score-poster" onClick={()=>document.getElementById('games')?.scrollIntoView({behavior:'smooth'})}><span>BEAT THE<br/>HIGH SCORE</span><div className="poster-trophy">★</div><small>YOUR RECORD AWAITS</small></button>
    </div>
  </section>
}

type VaultResponse = {
  lines: {text:string;highlighted?:string|null}[]
}

function VaultAccess({onClose}:{onClose:()=>void}){
  const [username,setUsername]=useState('')
  const [password,setPassword]=useState('')
  const [showPassword,setShowPassword]=useState(false)
  const [loading,setLoading]=useState(false)
  const [message,setMessage]=useState('')
  const [vault,setVault]=useState<VaultResponse|null>(null)

  const submit=async(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault()
    setLoading(true)
    setMessage('')

    try{
      const response=await fetch('/vault/login',{
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({username,password})
      })
      const loginResult=await response.json().catch(()=>null) as {token?:string;detail?:string}|null
      if(!response.ok||!loginResult?.token){
        setMessage(loginResult?.detail??'ACCESS DENIED. Vault connection refused.')
        return
      }

      const vaultResponse=await fetch('/vault',{
        headers:{Authorization:`Bearer ${loginResult.token}`}
      })
      const vaultResult=await vaultResponse.json().catch(()=>null) as VaultResponse & {detail?:string}|null
      if(!vaultResponse.ok||!Array.isArray(vaultResult?.lines)){
        setMessage(vaultResult?.detail??'VAULT ERROR. Access could not be verified.')
        return
      }

      setVault(vaultResult)
    }catch{
      setMessage('CONNECTION ERROR. Check that the Pixel Arcade API is running.')
    }finally{
      setLoading(false)
    }
  }

  return <div className="vault-page">
    <section className="vault-terminal" role="dialog" aria-modal="true" aria-labelledby="vault-heading">
      <button className="vault-back" type="button" onClick={onClose}><ArrowLeft size={15}/> RETURN TO ARCADE</button>
      <div className="vault-mark" aria-hidden="true"><FileText size={25}/></div>
      <p className="vault-eyebrow">PIXEL ARCADE - PRIVATE NOTE</p>
      {vault ? <>
        <h1 id="vault-heading" className="vault-title">NOTE <span>FOUND</span></h1>
        <p className="vault-intro">A note left for you among the pixels.</p>
        <div className="personal-note" aria-label="Personal notes">
          {vault.lines.map((line,index)=><p className={line.highlighted?'personal-note-highlight':undefined} key={index}>
            {line.text}{line.highlighted&&<mark>{line.highlighted}</mark>}
          </p>)}
        </div>
        <button className="vault-submit" type="button" onClick={onClose}>CLOSE NOTE</button>
      </> : <>
        <h1 id="vault-heading" className="vault-title">PIXEL <span>VAULT</span></h1>
        <p className="vault-intro">Authenticate to access the challenge vault.</p>
        <form className="vault-form" onSubmit={submit}>
          <label htmlFor="vault-username">USERNAME</label>
          <input
            id="vault-username"
            type="text"
            autoComplete="username"
            maxLength={128}
            value={username}
            onChange={event=>setUsername(event.target.value)}
            required
          />
          <label htmlFor="vault-password">PASSWORD</label>
          <div className="vault-password-field">
            <input
              id="vault-password"
              type={showPassword?'text':'password'}
              autoComplete="current-password"
              maxLength={128}
              value={password}
              onChange={event=>setPassword(event.target.value)}
              required
            />
            <button
              type="button"
              className="vault-password-toggle"
              onClick={()=>setShowPassword(!showPassword)}
              aria-label={showPassword?'Hide password':'Show password'}
            >{showPassword?<EyeOff size={18}/>:<Eye size={18}/>}</button>
          </div>
          <button className="vault-submit" type="submit" disabled={loading}>
            {loading?'AUTHENTICATING...':'ACCESS VAULT'}
          </button>
        </form>
        <p className={`vault-message ${message?'visible':''}`} role="status" aria-live="polite">{message}</p>
      </>}
    </section>
  </div>
}

export default function App(){
  const [screen,setScreen]=useState<Screen>('home')
  const [sound,setSound]=useState(()=>isArcadeSoundEnabled())
  const [menuOpen,setMenuOpen]=useState(false)
  const [active,setActive]=useState('home')
  const [vaultOpen,setVaultOpen]=useState(false)
  const enter=()=>setScreen('select')
  const launch=(game:'snake'|'pacman')=>{setScreen(game);document.getElementById('home')?.scrollIntoView({behavior:'smooth'})}
  const go=(id:string)=>{setMenuOpen(false);setActive(id);document.getElementById(id)?.scrollIntoView({behavior:'smooth'})}
  const toggleSound=()=>{
    const next=!sound
    setSound(next)
    setArcadeSoundEnabled(next)
    if(next) unlockArcadeAudio()
  }

  useEffect(()=>{
    const sections=['home','about','games','contact'].map(id=>document.getElementById(id)).filter(Boolean) as HTMLElement[]
    const observer=new IntersectionObserver(entries=>{
      const visible=entries.filter(entry=>entry.isIntersecting).sort((a,b)=>b.intersectionRatio-a.intersectionRatio)[0]
      if(visible) setActive(visible.target.id)
    },{rootMargin:'-20% 0px -55% 0px',threshold:[.15,.35,.6]})
    sections.forEach(section=>observer.observe(section))
    return()=>observer.disconnect()
  },[])

  return <>
    <div aria-hidden={vaultOpen}>
    <nav className="navbar" aria-label="Primary navigation">
      <button className="nav-brand" onClick={()=>go('home')} aria-label="Pixel Arcade home">
        <span className="brand-mark">P</span><span>PIXEL <b>ARCADE</b></span>
      </button>
      <div className={`nav-links ${menuOpen?'open':''}`}>
        {['home','about','games','contact'].map(item=><button key={item} className={active===item?'active':''} onClick={()=>go(item)}>{item}</button>)}
        <button onClick={()=>{setMenuOpen(false);setVaultOpen(true)}}>VAULT</button>
      </div>
      <div className="nav-actions">
        <span className="online"><i/> ONLINE</span>
        <button className="nav-play" onClick={()=>launch('snake')}><Play size={12} fill="currentColor"/> PLAY NOW</button>
        <button className="sound" onClick={toggleSound} aria-label={sound?'Turn sound off':'Turn sound on'}>{sound?<Volume2/>:<VolumeX/>}</button>
        <button className="menu-toggle" onClick={()=>setMenuOpen(!menuOpen)} aria-label="Toggle navigation">{menuOpen?<X/>:<Menu/>}</button>
      </div>
    </nav>

    <main>
      <section id="home" className="hero arcade-scene">
        <div className="hero-grid"/>
        <div className="hero-copy">
          <div className="eyebrow">✦ WELCOME PLAYER ONE ✦</div>
          <h1>INSERT COIN.<br/><span>ENTER THE GAME.</span></h1>
          <p>Step into the golden age of gaming. Experience timeless classics, challenge your reflexes and become the ultimate arcade champion.</p>
          <div className="hero-buttons">
            <button className="primary-cta" onClick={enter}><Play size={16} fill="currentColor"/> PLAY NOW</button>
            <button className="secondary-cta" onClick={()=>go('games')}>EXPLORE GAMES <span>→</span></button>
          </div>
          <div className="hero-stats"><span><b>2</b> CLASSIC GAMES</span><span>CREDITS <b>02</b></span></div>
        </div>

        <div className="cabinet-wrap" aria-label="Arcade cabinet">
          <div className={`screen-overlay ${screen === 'snake' || screen === 'pacman' ? 'game-active' : ''}`}>
            {screen==='home'&&<div className="home-panel">
              <div className="cabinet-eyebrow">✦ PLAYER ONE READY ✦</div>
              <h2>INSERT COIN</h2>
              <p>SELECT A CLASSIC</p>
              <button className="play-button" onClick={enter}><span>▶</span> START</button>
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
        </div>
      </section>

      <ArcadeStatus/>

      <section id="games" className="featured section-shell">
        <div className="section-heading"><div><span className="kicker">01 / THE COLLECTION</span><h2>CHOOSE YOUR <em>CHALLENGE</em></h2></div><span className="status-pill">2 GAMES AVAILABLE</span></div>
        <div className="featured-grid">
          <article className="game-card snake-card">
            <div className="game-card-art"><span className="card-no">GAME 01</span><span className="game-mascot mini-snake" aria-hidden="true"><i/><i/><i/><b/></span><div className="pixel-snake"><i/><i/><i/><i/><i/><i/><b/></div></div>
            <div className="game-card-info"><div><span>SNAKE</span><small>DIFFICULTY: EASY TO LEARN · BEST: {String(best('pixel-snake-best')).padStart(4,'0')}</small></div><p>Eat, grow and survive. How long can you last?</p><button onClick={()=>launch('snake')}>PLAY SNAKE <Play size={13} fill="currentColor"/></button></div>
          </article>
          <article className="game-card pac-card">
            <div className="game-card-art"><span className="card-no">GAME 02</span><span className="game-mascot mini-pac" aria-hidden="true"><i/><b/></span><div className="pixel-pac"><b/><i/><i/><i/><i/><i/></div></div>
            <div className="game-card-info"><div><span>PAC-MAN</span><small>DIFFICULTY: MEDIUM · BEST: {String(best('pixel-pacman-best')).padStart(4,'0')}</small></div><p>Navigate the maze, collect pellets and escape the ghosts.</p><button onClick={()=>launch('pacman')}>PLAY PAC-MAN <Play size={13} fill="currentColor"/></button></div>
          </article>
        </div>
      </section>

      <ArcadeExtras launch={launch}/>

      <section id="about" className="about section-shell">
        <div className="ornament">EST. 198X</div>
        <div className="about-layout">
          <div className="about-copy"><span className="kicker">02 / ABOUT THE ARCADE</span><h2>MORE THAN JUST<br/><em>A GAME.</em></h2><h3>Welcome to PIXEL ARCADE – where nostalgia meets endless fun.</h3><p>PIXEL ARCADE is a retro-inspired digital gaming centre built to celebrate the golden age of arcade gaming.</p><p>Inspired by the classic arcade halls of the 1980s and 1990s, we bring timeless gaming experiences into a modern interactive environment.</p><p>From the simplicity of Snake to the exciting maze adventures of Pac-Man, our goal is to recreate the excitement, challenge and nostalgia of classic arcade gaming.</p><p>Whether you're a casual player or a competitive high-score hunter, there's always another challenge waiting for you.</p></div>
          <aside className="mission"><span>OUR MISSION</span><Trophy size={32}/><p>“Bringing back the magic of classic arcade gaming through accessible, interactive and nostalgic experiences.”</p></aside>
        </div>
        <div className="features">
          <article><span>01</span><Gamepad2/><h3>CLASSIC EXPERIENCE</h3><p>Relive the golden era of arcade gaming.</p></article>
          <article><span>02</span><Zap/><h3>INSTANT PLAY</h3><p>No downloads, installations or complicated setup.</p></article>
          <article><span>03</span><Trophy/><h3>CHASE HIGH SCORES</h3><p>Challenge yourself and beat your personal records.</p></article>
          <article><span>04</span><Home/><h3>BUILT FOR EVERYONE</h3><p>Enjoy arcade classics on desktop and mobile.</p></article>
        </div>
        <div className="philosophy"><span>ARCADE PHILOSOPHY</span><strong>NO PAYWALLS. NO COMPLICATED RULES.<br/><em>JUST PURE ARCADE FUN.</em></strong><div className="crt-pixels">■ · ■ · ■</div></div>
        <div className="golden-age">
          <div className="golden-heading"><span className="kicker">03 / ARCADE HISTORY</span><h2>THE GOLDEN AGE <em>OF ARCADE</em></h2></div>
          <div className="timeline">
            <article><span>198X</span><i/><h3>THE CLASSIC ERA</h3><p>The birth of bright cabinets and legendary high-score challenges.</p></article>
            <article><span>199X</span><i/><h3>THE PIXEL REVOLUTION</h3><p>Faster worlds, colourful characters and the home of arcade culture.</p></article>
            <article><span>NOW</span><i/><h3>THE MODERN ARCADE</h3><p>Timeless classics reborn for instant play across every screen.</p></article>
          </div>
          <div className="pixel-cabinet" aria-label="Decorative arcade cabinet"><div className="pixel-screen"><b/> <span/></div><div className="pixel-controls"><i/><i/><i/></div></div>
        </div>
      </section>
    </main>

    <footer id="contact">
      <div className="footer-pixels" aria-hidden="true">✦ · ★ · ✦ · ★ · ✦</div>
      <div className="footer-mascot" aria-hidden="true"><div/><span>♥</span></div>
      <div className="footer-grid"><div className="footer-brand"><span className="brand-mark">P</span><h2>PIXEL ARCADE</h2><p>Insert coin. Make memories. Play forever.</p><strong className="footer-insert">INSERT COIN</strong></div><div><span>NAVIGATION</span><button onClick={()=>go('home')}>Home</button><button onClick={()=>go('about')}>About</button><button onClick={()=>go('games')}>Games</button><button onClick={()=>go('contact')}>Contact</button></div><div className="player-status"><span>PLAYER 01</span><strong>THANKS FOR VISITING</strong><i/><b>GAME OVER</b></div></div>
      <div className="footer-bottom"><span>© 198X—2026 PIXEL ARCADE</span><span>NO SAVE POINTS. JUST SKILL.</span></div>
    </footer>
    <AdvertisementCarousel />
    </div>
    {vaultOpen&&<VaultAccess onClose={()=>setVaultOpen(false)}/>}
  </>
}
