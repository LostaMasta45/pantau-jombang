'use client';

import Link from 'next/link';
import './mobile-nav-native.css';
import {usePathname} from 'next/navigation';
import {Home,LayoutGrid,Navigation2,Star,CloudRain} from 'lucide-react';
import {LazyMotion,m} from 'motion/react';
import {createContext,useContext,useEffect,useMemo,useRef,useState,useSyncExternalStore,type Dispatch,type SetStateAction,type ReactNode} from 'react';

export type MobileTab='home'|'map'|'list'|'favorites'|'weather'|'info';
type Navigation={active:MobileTab;onChange:(tab:MobileTab)=>void;hidden:boolean;loading?:boolean};
type NavigationState=Navigation&{pathname:string};
const NavigationContext=createContext<Dispatch<SetStateAction<NavigationState|null>>|null>(null);
const ClientNavigationContext=createContext(false);
const DestinationContext=createContext<{destination:MobileTab|null;setDestination:Dispatch<SetStateAction<MobileTab|null>>}|null>(null);
export const useMobileNavigationDestination=()=>useContext(DestinationContext)?.destination??null;
export const useClientNavigation=()=>useContext(ClientNavigationContext);
const loadFeatures=()=>import('./explorer-motion-features').then(module=>module.default);
const reducedMotionQuery='(prefers-reduced-motion: reduce)';
const readReducedMotion=()=>window.matchMedia(reducedMotionQuery).matches;
const serverReducedMotion=()=>false;
const readSearch=()=>window.location.search;
const serverSearch=()=>'';
function subscribeSearch(notify:()=>void){window.addEventListener('popstate',notify);return()=>window.removeEventListener('popstate',notify);}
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
  const pathname=usePathname();
  useEffect(()=>{setNavigation?.({active,onChange,hidden,loading,pathname});},[active,onChange,hidden,loading,pathname,setNavigation]);
  useEffect(()=>()=>setNavigation?.(null),[setNavigation]);
}

export function MobileNavigationProvider({children}:{children:ReactNode}){
  const pathname=usePathname();
  const search=useSyncExternalStore(subscribeSearch,readSearch,serverSearch);
  const [state,setNavigation]=useState<NavigationState|null>(null);
  const [destination,setDestination]=useState<MobileTab|null>(null);
  const destinationContext=useMemo(()=>({destination,setDestination}),[destination]);
  useEffect(()=>{const cancel=()=>setDestination(null);window.addEventListener('popstate',cancel);return()=>window.removeEventListener('popstate',cancel);},[]);
  const [visit,setVisit]=useState({pathname,internal:false});
  // Update before children commit, so returning Home or switching tabs skips entry modals.
  if(visit.pathname!==pathname)setVisit({pathname,internal:true});
  const navigation=state?.pathname===pathname?state:null;
  const explorer=pathname==='/pantau'||pathname==='/baru'||pathname==='/tesdekstop'||pathname==='/p2';
  const controlled=explorer||pathname==='/cuaca';
  const publicPage=!/^\/(admin|auth|under)(\/|$)/.test(pathname);
  const params=new URLSearchParams(search);
  const routeTab=params.get('favorites')==='1'?'favorites':params.get('view')==='list'||(pathname==='/tesdekstop'&&!params.has('view'))?'list':'map';
  return <NavigationContext.Provider value={setNavigation}><ClientNavigationContext.Provider value={visit.internal}><DestinationContext.Provider value={destinationContext}>
    {children}
    {publicPage&&<MobileNav active={explorer?navigation?.active??routeTab:pathname==='/cuaca'?'weather':pathname==='/privasi'?'info':'home'} onChange={controlled?navigation?.onChange:undefined} hidden={controlled&&navigation?.hidden} loading={explorer&&(navigation?.loading??(!visit.internal&&routeTab==='map'))}/>}
  </DestinationContext.Provider></ClientNavigationContext.Provider></NavigationContext.Provider>;
}

export function MobileNav({active='home',onChange,hidden=false,loading=false,variant='floating'}:{active?:MobileTab|null;onChange?:(tab:MobileTab)=>void;hidden?:boolean;loading?:boolean;variant?:'floating'|'native'}){
  const pathname=usePathname();
  // Subscribe directly: the installed Motion hook caches the initial preference.
  const reduced=useSyncExternalStore(subscribeReducedMotion,readReducedMotion,serverReducedMotion);
  const [keyboard,setKeyboard]=useState(false);
  const sharedDestination=useContext(DestinationContext);
  const [localPending,setLocalPending]=useState<MobileTab|null>(null);
  const pending=sharedDestination?sharedDestination.destination:localPending;
  const setPending=sharedDestination?.setDestination??setLocalPending;
  const pendingTarget=useRef<MobileTab|null>(null);
  useEffect(()=>{
    if(!pending){pendingTarget.current=null;return;}
    const target=items.find(item=>item.id===pending)!;
    const alternateExplorer=pathname==='/baru'||pathname==='/tesdekstop'||pathname==='/p2';
    const arrived=pathname===target.href.split('?')[0]||alternateExplorer&&target.href.startsWith('/pantau');
    // Keep the destination highlighted while the route's controller registers.
    if(arrived&&(!(pathname==='/pantau'||alternateExplorer)||onChange&&active===pending&&(!loading||pending!=='map'))){
      pendingTarget.current=null;setPending(null);
    }
  },[pathname,active,pending,loading,onChange,setPending]);
  const current=pending??active;
  const mapBusy=current==='map'&&(loading||pending==='map');
  const duration=keyboard?0:.24;
  const activeIndex=Math.max(0,items.findIndex(item=>item.id===current));

  return <LazyMotion features={loadFeatures} strict>
    <nav className={variant==='native'?'mobile-dock native-mobile-dock':'mobile-dock floating-mobile-dock'} hidden={hidden} data-palette={pathname==='/cuaca'?'red':undefined} data-map-loading={mapBusy||undefined} data-keyboard={keyboard||undefined} aria-label="Navigasi utama mobile" onPointerDownCapture={()=>setKeyboard(false)} onKeyDownCapture={()=>setKeyboard(true)}>
      {variant==='floating'&&<div className="floating-dock-surface" aria-hidden="true"/>}
      {variant==='floating'&&<div className="floating-dock-track" aria-hidden="true">
        <m.div className="floating-dock-indicator" initial={false} animate={{transform:`translateX(${activeIndex*100}%)`,opacity:current==='map'?0:1}} transition={{transform:{duration:reduced?0:duration,ease:[.77,0,.175,1]},opacity:{duration:keyboard?0:.12}}}><span/></m.div>
      </div>}
      {items.map(({id,label,icon:Icon,href})=>{
        const content=variant==='native'?<><Icon size={22} strokeWidth={1.8} aria-hidden="true"/><span>{label}</span></>:<>
          <span className="floating-dock-symbol">
            {id==='map'?<>
              <span className="floating-dock-orbit" aria-hidden="true"><span className="floating-dock-compass"/></span>
              <span className="floating-dock-map-loading" aria-hidden="true"/>
              <span className="floating-dock-map-ripple" aria-hidden="true"/>
              <span className="floating-dock-needle"><Icon size={27} strokeWidth={1.8} fill="currentColor" aria-hidden="true"/></span>
            </>:<Icon size={21} strokeWidth={1.8} aria-hidden="true"/>}
          </span>
          <span className="floating-dock-label">{label}</span>
          {id==='map'&&<span className="floating-dock-map-line" aria-hidden="true"/>}
        </>;
        const className=variant==='native'?'native-nav-link':`floating-dock-link${id==='map'?' floating-dock-map':''}`;
        const handled=onChange&&id!=='home'&&(pathname==='/cuaca'?id==='weather':id!=='weather');
        // Keep the same anchor and SVG nodes while page controllers come and go.
        return <Link key={id} href={href} prefetch={true} onNavigate={event=>{
          if(handled){
            event.preventDefault();
            if(id===active&&id!=='weather'&&(!pendingTarget.current||pendingTarget.current===id)){pendingTarget.current=null;setPending(null);return;}
            if(pendingTarget.current===id)return;
            pendingTarget.current=id;setPending(id);onChange?.(id);return;
          }
          if(pendingTarget.current===id||id===active&&!pendingTarget.current&&pathname===href.split('?')[0]){event.preventDefault();return;}
          pendingTarget.current=id;setPending(id);
        }} className={className} aria-current={current===id?'page':undefined} aria-busy={id==='map'&&mapBusy||undefined}>{content}</Link>;
      })}
    </nav>
  </LazyMotion>;
}
