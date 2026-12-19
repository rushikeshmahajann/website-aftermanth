import React, {useLayoutEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {startExperience} from './experience.js';

import {Portfolio} from './Portfolio.jsx';
const studio = window.STUDIO;

function Sound({controller}) {
  const [enabled, change] = useState(false);
  async function toggle() {
    const next = await controller.current.toggleSound();
    if (typeof next === 'boolean') change(next);
  }
  return <button id="sound" aria-pressed={enabled} onClick={toggle}>
    <span className="wave" aria-hidden="true">{Array.from({length:7},(_,i)=><i key={i}/>)}</span>
    <span>Sound <em>{enabled ? 'On' : 'Off'}</em></span>
  </button>;
}

function Header({controller}) {
  return <header>
    <img className="logo" src={studio.logo} alt={studio.name}/>
    <div className="tag micro">{studio.line}</div>
    <div className="utilities">
      <Sound controller={controller}/>
      <button id="full" aria-label="Enter fullscreen"><svg viewBox="0 0 24 24"><path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/></svg></button>
      <button id="menu" aria-expanded="false">Menu <span>+</span></button>
    </div>
  </header>;
}

function Setting({name,initial}) {
  return <div className="selector" id={name.toLowerCase()}>
    <button aria-expanded="false"><svg viewBox="0 0 28 28" aria-hidden="true"/><span>{name}<em>{initial}</em></span></button>
    <div className="choices" hidden/>
  </div>;
}

function Home({controller}) {
  return <main id="home">
    <nav aria-label="Portfolio">{studio.nav.map(([label,note],i)=>
      <button key={label} style={{'--i':i}} onClick={()=>controller.current.navigate(label)}>
        <span className="under">{label}</span><em>{note}</em>
      </button>)}</nav>
    <div className="titleblock">
      <h1 aria-label={studio.title+' '+studio.suffix}>{[...studio.title].map((letter,i)=>
        <i key={i} style={{'--i':i}}><span>{letter}</span></i>)}</h1>
      <div className="studios"><i/><span>{studio.suffix}</span><i/></div>
    </div>
    <div id="foot">
      <div className="settings"><Setting name="Weather" initial="Snow"/><Setting name="Time" initial="Night"/></div>
      <button id="enter"><span className="ornament" aria-hidden="true">✧</span><span className="under">Enter the Experience</span><em>Explore the River <b>⟶</b></em></button>
      <div className="statement">{studio.statement}</div>
    </div>
    <div className="edition micro">{studio.name} — Est. {studio.established}</div>
    <div className="echo" aria-hidden="true">{studio.title}</div>
  </main>;
}

function App() {
  const controller = useRef(null), portfolio = useRef(null);
  useLayoutEffect(()=>{
    const scene = startExperience(route=>portfolio.current.open(route));
    controller.current = scene;
    return () => scene.dispose();
  },[]);
  return <>
    <div id="fallback" aria-hidden="true"/>
    <canvas id="world" aria-label="River valley. Drag to steer or use WASD or the arrow keys."/>
    <div id="loading"><img src={studio.monogram} alt="" width="54" height="54"/><div className="progress"><div/></div><small>{studio.name}</small></div>
    <button id="skip">Skip intro <span>↗</span></button>
    <div id="interface" inert><Header controller={controller}/><Home controller={controller}/></div>
    <div id="explore" hidden>
      <button id="return">← &nbsp; Return to portfolio</button>
      <div id="instructions">Drag to steer &nbsp; · &nbsp; WASD or arrow keys</div>
      <button id="pause" aria-pressed="false">Pause</button>
    </div>
    <Portfolio ref={portfolio} controller={controller}/>
    <div id="notice" role="status"/>
  </>;
}
createRoot(document.getElementById('root')).render(<App/>);
