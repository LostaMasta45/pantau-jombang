'use client';
import {Drawer} from '@base-ui/react/drawer';
import {useEffect,useState,type ReactNode} from 'react';

export type WeatherSheetPosition='peek'|'half'|'expanded';
const SNAPS=['148px',.54,.91];
const SHORT_SNAPS=['104px',.9];

export function WeatherSheet({children,header,footer,desktop,position,onPositionChange,title,description}:{children:ReactNode;header:ReactNode;footer:ReactNode;desktop:boolean;position:WeatherSheetPosition;onPositionChange:(position:WeatherSheetPosition)=>void;title:string;description:string}){
  const [container,setContainer]=useState<HTMLDivElement|null>(null);
  const [short,setShort]=useState(false);
  useEffect(()=>{
    const media=window.matchMedia('(max-height:599px)');
    const update=()=>setShort(media.matches);update();media.addEventListener('change',update);
    return()=>media.removeEventListener('change',update);
  },[]);
  useEffect(()=>{if(!desktop&&short&&position==='half')onPositionChange('expanded');},[desktop,short,position,onPositionChange]);
  const snaps=short?SHORT_SNAPS:SNAPS;
  const snap=position==='peek'?snaps[0]:position==='half'&&!short ? .54 : .91;
  if(desktop)return <section className="wx-sheet" aria-label={title}>{header}<div className="wx-sheet-content">{children}</div></section>;
  return <div ref={setContainer} className="wx-sheet-mount"><Drawer.Root open modal={false} disablePointerDismissal swipeDirection="down" snapPoints={snaps} snapPoint={snap} snapToSequentialPoints onSnapPointChange={next=>onPositionChange(next===null||next===snaps[0]?'peek':next===.54?'half':'expanded')} onOpenChange={(next,details)=>{if(!next){details.cancel();onPositionChange('peek');}}}>
    {container&&<Drawer.Portal container={container}><Drawer.Viewport className="wx-sheet-viewport"><Drawer.Popup className="wx-sheet" initialFocus={false} finalFocus={false} aria-describedby="tc-sheet-description">
      <Drawer.Title className="sr-only">{title}</Drawer.Title><Drawer.Description id="tc-sheet-description" className="sr-only">{description}</Drawer.Description>
      <div className="wx-sheet-grip"><button type="button" aria-label={position==='expanded'?'Ringkas panel cuaca':'Perluas panel cuaca'} onClick={()=>onPositionChange(position==='peek'?'half':snap===.54?'expanded':'peek')} onKeyDown={event=>{if(event.key==='ArrowUp'||event.key==='ArrowDown'){event.preventDefault();onPositionChange(event.key==='ArrowUp'?'expanded':'peek');}}}><span/></button></div>
      {header}
      <Drawer.Content className="wx-sheet-content" data-base-ui-swipe-ignore inert={position==='peek'}>{children}</Drawer.Content>
      <Drawer.Content className="wx-sheet-time" data-base-ui-swipe-ignore>{footer}</Drawer.Content>
    </Drawer.Popup></Drawer.Viewport></Drawer.Portal>}
  </Drawer.Root></div>;
}
