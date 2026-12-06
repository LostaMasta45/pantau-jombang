import {memo} from 'react';
import {ArrowRight,Camera as CameraIcon,Check,ChevronRight,Star} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {ExplorerTip} from '@/components/ui/explorer-controls';
import {CameraThumbnail} from '@/components/camera-thumbnail';
import {cameraThumbnailCaption} from '@/lib/camera-thumbnail';
import type {Camera} from '@/lib/catalog';
import {HealthBadge} from '@/components/camera-health-status';
import type {CameraHealth} from '@/lib/camera-health';

type CameraItemProps={camera:Camera;selected:boolean;favorite:boolean;health?:CameraHealth;compact?:boolean;onSelect:(camera:Camera)=>void;onToggleFavorite:(id:number)=>void};

function FavoriteButton({camera,favorite,onToggleFavorite,className}:Pick<CameraItemProps,'camera'|'favorite'|'onToggleFavorite'>&{className:string}){
  return <ExplorerTip label={favorite?'Hapus dari favorit':'Simpan ke favorit'}><Button variant="ghost" size="icon" className={`${className} ${favorite?'is-favorite':''}`} aria-pressed={favorite} aria-label={`${favorite?'Hapus':'Simpan'} favorit ${camera.name}`} onClick={()=>onToggleFavorite(camera.id)}><Star size={16} fill={favorite?'currentColor':'none'}/></Button></ExplorerTip>;
}

export const CameraRow=memo(function CameraRow({camera,selected,favorite,health,compact=false,onSelect,onToggleFavorite}:CameraItemProps){
  const unavailable=health?.status==='unavailable'&&!health.stale;
  return <div className={`camera-row ${selected?'active':''}`} data-camera-id={camera.id} data-health={health?.stale?'unknown':health?.status??'unknown'}>
    <Button variant="ghost" className="camera-option" aria-pressed={selected} onClick={()=>onSelect(camera)}>
      <span className="camera-row-thumbnail"><CameraThumbnail camera={camera} row/></span>
      <span className="camera-tile"><CameraIcon size={18}/></span>
      <span className="camera-name"><strong>{camera.name}</strong>{!compact&&<span className={unavailable?'camera-health-label':undefined}>{camera.category}</span>}<HealthBadge health={health} time={!compact}/>{!compact&&!camera.position&&<span className="position-hint">{camera.positionStatus==='conflict'?'Titik perlu dikonfirmasi':'Belum ada titik peta'}</span>}</span><ChevronRight className="row-chevron" size={14}/>
    </Button><FavoriteButton camera={camera} favorite={favorite} onToggleFavorite={onToggleFavorite} className="row-favorite"/>
  </div>;
});

export const CameraGalleryCard=memo(function CameraGalleryCard({camera,selected,favorite,health,compact=false,onSelect,onToggleFavorite}:CameraItemProps){
  return <article className={`gallery-card ${selected?'selected':''}`} data-camera-id={camera.id} data-health={health?.stale?'unknown':health?.status??'unknown'}>
    <Button variant="ghost" className="gallery-select" onClick={()=>onSelect(camera)} aria-label={`Buka kamera ${camera.name}`}>
      <div className="gallery-photo"><CameraThumbnail camera={camera}/><HealthBadge health={health}/>{selected&&<span className="gallery-selected-label"><Check size={12}/>Sedang dipilih</span>}</div>
      <div className="gallery-caption"><span>{camera.category}</span><h3>{camera.name}</h3>{!compact&&<small>{health?.checkedAt?`Diperiksa ${Math.max(0,Math.floor((Date.now()-health.checkedAt)/60000))} menit lalu`:"Belum diperiksa"}</small>}<p>{cameraThumbnailCaption(camera)}<ArrowRight size={16}/></p></div>
    </Button><FavoriteButton camera={camera} favorite={favorite} onToggleFavorite={onToggleFavorite} className="gallery-favorite"/>
  </article>;
});
