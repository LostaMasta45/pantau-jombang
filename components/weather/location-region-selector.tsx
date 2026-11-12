'use client';

import {useId} from 'react';
import {Select} from 'radix-ui';
import {Check,ChevronDown,ChevronUp} from 'lucide-react';
import {districts,villages} from '@/lib/weather/regions';

type Option={code:string;name:string};

function LocationField({label,value,placeholder,options,onChange}:{label:string;value:string;placeholder:string;options:readonly Option[];onChange:(value:string)=>void}){
  const id=useId();
  return <div className="wx-location-field">
    <label id={`${id}-label`} htmlFor={id}>{label}</label>
    <Select.Root value={value} onValueChange={onChange}>
      <Select.Trigger id={id} className="wx-location-select" aria-labelledby={`${id}-label ${id}-value`}>
        <Select.Value id={`${id}-value`} placeholder={placeholder}/><Select.Icon><ChevronDown size={18} aria-hidden="true"/></Select.Icon>
      </Select.Trigger>
      <Select.Portal><Select.Content className="wx-location-options" position="popper" align="start" sideOffset={6} collisionPadding={12} avoidCollisions>
        <Select.ScrollUpButton className="wx-location-option-scroll"><ChevronUp size={18} aria-hidden="true"/></Select.ScrollUpButton>
        <Select.Viewport className="wx-location-option-viewport">
          {options.map(option=><Select.Item key={option.code} value={option.code} textValue={option.name} className="wx-location-option"><Select.ItemText>{option.name}</Select.ItemText><Select.ItemIndicator><Check size={18} aria-hidden="true"/></Select.ItemIndicator></Select.Item>)}
        </Select.Viewport>
        <Select.ScrollDownButton className="wx-location-option-scroll"><ChevronDown size={18} aria-hidden="true"/></Select.ScrollDownButton>
      </Select.Content></Select.Portal>
    </Select.Root>
  </div>;
}

export function LocationRegionSelector({district,village,onDistrict,onVillage}:{district:string;village:string;onDistrict:(code:string)=>void;onVillage:(code:string)=>void}){
  return <div className="wx-location-region-fields">
    <LocationField label="Kecamatan" value={district} placeholder="Pilih kecamatan" options={districts} onChange={onDistrict}/>
    <LocationField label="Desa / kelurahan" value={village} placeholder="Pilih desa atau kelurahan" options={villages.filter(item=>item.district===district)} onChange={onVillage}/>
    <p className="wx-location-region-hint">Pilih kecamatan, lalu desa untuk menampilkan cuaca di sekitarnya.</p>
  </div>;
}
