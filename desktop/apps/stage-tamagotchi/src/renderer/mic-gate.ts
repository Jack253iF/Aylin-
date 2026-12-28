// 16 kHz mono. Preserve the onset, wait for a short pause and bound each utterance.
export function gate() {
  let chunks:Int16Array[]=[]
  let samples=0, voiced=0, quiet=0
  return (input:Float32Array,threshold:number)=>{
    const pcm=new Int16Array(input.length)
    let power=0
    for(let i=0;i<input.length;i++){
      pcm[i]=Math.round(Math.max(-1,Math.min(1,input[i]))*32767)
      power+=input[i]*input[i]
    }
    const level=Math.sqrt(power/input.length)
    chunks.push(pcm)
    samples+=input.length
    if(level>threshold){voiced+=input.length;quiet=0}
    else quiet+=input.length
    if(voiced<2400&&quiet>=3200){
      while(samples>3200)samples-=chunks.shift()!.length
      voiced=0
    }
    let audio:Int16Array|undefined
    if(samples>=448000||(voiced>=2400&&quiet>=8000)){
      if(voiced>=2400){
        audio=new Int16Array(samples)
        let offset=0
        for(const chunk of chunks){audio.set(chunk,offset);offset+=chunk.length}
      }
      chunks=[];samples=voiced=quiet=0
    }
    return {level,audio}
  }
}

// Four consecutive blocks (~256 ms). Copy WebAudio buffers before reuse.
export function interruption(){
  let frames:Float32Array[]=[]
  const reset=()=>{frames=[]}
  return Object.assign((input:Float32Array,threshold:number)=>{
    let power=0
    for(const sample of input)power+=sample*sample
    if(power/input.length<(threshold*1.65)**2){reset();return}
    frames.push(input.slice())
    if(frames.length<4)return
    const onset=frames
    reset()
    return onset
  },{reset})
}
