'use client';
import {Drawer} from '@base-ui/react/drawer';
import {useRef,type ReactNode} from 'react';
export const WEATHER_SNAPS=['176px',0.52,0.9];
export function WeatherSheet({children,desktop,snap,onSnapChange,title,description}:{children:ReactNode;desktop:boolean;snap:Drawer.Root.SnapPoint|null;onSnapChange:(point:Drawer.Root.SnapPoint|null)=>void;title:string;description:string}){
  const container=useRef<HTMLDivElement>(null);
  return <><div ref={container}/><Drawer.Root open modal={false} disablePointerDismissal swipeDirection="down" snapPoints={desktop?undefined:WEATHER_SNAPS} snapPoint={desktop?null:snap} onSnapPointChange={onSnapChange} onOpenChange={(open,event)=>{if(!open){event.cancel();onSnapChange(WEATHER_SNAPS[0]);}}}>
    <Drawer.Portal container={container}><Drawer.Viewport className="wx-sheet-viewport"><Drawer.Popup className="wx-sheet" initialFocus={false} finalFocus={false} aria-describedby="wx-sheet-description">
      <Drawer.Title className="sr-only">{title}</Drawer.Title><Drawer.Description id="wx-sheet-description" className="sr-only">{description}</Drawer.Description>
      <div className="wx-sheet-grip"><button type="button" aria-label={snap===0.9?'Ringkas panel cuaca':'Perluas panel cuaca'} onClick={()=>onSnapChange(snap===0.9?WEATHER_SNAPS[0]:0.9)}><span/></button></div>
      <Drawer.Content className="wx-sheet-content">{children}</Drawer.Content>
    </Drawer.Popup></Drawer.Viewport></Drawer.Portal>
  </Drawer.Root></>;
}
