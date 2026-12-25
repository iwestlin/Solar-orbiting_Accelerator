// Lossless P6 -> RGB8 PNG encoder. No optical or compositing operations.
const fs=require('fs'),z=require('zlib');
const src=fs.readFileSync(process.argv[2]),match=src.toString('ascii',0,64).match(/^P6\n(\d+) (\d+)\n255\n/);
const [w,h]=match.slice(1).map(Number),start=match[0].length;
if(src.length!==start+3*w*h)throw Error('truncated');
const row=w*3,raw=Buffer.alloc((row+1)*h);
for(let y=0;y<h;y++)src.copy(raw,y*(row+1)+1,start+y*row,start+(y+1)*row);
function u32(a){const b=Buffer.alloc(4);b.writeUInt32BE(a>>>0);return b}
const tab=Array.from({length:256},(_,a)=>{for(let n=0;n<8;n++)a=a&1?(a>>>1)^0xedb88320:a>>>1;return a});
function chunk(name,data){const b=Buffer.concat([Buffer.from(name),data]);let crc=-1;for(const x of b)crc=tab[(x^crc)&255]^(crc>>>8);return Buffer.concat([u32(data.length),b,u32(crc^-1)])}
const head=Buffer.concat([u32(w),u32(h),Buffer.from([8,2,0,0,0])]);
fs.writeFileSync(process.argv[3],Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',head),chunk('IDAT',z.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]));
