'use client';

import {useLayoutEffect,useRef,type PointerEvent,type ReactNode} from 'react';
import {animate,useReducedMotion} from 'motion/react';

type Presentation='compact'|'focus';
type Drag={id:number;start:number;distance:number;top:number};

// Presentation changes resize this host; they never reparent or remount its player.
export function CameraDetailPanel({cameraId,label,presentation,onPresentationChange,onDismiss,entrance,heading,children,weatherOpen=false,fullscreen=false}: {
  cameraId:number;label:string;presentation:Presentation;onPresentationChange:(value:Presentation)=>void;onDismiss?:()=>void;entrance:boolean;heading:ReactNode;children:ReactNode;weatherOpen?:boolean;fullscreen?:boolean;
}){
  const panel=useRef<HTMLElement>(null);
  const animation=useRef<{stop:()=>void}|null>(null);
  const drag=useRef<Drag|null>(null);
  const previousTop=useRef<number|null>(null);
  const dragged=useRef(false);
  const reduced=useReducedMotion();

  useLayoutEffect(()=>{
    const element=panel.current;if(!element||!weatherOpen)return;
    let frame=0;
    const measure=()=>{
      const player=element.querySelector<HTMLElement>('.camera-player');
      const heading=element.querySelector<HTMLElement>('.detail-heading');
      const grip=element.querySelector<HTMLElement>('.detail-sheet-grip');
      const toggle=element.querySelector<HTMLElement>('.camera-weather-toggle');
      const fixed=(player?.scrollHeight??0)+(heading?.offsetHeight??0)+(grip?.offsetHeight??0)+(toggle?.offsetHeight??0)+40;
      element.dataset.weatherScroll=element.clientHeight-fixed<180?'panel':'weather';
    };
    const schedule=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(measure);};
    const resize=new ResizeObserver(schedule);
    const observe=()=>{resize.disconnect();resize.observe(element);element.querySelectorAll('.camera-player,.detail-heading,.camera-weather-toggle').forEach(node=>resize.observe(node));schedule();};
    const mutation=new MutationObserver(observe);mutation.observe(element,{childList:true,subtree:true});observe();
    return()=>{cancelAnimationFrame(frame);resize.disconnect();mutation.disconnect();delete element.dataset.weatherScroll;};
  },[weatherOpen,cameraId]);

  useLayoutEffect(()=>{
    const element=panel.current;if(!element)return;
    const media=window.matchMedia('(max-width:899px)');
    const observer=new ResizeObserver(()=>{if(!drag.current)previousTop.current=element.offsetTop;});
    observer.observe(element);
    const resize=()=>{
      drag.current=null;animation.current?.stop();element.style.transform='';element.style.opacity='1';
      previousTop.current=element.offsetTop;
    };
    window.addEventListener('resize',resize);media.addEventListener('change',resize);
    return()=>{observer.disconnect();window.removeEventListener('resize',resize);media.removeEventListener('change',resize);animation.current?.stop();};
  },[]);

  useLayoutEffect(()=>{
    const element=panel.current;if(!element)return;
    if(fullscreen){
      drag.current=null;animation.current?.stop();element.style.transform='';element.style.opacity='1';
    }
  },[fullscreen]);

  useLayoutEffect(()=>{
    const element=panel.current;if(!element)return;
    animation.current?.stop();
    element.style.opacity='1';
    const top=element.offsetTop;
    const offset=previousTop.current===null?0:previousTop.current-top;
    previousTop.current=top;
    if(window.matchMedia('(max-width:899px)').matches&&offset&&!reduced&&!fullscreen){
      // FLIP translation only: the final CSS size changes once, with no video scaling.
      const controls=animate(element,{transform:[`translateY(${offset}px)`,'translateY(0px)']},{type:'spring',duration:.42,bounce:.15});
      animation.current=controls;
      void controls.then(()=>{if(animation.current===controls&&panel.current)panel.current.style.transform='';});
    }else element.style.transform='';
  },[presentation,reduced,fullscreen]);

  useLayoutEffect(()=>{
    const element=panel.current;if(!element||!entrance)return;
    animation.current?.stop();
    const controls=animate(element,reduced?{opacity:[0,1]}:{opacity:[0,1],transform:['translateY(12px)','translateY(0px)']},{duration:reduced ? .12 : window.matchMedia('(max-width:899px)').matches ? .24 : .18,ease:[.23,1,.32,1]});
    animation.current=controls;
    void controls.then(()=>{if(animation.current===controls&&panel.current)panel.current.style.transform='';});
  },[cameraId,entrance,reduced]);

  const settle=(distance:number)=>{
    const element=panel.current;if(!element)return;
    if(reduced){element.style.transform='';return;}
    const controls=animate(element,{transform:[`translateY(${distance}px)`,'translateY(0px)']},{type:'spring',duration:.42,bounce:.15});
    animation.current=controls;
    void controls.then(()=>{if(animation.current===controls&&panel.current)panel.current.style.transform='';});
  };
  const start=(event:PointerEvent<HTMLElement>)=>{
    if(drag.current||event.button!==0||document.fullscreenElement||fullscreen)return;
    if(event.currentTarget.classList.contains('detail-sheet-drag-header')&&(event.target as HTMLElement).closest('button,a,input'))return;
    const element=panel.current;if(!element)return;
    animation.current?.stop();element.style.transform='';element.style.opacity='1';
    drag.current={id:event.pointerId,start:event.clientY,distance:0,top:element.offsetTop};dragged.current=false;
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const move=(event:PointerEvent<HTMLElement>)=>{
    const current=drag.current;const element=panel.current;
    if(!current||current.id!==event.pointerId||!element)return;
    const raw=event.clientY-current.start;
    dragged.current=dragged.current||Math.abs(raw)>8;
    // Allow smooth downward swipe-to-dismiss in compact mode when onDismiss is supplied.
    const canDismiss=presentation==='compact'&&Boolean(onDismiss)&&raw>0;
    const resisted=presentation==='focus'&&raw<0||(presentation==='compact'&&raw>0&&!canDismiss);
    const maxPull=canDismiss?240:160;
    current.distance=resisted?raw*.18:Math.sign(raw)*Math.min(Math.abs(raw),maxPull);
    element.style.transform=`translateY(${current.distance}px)`;
    if(canDismiss)element.style.opacity=String(Math.max(0.55,1-current.distance/340));
  };
  const finish=(event:PointerEvent<HTMLElement>,cancel=false)=>{
    const current=drag.current;if(!current||current.id!==event.pointerId)return;
    drag.current=null;
    const element=panel.current;
    if(!cancel&&presentation==='compact'&&onDismiss&&current.distance>=76){
      if(element&&!reduced){
        const controls=animate(element,{transform:[`translateY(${current.distance}px)`,'translateY(115%)'],opacity:[Number(element.style.opacity||1),0]},{duration:.18,ease:[.4,0,1,1]});
        animation.current=controls;
        void controls.then(()=>{onDismiss();});
      }else onDismiss();
      return;
    }
    if(element)element.style.opacity='1';
    const next=!cancel&&current.distance<=-48?'focus':!cancel&&current.distance>=48?'compact':presentation;
    if(next!==presentation){
      previousTop.current=current.top+current.distance;
      onPresentationChange(next);
    }else settle(current.distance);
  };

  return <section ref={panel} className="camera-detail" data-presentation={presentation} data-weather-open={weatherOpen||undefined} data-fullscreen={fullscreen||undefined} aria-label={label}>
    <button type="button" className="detail-sheet-grip" aria-label={presentation==='focus'?'Kecilkan panel kamera':'Perbesar atau geser bawah untuk tutup'} aria-expanded={presentation==='focus'}
      onPointerDown={start} onPointerMove={move} onPointerUp={event=>finish(event)} onPointerCancel={event=>finish(event,true)} onLostPointerCapture={event=>finish(event,true)}
      onKeyDown={()=>{dragged.current=false;}} onClick={()=>{if(dragged.current){dragged.current=false;return;}onPresentationChange(presentation==='focus'?'compact':'focus');}}>
      <span aria-hidden="true"/><span className="sheet-grip-label">{presentation==='focus'?'Geser untuk kecilkan':onDismiss?'Geser atas perbesar · bawah tutup':'Geser untuk perbesar'}</span>
    </button>
    {onDismiss?<div className="detail-sheet-drag-header" onPointerDown={start} onPointerMove={move} onPointerUp={event=>finish(event)} onPointerCancel={event=>finish(event,true)} onLostPointerCapture={event=>finish(event,true)}>{heading}</div>:heading}
    <div className="detail-sheet-body">{children}</div>
  </section>;
}
