// The same run of chances every time, so a test of something left to chance can be repeated.
export function chances(seed = 7) {
  let last = seed;
  return () => {
    last = (last * 16807) % 2147483647;
    return last / 2147483647;
  };
}
