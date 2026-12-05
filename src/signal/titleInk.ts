import { useEffect, type RefObject } from "react";

export function useTitleInk(section:RefObject<HTMLElement|null>,filter:RefObject<SVGFEDisplacementMapElement|null>,enabled:boolean){
  useEffect(()=>{
    const root=section.current,warp=filter.current;
    if(!enabled||!root||!warp||!window.matchMedia("(hover: hover) and (pointer: fine)").matches)return;
    let active:HTMLElement|null=null,frame=0,amount=0,kick=0,last:{x:number;y:number}|null=null;
    let letters:{element:HTMLElement;x:number;y:number}[]=[];
    let point={x:0,y:0};
    const cleanup=()=>{
      if(active)active.removeAttribute("data-inking");
      letters.forEach(({element})=>element.style.removeProperty("transform"));
      letters=[];active=null;
    };
    const tick=()=>{
      frame=0;
      amount+=(kick-amount)*.28;kick*=.84;
      warp.setAttribute("scale",amount.toFixed(2));
      for(const {element,x,y} of letters){
        const dx=x-point.x,dy=y-point.y;
        const pull=Math.exp(-(dx*dx+dy*dy)/3200)*amount/12;
        element.style.transform=`translate(${dx*.09*pull}px,${Math.sin(dx*.105)*3.4*pull+dy*.12*pull}px)`;
      }
      if(amount>.20||kick>.16)frame=requestAnimationFrame(tick);
      else{warp.setAttribute("scale","0");cleanup();}
    };
    const move=(e:PointerEvent)=>{
      if(e.pointerType==="touch")return;
      const target=(e.target as HTMLElement).closest<HTMLElement>("[data-ink]");
      point={x:e.clientX,y:e.clientY};
      if(target!==active){
        cleanup();
        active=target;
        if(!target)return;
        // Capture glyph centers once, then read pointer movement without layout queries.
        letters=Array.from(target.querySelectorAll<HTMLElement>(":scope > span")).map(element=>{
          const rect=element.getBoundingClientRect();
          return {element,x:rect.x+rect.width/2,y:rect.y+rect.height/2};
        });
        target.setAttribute("data-inking","");
        kick=8;last=null;
      }
      if(target){
        const speed=last?Math.hypot(point.x-last.x,point.y-last.y):0;
        kick=Math.max(kick,Math.min(20,6+speed*.66));
        if(!frame)frame=requestAnimationFrame(tick);
      }
      last=point;
    };
    const leave=()=>{kick=0;last=null;};
    root.addEventListener("pointermove",move);root.addEventListener("pointerleave",leave);
    return ()=>{root.removeEventListener("pointermove",move);root.removeEventListener("pointerleave",leave);cancelAnimationFrame(frame);warp.setAttribute("scale","0");cleanup();};
  },[section,filter,enabled]);
}
