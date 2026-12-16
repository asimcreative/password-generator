/**
 * A deterministic random source for tests. It hands out the given 32-bit
 * values in order and records how many were read.
 *
 * @param {number[]} values
 */
export function sequenceSource(values) {
  let index = 0;
  return {
    get reads() {
      return index;
    },
    /** @param {Uint32Array} array */
    getRandomValues(array) {
      for (let i = 0; i < array.length; i += 1) {
        if (index >= values.length) throw new Error('sequenceSource ran out of values');
        array[i] = values[index] >>> 0;
        index += 1;
      }
      return array;
    },
  };
}

/**
 * Pearson chi-square statistic for observed counts against a uniform
 * expectation.
 *
 * @param {number[]} counts
 */
export function chiSquare(counts) {
  const total = counts.reduce((sum, c) => sum + c, 0);
  const expected = total / counts.length;
  return counts.reduce((sum, c) => sum + ((c - expected) ** 2) / expected, 0);
}
