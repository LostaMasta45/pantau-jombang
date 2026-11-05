'use client';
import {Drawer} from '@base-ui/react/drawer';
import {ChevronDown} from 'lucide-react';
import {useRef,type ReactNode} from 'react';
export const WEATHER_SNAPS=['124px',0.52,0.9];
export function WeatherSheet({children,header,desktop,open,onOpenChange,snap,onSnapChange,title,description}:{children:ReactNode;header:ReactNode;desktop:boolean;open:boolean;onOpenChange:(open:boolean)=>void;snap:Drawer.Root.SnapPoint|null;onSnapChange:(point:Drawer.Root.SnapPoint|null)=>void;title:string;description:string}){
  const container=useRef<HTMLDivElement>(null);
  return <><div ref={container}/><Drawer.Root open={desktop||open} modal={false} disablePointerDismissal swipeDirection="down" snapPoints={desktop?undefined:WEATHER_SNAPS} snapPoint={desktop?null:snap} onSnapPointChange={onSnapChange} onOpenChange={next=>{if(!desktop){onOpenChange(next);if(!next)onSnapChange(WEATHER_SNAPS[0]);}}}>
    <Drawer.Portal container={container}><Drawer.Viewport className="wx-sheet-viewport"><Drawer.Popup className="wx-sheet" initialFocus={false} finalFocus={false} aria-describedby="wx-sheet-description">
      <Drawer.Title className="sr-only">{title}</Drawer.Title><Drawer.Description id="wx-sheet-description" className="sr-only">{description}</Drawer.Description>
      <div className="wx-sheet-grip"><button type="button" aria-label={snap===0.9?'Ringkas panel cuaca':'Perluas panel cuaca'} onClick={()=>onSnapChange(snap===0.9?WEATHER_SNAPS[0]:0.9)}><span/></button><Drawer.Close className="wx-sheet-close" aria-label="Tutup panel cuaca"><ChevronDown size={19}/></Drawer.Close></div>
      {header}
      <Drawer.Content className="wx-sheet-content" inert={!desktop&&snap===WEATHER_SNAPS[0]}>{children}</Drawer.Content>
    </Drawer.Popup></Drawer.Viewport></Drawer.Portal>
  </Drawer.Root></>;
}
