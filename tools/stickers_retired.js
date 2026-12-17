'use strict';
/* Ids that newer drawings replaced. They are hidden from the picker (RETIRED in gen_stickers.js) but must keep rendering
   for saved projects, so each borrows the art that superseded it, fitted to the old proportions. Run after every other module. */
module.exports = function (A) {
  const { seed, add, reuse, f } = A;
  const S = A.S;
  seed(901);
  add('juniper', 'Juniper sprig', 'Winter', 400, 360, reuse('juniper-sprig-v', 400, 360));
  add('pinecone', 'Pinecone', 'Winter', 300, 360, reuse('spruce-cone', 300, 360));
  add('holly', 'Holly', 'Holidays', 380, 330, reuse('holly-v', 380, 330));
  add('bee', 'Bee', 'Summer', 260, 200, reuse('honeybee-v', 260, 200));
  seed(902);
  (() => {
    const trail = [[60, 196], [120, 130], [170, 226], [230, 152], [300, 110], [352, 126]];
    const q = S.sampleCR(trail, false, 12), segs = [];
    for (let i = 2; i + 3 < q.length; i += 5) segs.push([q[i], q[i + 2], 0]);
    const small = (x, y, k, rot) => `<g transform="translate(${x},${y}) rotate(${rot}) scale(${k}) translate(-150,-130)">${reuse('honeybee-v', 300, 260, 1)}</g>`;
    add('bees', 'Bees with trail', 'Summer', 420, 240, S.hairs(segs, { w: 1, a: 0.6 }) + small(92, 112, 0.42, -70) + small(336, 82, 0.34, 80));
  })();
  add('butterfly', 'Butterfly', 'Summer', 400, 320, reuse('bfly-arctic-blue', 400, 320));
  add('eggs', 'Speckled eggs', 'Spring', 320, 280, reuse('eggs-v', 320, 280));
  add('forget-me-nots', 'Forget-me-nots', 'Summer', 400, 340, reuse('forget-me-not-v', 400, 340));
  add('fireweed', 'Fireweed', 'Summer', 320, 440, reuse('fireweed-v', 320, 440));
  void f;
};
