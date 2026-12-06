export function gaitStep(phase:number,contact:number,stride:number,clearance:number){
  if(phase<contact)return {z:stride*(.5-phase/contact),lift:0,roll:0};
  const t=(phase-contact)/(1-contact);
  const easing=t*t*(3-2*t);
  // Match the planted foot’s backward speed at both seams of the swing.
  const tangent=-(1-contact)/contact;
  const returnCurve=easing+tangent*t*(1-t)*(1-2*t);
  const arch=Math.sin(Math.PI*t)**2;
  return {z:stride*(returnCurve-.5),lift:clearance*arch,roll:Math.sin(2*Math.PI*t)*arch};
}
