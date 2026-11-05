'use client';

import {useRef} from 'react';
import {Drawer} from '@base-ui/react/drawer';
import {ArrowRight,Building2,Check,Grid2X2,MapPin,Route,Signpost,SlidersHorizontal,RotateCcw,X} from 'lucide-react';
import './mobile-camera-filter.css';

const options=[
  {value:'Semua',label:'Semua sudut kota',description:'Jelajahi seluruh kategori',Icon:Grid2X2},
  {value:'Area Publik',label:'Area publik',description:'Ruang bersama dan aktivitas kota',Icon:Building2},
  {value:'Persimpangan',label:'Persimpangan',description:'Pantau pertemuan arus jalan',Icon:Signpost},
  {value:'Perbatasan',label:'Perbatasan',description:'Akses masuk dan keluar wilayah',Icon:MapPin},
  {value:'Jalan Perkotaan',label:'Jalan perkotaan',description:'Lihat suasana di ruas kotamu',Icon:Route},
];

export function MobileCameraFilter({open,onOpenChange,category,onCategoryChange,count,counts,onReset}:{open:boolean;onOpenChange:(open:boolean)=>void;category:string;onCategoryChange:(value:string)=>void;count:number;counts:Record<string,number>;onReset:()=>void}){
  const title=useRef<HTMLHeadingElement>(null);
  return <Drawer.Root open={open} onOpenChange={onOpenChange} swipeDirection="down">
    <Drawer.Trigger className="mobile-filter-trigger camera-filter-trigger" aria-label={`Filter kamera${category!=='Semua'?`, kategori ${category}`:''}`}><SlidersHorizontal size={19}/><span>Filter</span>{category!=='Semua'&&<span className="filter-active-dot" aria-hidden="true"/>}</Drawer.Trigger>
    <Drawer.Portal>
      <Drawer.Backdrop className="camera-filter-backdrop"/>
      <Drawer.Viewport className="camera-filter-viewport">
        <Drawer.Popup className="camera-filter-sheet" initialFocus={title}>
          <div className="camera-filter-grip" aria-hidden="true"><span/></div>
          <header className="camera-filter-heading"><span className="camera-filter-kicker"><SlidersHorizontal size={13}/>PILIH SUDUTMU</span><Drawer.Title ref={title} tabIndex={-1}>Kota yang ingin<br/>kamu <em>lihat.</em></Drawer.Title><Drawer.Description>Sesuaikan kategori. Temukan kamera yang kamu butuhkan.</Drawer.Description><Drawer.Close className="camera-filter-close" aria-label="Tutup filter kamera"><X size={19}/></Drawer.Close></header>
          <Drawer.Content className="camera-filter-scroll">
            <fieldset className="camera-filter-options"><legend>Kategori lokasi</legend>{options.map(({value,label,description,Icon})=><label key={value} className="camera-filter-option" data-selected={category===value}>
              <input type="radio" name="mobile-camera-category" value={value} checked={category===value} onChange={()=>onCategoryChange(value)}/>
              <span className="camera-filter-option-icon"><Icon size={20} strokeWidth={1.6}/></span>
              <span className="camera-filter-option-copy"><strong>{label}</strong><small>{description}</small></span>
              <span className="camera-filter-option-count">{counts[value]??0}</span>
              <span className="camera-filter-radio" aria-hidden="true">{category===value&&<Check size={12} strokeWidth={3}/>}</span>
            </label>)}</fieldset>
          </Drawer.Content>
          <footer className="camera-filter-footer"><p role="status" aria-live="polite"><span><i/>{count} kamera ditemukan</span><small>Hasil mengikuti pencarianmu</small></p><div><button className="camera-filter-reset" type="button" onClick={onReset}><RotateCcw size={15}/>Reset</button><Drawer.Close className="camera-filter-apply">Lihat {count} kamera<ArrowRight size={17}/></Drawer.Close></div></footer>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>;
}
