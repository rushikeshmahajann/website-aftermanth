import React, {useState,useRef,useLayoutEffect,useImperativeHandle} from 'react';
const data=window.STUDIO;
const projects=data.projects.filter(p=>p.approved===true);
const filters=['All',...data.categories.filter(c=>projects.some(p=>p.category===c))];

function Link({children,to,open}){
  return <button className="textLink" data-open={to} onClick={()=>open(to)}><span className="under">{children}</span></button>
}
function Work({filter,setFilter,select}){
  const rows=projects.filter(p=>filter==='All'||p.category===filter||p.filter.includes(filter));
  return <>
    <h2 id="panelTitle">Selected work</h2>
    <div className="filters">{filters.map(f=><button key={f} data-filter={f} aria-pressed={filter===f} onClick={()=>setFilter(f)}>{f}</button>)}</div>
    {rows.map((p,i)=><button key={p.id} className="project" data-project={p.id} onClick={()=>select(p)}>
      <img loading="lazy" alt="" src={p.image}/>
      <span className="row"><span className="micro">{String(i+1).padStart(2,'0')} / {p.year}</span>
      <span className="projectName">{p.title}</span><em>{p.category} &nbsp; ↗</em></span>
    </button>)}
    {!rows.length&&<p>New work is in production.</p>}
  </>
}
function Project({item:p,open,select,enter}){
  return <>
    <h2 id="panelTitle">{p.title}</h2>
    <div className="credit micro">{p.client} / {p.year}</div>
    <div className="feature">{p.video?<video controls playsInline preload="metadata" poster={p.image} src={p.video}/>:<img src={p.image} alt={p.description}/>}</div>
    <div className="copy"><h3>{p.description}</h3><div><p>{p.details}</p><p className="delivery">{p.services.join(' · ')}</p>
      {p.experience&&!document.body.classList.contains('fallback')&&<button className="textLink" onClick={enter}>Enter the river ↗</button>}
      <Link open={open} to="contact">Discuss a project ↗</Link>
    </div></div>
    <button className="textLink" onClick={()=>select(projects[(projects.indexOf(p)+1)%projects.length])}>Next project ⟶</button>
  </>
}
function About({open}){
  const {title,paragraphs,approach}=data.about;
  return <>
    <h2 id="panelTitle">{title}</h2>
    <div className="copy"><h3>{paragraphs[0]}</h3><div>{paragraphs.slice(1).map(t=><p key={t}>{t}</p>)}<Link open={open} to="services">Our services ⟶</Link></div></div>
    <div className="approach"><div className="micro">Our approach</div>{approach.map(t=><em key={t}>{t}</em>)}</div>
  </>
}
function Services({open,preview}){
  const [expanded,setExpanded]=useState(null);
  return <>
    <h2 id="panelTitle">What we do</h2>
    <div className="serviceList" onPointerLeave={()=>preview(null)}>
      {data.services.map(([title,desc,cat],i)=>{
        const show=()=>preview(projects.find(p=>p.filter.includes(cat))?.image);
        return <section key={title}>
          <button data-service={i} onPointerEnter={show} onFocus={show} aria-expanded={expanded===i} onClick={()=>setExpanded(expanded===i?null:i)}>
            <span>{title}</span><span>{expanded===i?'−':'+'}</span>
          </button>
          <div hidden={expanded!==i}><p>{desc}</p><Link open={open} to={cat}>Selected work ⟶</Link></div>
        </section>
      })}
    </div>
    <Link open={open} to="contact">Start a conversation ↗</Link>
  </>
}

function Contact(){
  const mail=!data.endpoint&&location.protocol==='file:';
  const [feedback,setFeedback]=useState('');
  const [busy,setBusy]=useState(false);
  async function submit(event){
     const form=event.currentTarget;
     event.preventDefault();const fields=Object.fromEntries(new FormData(form));
     for(const k in fields)fields[k]=fields[k].trim();
     for(const [k,n] of [['name',1],['description',10]]){
       if(fields[k].length<n){const el=form.elements[k];el.setCustomValidity(k==='name'?'Please enter your name.':'Please give a little more detail (10 characters or more).');el.reportValidity();return}
     }
     if(mail){
       const body=Object.entries(fields).map(([k,v])=>k+' — '+v).join('\n');
       location.href='mailto:'+data.email+'?subject='+encodeURIComponent(fields.type+' enquiry')+'&body='+encodeURIComponent(body);
       setFeedback('Send the draft in your email app to finish. You can also write to '+data.email+'.');return
     }
     setBusy(true);setFeedback('Sending…');
     try{
       const response=await fetch(data.endpoint||'/api/enquiry',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(fields),signal:AbortSignal.timeout(14000)});
       if(!response.ok||(!data.endpoint&&!(await response.json()).ok))throw Error();
       form.reset();setFeedback('Thank you. Your project enquiry has been received.')
     }catch{setFeedback('Your enquiry could not be sent. Please try again or email '+data.email+'.')}
     finally{setBusy(false)}
  }
  const links={[new URL(data.website).hostname]:data.website,...data.socials};
  return <>
    <h2 id="panelTitle">{data.contact.title}</h2>
    <div className="copy enquiry"><div><h3>{data.contact.subtitle}</h3><div className="links">
      <a className="under" href={'mailto:'+data.email}>{data.email}</a>
      {Object.entries(links).map(([label,url])=><a key={label} className="under" href={url} target="_blank" rel="noopener noreferrer">{label} ↗</a>)}
    </div></div>
    <form onSubmit={submit} onInput={e=>e.target.setCustomValidity('')}>
      <label>Name<input name="name" autoComplete="name" maxLength={100} required/></label>
      <label>Email<input type="email" name="email" autoComplete="email" maxLength={200} required/></label>
      <label>Company (optional)<input name="company" autoComplete="organization" maxLength={150}/></label>
      <label>Project type<select required name="type"><option value="">Choose a service</option>{data.contact.types.map(t=><option key={t}>{t}</option>)}</select></label>
      <label>Project description<textarea name="description" rows={3} minLength={10} maxLength={3000} required/></label>
      <button type="submit" disabled={busy} className="textLink under">{mail?'Open email draft':'Send enquiry'} ⟶</button>
      <p role="status" id="feedback">{feedback}</p>
    </form></div>
  </>
}

export function Portfolio({controller,ref}){
  const dialog=useRef(),page=useRef(),backButton=useRef();
  const [section,setSection]=useState(null),[item,select]=useState(null);
  const [filter,setFilter]=useState('All'),[image,preview]=useState(null);
  function open(route){
    const categories=[...new Set(projects.filter(p=>p.filter.includes(route)).map(p=>p.category))];
    setFilter(route==='work'?'All':categories.length===1?categories[0]:route);
    select(null);preview(null);setSection(route);
  }
  useImperativeHandle(ref,()=>({open}));
  useLayoutEffect(()=>{
    if(!section)return;
    dialog.current.showModal();
    page.current.scrollTop=0;
    backButton.current.focus({preventScroll:true});
  },[section,item]);
  function close(){
    dialog.current.close();setSection(null);select(null);preview(null);
    controller.current.setPanel(false);
  }
  function back(){if(item)select(null);else close()}
  const label={about:'About / '+data.name,services:'Studio / Services',contact:'Contact / '+data.name};
  return <dialog id="panel" ref={dialog} aria-labelledby="panelTitle" onCancel={e=>{e.preventDefault();back()}}>
    <div className="bar">
      <button id="back" ref={backButton} onClick={back}>← &nbsp; {item?'Selected work':'Portfolio'}</button>
      <span id="chapter" className="micro">{item?.category||label[section]||'Portfolio / '+section}</span>
      <button id="close" onClick={close} aria-label="Close and return to portfolio">Close &nbsp; ×</button>
    </div>
    <div ref={page} id="page" className={image?'previewing':''} style={image?{'--preview':'url("'+image+'")'}:{}}>
      {section&&<article key={item?.id||section} className={section}>
        {item?<Project {...{item,open,select}} enter={()=>{close();controller.current.explore(true)}}/>:
          section==='about'?<About open={open}/>:
          section==='contact'?<Contact/>:
          section==='services'?<Services {...{open,preview}}/>:
          <Work {...{filter,setFilter,select}}/>}
      </article>}
    </div>
  </dialog>
}
