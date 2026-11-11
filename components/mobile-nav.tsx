'use client';

import Link from 'next/link';
import './mobile-nav-native.css';
import {usePathname} from 'next/navigation';
import {Home,LayoutGrid,Navigation2,Star,CloudRain} from 'lucide-react';
import {LazyMotion,m} from 'motion/react';
import {createContext,useContext,useEffect,useState,useSyncExternalStore,type Dispatch,type SetStateAction,type ReactNode,type PointerEvent} from 'react';

export type MobileTab='home'|'map'|'list'|'favorites'|'weather'|'info';
type Navigation={active:MobileTab;onChange:(tab:MobileTab)=>void;hidden:boolean;loading?:boolean};
const NavigationContext=createContext<Dispatch<SetStateAction<Navigation|null>>|null>(null);
const loadFeatures=()=>import('./explorer-motion-features').then(module=>module.default);
const MotionLink=m.create(Link);
const reducedMotionQuery='(prefers-reduced-motion: reduce)';
const readReducedMotion=()=>window.matchMedia(reducedMotionQuery).matches;
const serverReducedMotion=()=>false;
function subscribeReducedMotion(notify:()=>void){
  const query=window.matchMedia(reducedMotionQuery);
  query.addEventListener('change',notify);
  return()=>query.removeEventListener('change',notify);
}
const items=[
  {id:'home',label:'Beranda',icon:Home,href:'/'},
  {id:'list',label:'Kamera',icon:LayoutGrid,href:'/pantau?view=list'},
  {id:'map',label:'Peta',icon:Navigation2,href:'/pantau'},
  {id:'favorites',label:'Favorit',icon:Star,href:'/pantau?view=list&favorites=1'},
  {id:'weather',label:'Cuaca',icon:CloudRain,href:'/cuaca'},
] as const;

export function useExplorerMobileNav({active,onChange,hidden,loading=false}:Navigation){
  const setNavigation=useContext(NavigationContext);
  useEffect(()=>{setNavigation?.({active,onChange,hidden,loading});},[active,onChange,hidden,loading,setNavigation]);
  useEffect(()=>()=>setNavigation?.(null),[setNavigation]);
}

export function MobileNavigationProvider({children}:{children:ReactNode}){
  const pathname=usePathname();
  const [navigation,setNavigation]=useState<Navigation|null>(null);
  const explorer=pathname==='/pantau'||pathname==='/baru';
  const controlled=explorer||pathname==='/cuaca';
  const publicPage=!/^\/(admin|auth)(\/|$)/.test(pathname);
  return <NavigationContext.Provider value={setNavigation}>
    {children}
    {publicPage&&<MobileNav active={explorer?navigation?.active??'map':pathname==='/cuaca'?'weather':pathname==='/privasi'?'info':'home'} onChange={controlled?navigation?.onChange:undefined} hidden={controlled&&navigation?.hidden} loading={explorer&&navigation?.loading}/>}
  </NavigationContext.Provider>;
}

export function MobileNav({active='home',onChange,hidden=false,loading=false,variant='floating'}:{active?:MobileTab|null;onChange?:(tab:MobileTab)=>void;hidden?:boolean;loading?:boolean;variant?:'floating'|'native'}){
  const pathname=usePathname();
  // Subscribe directly: the installed Motion hook caches the initial preference.
  const reduced=useSyncExternalStore(subscribeReducedMotion,readReducedMotion,serverReducedMotion);
  const [keyboard,setKeyboard]=useState(false);
  const [pending,setPending]=useState<MobileTab|null>(null);
  const [mapPressed,setMapPressed]=useState(false);
  useEffect(()=>setPending(null),[pathname]);
  useEffect(()=>{if(!loading&&active===pending)setPending(null);},[active,pending,loading]);
  const current=pending??active;
  const mapBusy=loading||pending==='map';
  const duration=keyboard?0:.24;
  const activeIndex=Math.max(0,items.findIndex(item=>item.id===current));
  const press=keyboard?undefined:reduced?{opacity:.72}:{transform:'scale(0.95)'};

  return <LazyMotion features={loadFeatures} strict>
    <nav className={variant==='native'?'mobile-dock native-mobile-dock':'mobile-dock floating-mobile-dock'} hidden={hidden} data-palette={pathname==='/cuaca'?'red':undefined} data-map-loading={mapBusy||undefined} aria-label="Navigasi utama mobile" onPointerDownCapture={()=>setKeyboard(false)} onKeyDownCapture={()=>setKeyboard(true)}>
      {variant==='floating'&&<div className="floating-dock-surface" aria-hidden="true"/>}
      {variant==='floating'&&<div className="floating-dock-track" aria-hidden="true">
        <m.div className="floating-dock-indicator" initial={false} animate={{transform:`translateX(${activeIndex*100}%)`,opacity:current==='map'?0:1}} transition={{transform:{duration:reduced?0:duration,ease:[.77,0,.175,1]},opacity:{duration:keyboard?0:.12}}}><span/></m.div>
      </div>}
      {items.map(({id,label,icon:Icon,href})=>{
        const content=variant==='native'?<><Icon size={22} strokeWidth={1.8} aria-hidden="true"/><span>{label}</span></>:<>
          <span className="floating-dock-symbol">
            {id==='map'?<>
              <span className="floating-dock-orbit" aria-hidden="true"><m.span className="floating-dock-compass" initial={false} animate={{transform:reduced?'rotate(0deg)':mapPressed?'rotate(35deg)':current==='map'?'rotate(0deg)':'rotate(-35deg)'}} transition={{duration,ease:[.23,1,.32,1]}}/></span>
              <span className="floating-dock-map-loading" aria-hidden="true"/>
              <span className="floating-dock-map-ripple" aria-hidden="true"/>
              <m.span className="floating-dock-needle" initial={false} animate={{transform:reduced?'rotate(0deg) scale(1)':mapPressed?'rotate(-22deg) scale(0.82)':current==='map'?'rotate(0deg) scale(1)':'rotate(20deg) scale(0.92)'}} transition={reduced||keyboard?{duration:0}:mapPressed?{duration:.12,ease:[.23,1,.32,1]}:{type:'spring',duration:.5,bounce:.2}}><Icon size={27} strokeWidth={1.8} fill="currentColor" aria-hidden="true"/></m.span>
            </>:<Icon size={21} strokeWidth={1.8} aria-hidden="true"/>}
          </span>
          <span className="floating-dock-label">{label}</span>
          {id==='map'&&<span className="floating-dock-map-line" aria-hidden="true"/>}
        </>;
        const className=variant==='native'?'native-nav-link':`floating-dock-link${id==='map'?' floating-dock-map':''}`;
        const interaction={tabIndex:0,whileTap:press,transition:{duration:keyboard?0:.14,ease:[.23,1,.32,1] as [number,number,number,number]},...(id==='map'?{
          onPointerDown:(event:PointerEvent<HTMLElement>)=>{if(event.button===0)setMapPressed(true);},
          onPointerUp:()=>setMapPressed(false),onPointerCancel:()=>setMapPressed(false),onPointerLeave:()=>setMapPressed(false),
        }:{})};
        const handled=onChange&&id!=='home'&&(pathname==='/cuaca'?id==='weather':id!=='weather');
        return handled?<m.button {...interaction} key={id} type="button" className={className} aria-current={current===id?'page':undefined} aria-busy={id==='map'&&mapBusy||undefined} onClick={()=>{setMapPressed(false);setPending(id);onChange?.(id);}}>{content}</m.button>:<MotionLink {...interaction} key={id} href={href} prefetch={false} onNavigate={()=>{setMapPressed(false);setPending(id);}} className={className} aria-current={current===id?'page':undefined} aria-busy={id==='map'&&mapBusy||undefined}>{content}</MotionLink>;
      })}
    </nav>
  </LazyMotion>;
}
