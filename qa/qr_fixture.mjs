// Feed exact production rasterization to an independent QR decoder.
import { encodeQR, paintQR } from '../NEXORA_QR/encode.js';
const [text,level,rawSize]=process.argv.slice(2);
const size=Number(rawSize),pixels=Buffer.alloc(size*size);
const ctx={fillStyle:'#fff',fillRect(x,y,w,h){
  for(let row=y;row<y+h;row++)pixels.fill(this.fillStyle==='#fff'?255:0,row*size+x,row*size+x+w);
}};
paintQR({getContext:()=>ctx},encodeQR(text,level),size);
process.stdout.write(pixels);
