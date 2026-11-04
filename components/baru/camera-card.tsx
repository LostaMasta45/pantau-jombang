import {memo} from 'react';
import {ArrowRight,Camera as CameraIcon,Check,ChevronRight,Star} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {ExplorerTip} from '@/components/ui/explorer-controls';
import {CameraThumbnail} from '@/components/camera-thumbnail';
import {cameraThumbnailCaption} from '@/lib/camera-thumbnail';
import type {Camera} from '@/lib/catalog';
import type {CameraHealth} from '@/lib/camera-health';

type CameraItemProps={camera:Camera;selected:boolean;favorite:boolean;status?:CameraHealth['status'];onSelect:(camera:Camera)=>void;onToggleFavorite:(id:number)=>void};

function FavoriteButton({camera,favorite,onToggleFavorite,className}:Pick<CameraItemProps,'camera'|'favorite'|'onToggleFavorite'>&{className:string}){
  return <ExplorerTip label={favorite?'Hapus dari favorit':'Simpan ke favorit'}><Button variant="ghost" size="icon" className={`${className} ${favorite?'is-favorite':''}`} aria-pressed={favorite} aria-label={`${favorite?'Hapus':'Simpan'} favorit ${camera.name}`} onClick={()=>onToggleFavorite(camera.id)}><Star size={16} fill={favorite?'currentColor':'none'}/></Button></ExplorerTip>;
}

export const CameraRow=memo(function CameraRow({camera,selected,favorite,status,onSelect,onToggleFavorite}:CameraItemProps){
  const unavailable=status==='unavailable';
  return <div className={`camera-row ${selected?'active':''}`} data-camera-id={camera.id} data-health={status??'unknown'}>
    <Button variant="ghost" className="camera-option" aria-pressed={selected} onClick={()=>onSelect(camera)}>
      <span className="camera-row-thumbnail"><CameraThumbnail camera={camera} row/></span>
      <span className="camera-tile"><CameraIcon size={18}/></span>
      <span className="camera-name"><strong>{camera.name}</strong><span className={unavailable?'camera-health-label':undefined}>{unavailable?'Tidak tersedia':camera.category}</span>{!camera.position&&<span className="position-hint">{camera.positionStatus==='conflict'?'Titik perlu dikonfirmasi':'Belum ada titik peta'}</span>}</span><ChevronRight className="row-chevron" size={14}/>
    </Button><FavoriteButton camera={camera} favorite={favorite} onToggleFavorite={onToggleFavorite} className="row-favorite"/>
  </div>;
});

export const CameraGalleryCard=memo(function CameraGalleryCard({camera,selected,favorite,status,onSelect,onToggleFavorite}:CameraItemProps){
  return <article className={`gallery-card ${selected?'selected':''}`} data-camera-id={camera.id} data-health={status??'unknown'}>
    <Button variant="ghost" className="gallery-select" onClick={()=>onSelect(camera)} aria-label={`Buka kamera ${camera.name}`}>
      <div className="gallery-photo"><CameraThumbnail camera={camera}/>{status==='unavailable'&&<span className="camera-unavailable-label">Tidak tersedia</span>}{selected&&<span className="gallery-selected-label"><Check size={12}/>Sedang dipilih</span>}</div>
      <div className="gallery-caption"><span>{camera.category}</span><h3>{camera.name}</h3><p>{cameraThumbnailCaption(camera)}<ArrowRight size={16}/></p></div>
    </Button><FavoriteButton camera={camera} favorite={favorite} onToggleFavorite={onToggleFavorite} className="gallery-favorite"/>
  </article>;
});
