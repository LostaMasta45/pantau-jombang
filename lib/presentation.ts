export function auditTime(value:string){
  return new Intl.DateTimeFormat('id-ID',{timeZone:'Asia/Jakarta',day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(value))+' WIB';
}
export function positionLabel(status:string){
  return status==='verified'?'Lokasi terverifikasi':status==='source'?'Posisi dari katalog sumber':status==='conflict'?'Dua koordinat berbeda di sumber':'Koordinat belum tersedia';
}
export const SOURCE_URL='https://cctv.jombangkab.go.id/v2/';
