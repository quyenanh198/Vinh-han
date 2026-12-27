// Gameplay owns elapsed time. Render frames may repeat or skip simulation steps.
export const CAST_RELEASE = .42;

export function sampleCast(action,cast) {
  const length=action.getClip().duration;
  const progress=cast.d>0?Math.max(0,Math.min(1,cast.t/cast.d)):1;
  // Freeze the clip clock only. The mixer still evaluates blending and other actions.
  action.paused=true;
  action.time=length*progress;
}
