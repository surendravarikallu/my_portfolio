/** Which steps a value passed on its way up since the last look. Going back down only resets it. */
export function createCrossings(steps: readonly number[]) {
  let passed = -1;
  return (value: number, onPass?: (index: number) => void) => {
    let now = 0;
    while (now < steps.length && value >= steps[now]) now++;
    // The first look only takes note, so arriving halfway does not set everything off at once.
    if (passed >= 0) for (let i = passed; i < now; i++) onPass?.(i);
    passed = now;
  };
}
