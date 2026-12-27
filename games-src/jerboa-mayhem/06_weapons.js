// ===== 50 سلاحًا ومهارة: البيانات (المجسمات في 06b و06b2، والسلوك في 08c) =====
// ammo: العدد المبدئي، و-1 بلا حد. base: متاح دائمًا في الكلاسيكي. free: لا ينهي الدور. vel: قوة الرمية. rare: ندرته في الصناديق
const WEAPONS = [
  { id: 'rocket', name: 'قاذف الصواريخ', cat: 'قذائف', ammo: -1, base: 1, kind: 'charge', p: 'rocket', desc: 'صاروخ كلاسيكي ينفجر عند الارتطام ويتأثر بالريح.' },
  { id: 'pot', name: 'القنبلة اليدوية', cat: 'قذائف', ammo: -1, base: 1, kind: 'charge', fuse: 1, p: 'pot', desc: 'ترتد وتنفجر بمؤقت من 1 إلى 5 ثوانٍ.' },
  { id: 'pome', name: 'الرمّانة المتفجرة', cat: 'قذائف', ammo: 4, kind: 'charge', fuse: 1, p: 'pome', desc: 'تنفجر وتنثر ست حبات متفجرة حولها.' },
  { id: 'spice', name: 'هاون البالونات', cat: 'قذائف', ammo: 4, kind: 'charge', p: 'spice', desc: 'قذيفة تنفجر ثم تقفز منها خمسة بالونات طلاء.' },
  { id: 'triple', name: 'الصاروخ الثلاثي', cat: 'قذائف', ammo: 3, kind: 'charge', p: 'triple', desc: 'ينشطر إلى ثلاثة عند أعلى نقطة، أو بضغطة إطلاق أثناء طيرانه.' },
  { id: 'guided', name: 'الصاروخ الموجّه', cat: 'قذائف', ammo: 2, kind: 'gun', shots: 1, p: 'guided', steer: 1, desc: 'قُده بالأسهم أو الفأرة حتى يصيب هدفه.' },
  { id: 'ball', name: 'الكرة المطاطية', cat: 'قذائف', ammo: 3, kind: 'charge', p: 'ball', desc: 'ترتد بقوة عن كل شيء وتنفجر عند أول جندي تلمسه.' },
  { id: 'sticky', name: 'القنبلة اللاصقة', cat: 'قذائف', ammo: 3, kind: 'charge', p: 'sticky', desc: 'تلتصق بالجدار أو بالخصم ثم تنفجر.' },
  { id: 'bowl', name: 'كرة البولينج', cat: 'قذائف', ammo: 3, kind: 'charge', vel: .75, p: 'bowl', desc: 'تتدحرج مع الأرض وتطيّر كل من في طريقها.' },
  { id: 'driller', name: 'الصاروخ الحفّار', cat: 'قذائف', ammo: 2, kind: 'charge', p: 'driller', desc: 'يحفر نفقًا داخل الأرض والجدران ثم ينفجر.' },
  { id: 'falcon', name: 'النسر الموجّه', cat: 'قذائف', ammo: 2, kind: 'target', p: 'falcon', desc: 'انقر على هدف فينقض النسر عليه متفاديًا العوائق.' },
  { id: 'clay', name: 'قنبلة الطين', cat: 'قذائف', ammo: 3, kind: 'charge', p: 'clay', desc: 'تبني كتلة تراب عند سقوطها: سد طريقًا أو احبس خصمًا.' },
  { id: 'nuke', name: 'القنبلة العملاقة', cat: 'قذائف', ammo: 1, rare: 1, kind: 'charge', vel: .85, p: 'nuke', cd: 1.6, desc: 'أكبر انفجار في اللعبة. ابتعد قدر ما تستطيع.' },

  { id: 'shotgun', name: 'بندقية الصيد', cat: 'أسلحة نارية', ammo: -1, base: 1, kind: 'gun', shots: 2, desc: 'طلقتان قويتان في الدور الواحد.' },
  { id: 'gatling', name: 'الرشّاش الدوّار', cat: 'أسلحة نارية', ammo: 4, kind: 'gun', shots: 1, range: 900, desc: 'وابل من 16 طلقة يدفع الخصم للخلف.' },
  { id: 'sniper', name: 'بندقية القنص', cat: 'أسلحة نارية', ammo: 2, kind: 'gun', shots: 1, range: 2600, desc: 'طلقة دقيقة بعيدة المدى بمنظار ليزر.' },
  { id: 'laser', name: 'مدفع الليزر', cat: 'أسلحة نارية', ammo: 1, rare: 1, kind: 'gun', shots: 1, range: 1500, pierce: 1, desc: 'شعاع يخترق الجدران والأرض وكل من يقف في طريقه.' },
  { id: 'bow', name: 'القوس', cat: 'أسلحة نارية', ammo: -1, base: 1, kind: 'charge', vel: 1.15, p: 'arrow', desc: 'سهمان في الدور. السهم العالق في الجدار يصلح درجة تقف عليها.' },
  { id: 'flamer', name: 'قاذف اللهب', cat: 'أسلحة نارية', ammo: 2, kind: 'gun', shots: 1, range: 330, desc: 'سيل من النار يحرق كل ما أمامك.' },

  { id: 'lantern', name: 'الصلصة الحارّة', cat: 'متفجرات', ammo: 3, kind: 'charge', p: 'lantern', desc: 'زجاجة تنكسر وتنشر لهبًا يحرق كل من يلمسه.' },
  { id: 'frost', name: 'قنبلة الصقيع', cat: 'متفجرات', ammo: 2, kind: 'charge', fuse: 1, p: 'frost', desc: 'تجمّد كل من حولها فيخسر دوره القادم.' },
  { id: 'vortex', name: 'الثقب الأسود', cat: 'متفجرات', ammo: 1, rare: 1, kind: 'charge', fuse: 1, p: 'vortex', cd: 1, desc: 'يفتح دوّامة تسحب الجميع ثم تنفجر.' },
  { id: 'poison', name: 'قنبلة الغاز', cat: 'متفجرات', ammo: 2, kind: 'charge', fuse: 1, p: 'poison', desc: 'سحابة خضراء. من يدخلها يفقد 5 نقاط كل دور حتى يُعالج.' },
  { id: 'blast', name: 'قنبلة الهواء', cat: 'متفجرات', ammo: 3, kind: 'charge', p: 'blast', desc: 'ضرر قليل ودفعة هائلة. مثالية لمن يقف على الحافة.' },
  { id: 'bees', name: 'خلية النحل', cat: 'متفجرات', ammo: 2, kind: 'charge', p: 'bees', desc: 'تنكسر فتخرج منها ثماني نحلات تطارد الخصوم.' },
  { id: 'works', name: 'صندوق المفرقعات', cat: 'متفجرات', ammo: 1, rare: 1, kind: 'place', p: 'works', desc: 'ضعه واهرب! انفجار هائل بعد 5 ثوانٍ.' },
  { id: 'mine', name: 'لغم الصبّار', cat: 'متفجرات', ammo: 3, kind: 'place', p: 'mine', desc: 'يستشعر الاقتراب وينفجر بعد لحظة.' },
  { id: 'scarab', name: 'الدعسوقة المتفجرة', cat: 'متفجرات', ammo: 2, kind: 'place', p: 'scarab', desc: 'تركض وتتسلق، اضغط إطلاق لتفجيرها.' },

  { id: 'balloons', name: 'غارة المناطيد', cat: 'من السماء', ammo: 1, rare: 1, kind: 'target', sky: 120, cd: 1.2, desc: 'ستة مناطيد تُسقط القنابل فوق الهدف.' },
  { id: 'bolt', name: 'الصاعقة', cat: 'من السماء', ammo: 2, kind: 'target', sky: 16, desc: 'برق يضرب أول سطح تحت الغيمة ويتسلسل.' },
  { id: 'piano', name: 'البيانو الساقط', cat: 'من السماء', ammo: 1, rare: 1, kind: 'target', sky: 34, cd: 1, desc: 'يسقط من السماء ويهشّم الأرض ثلاث مرات.' },
  { id: 'meteor', name: 'وابل الشهب', cat: 'من السماء', ammo: 1, rare: 1, kind: 'target', sky: 170, cd: 1.2, desc: 'عشرة شهب مشتعلة تهطل على المنطقة.' },
  { id: 'quake', name: 'الزلزال', cat: 'من السماء', ammo: 1, rare: 1, kind: 'util', cd: 1.6, desc: 'يهز الخريطة كلها ويقذف كل واقف على الأرض.' },
  { id: 'tornado', name: 'الإعصار', cat: 'من السماء', ammo: 2, kind: 'place', p: 'twister', desc: 'يمشي أمامك ويرفع من يصادفه ثم يرميه بعيدًا.' },

  { id: 'boomer', name: 'المرتدّة', cat: 'قتال', ammo: 3, kind: 'charge', vel: .85, p: 'boomer', desc: 'تطير وتعود، وقد تضرب ذهابًا وإيابًا.' },
  { id: 'mallet', name: 'المطرقة الخشبية', cat: 'قتال', ammo: -1, base: 1, kind: 'melee', desc: 'ضربة قريبة تطيّر الخصم باتجاه التصويب.' },
  { id: 'whirl', name: 'ركلة الزوبعة', cat: 'قتال', ammo: 2, kind: 'melee', desc: 'اندفاع خاطف يحفر ويضرب كل من في الطريق.' },
  { id: 'katana', name: 'سيف الكاتانا', cat: 'قتال', ammo: 3, kind: 'melee', desc: 'ثلاث ضربات سريعة متتالية، والأخيرة ترمي الخصم.' },
  { id: 'glove', name: 'القفاز الزنبركي', cat: 'قتال', ammo: 3, kind: 'melee', desc: 'لكمة تمتد أمامك وتقذف الخصم بعيدًا جدًا.' },

  { id: 'bridge', name: 'جسر الألواح', cat: 'مهارات', ammo: 3, kind: 'target', free: 1, desc: 'ابنِ جسرًا أو جدارًا. أدره بـ Q و E. لا ينهي الدور.' },
  { id: 'carpet', name: 'جهاز الانتقال', cat: 'مهارات', ammo: 2, kind: 'target', free2: 1, desc: 'انتقل فورًا إلى أي مكان فارغ.' },
  { id: 'swap', name: 'تبديل الأماكن', cat: 'مهارات', ammo: 2, kind: 'target', pick: 1, free: 1, desc: 'انقر على أي جندي لتأخذ مكانه ويأخذ مكانك. لا ينهي الدور.' },
  { id: 'hook', name: 'الخطّاف', cat: 'مهارات', ammo: 3, kind: 'util', aim: 1, free: 1, desc: 'تأرجح بين المباني، 5 رميات. لا ينهي الدور.' },
  { id: 'jet', name: 'حقيبة الطيران', cat: 'مهارات', ammo: 2, kind: 'util', free: 1, desc: 'حلّق بالأسهم حتى ينفد الوقود. لا تنهي الدور.' },
  { id: 'chute', name: 'المظلة', cat: 'مهارات', ammo: 3, kind: 'util', free: 1, desc: 'تفتح وحدها عند السقوط فتهبط بلا ضرر. لا تنهي الدور.' },
  { id: 'digger', name: 'المثقاب', cat: 'مهارات', ammo: 3, kind: 'util', aim: 1, free: 1, desc: 'احفر نفقًا باتجاه التصويب، ووجّهه بالأسهم. لا ينهي الدور.' },
  { id: 'spring', name: 'الترامبولين', cat: 'مهارات', ammo: 3, kind: 'util', free: 1, desc: 'ضعه أمامك ثم امشِ فوقه لتقفز عاليًا. لا ينهي الدور.' },
  { id: 'turret', name: 'المدفع الآلي', cat: 'مهارات', ammo: 1, rare: 1, kind: 'util', desc: 'يحرس مكانه ويطلق على كل خصم يقترب في دوره.' },
  { id: 'heal', name: 'حقيبة الإسعاف', cat: 'مهارات', ammo: 2, kind: 'util', free: 1, desc: 'تعيد 30 نقطة لك و20 لزملائك القريبين وتزيل السم. لا تنهي الدور.' },
  { id: 'shield', name: 'الدرع السحري', cat: 'مهارات', ammo: 2, kind: 'util', free: 1, desc: 'يمتص 60% من الضرر حتى دورك القادم. لا ينهي الدور.' },
];

WEAPONS.push(
 {id:'swift',name:'سهم الريح',cat:'قذائف',model:'rocket',kind:'charge',p:'rocket',vel:1.36,chargeTime:.85,desc:'صاروخ سريع بعيد المدى، يصل لأقصى قوة خلال أقل من ثانية.'},
 {id:'twin',name:'التوأم',cat:'قذائف',model:'spice',kind:'charge',p:'bomb',vel:1,desc:'قذيفتان متباعدتان قليلًا في رمية واحدة.'},
 {id:'fan',name:'مروحة الرصاص',cat:'أسلحة نارية',model:'shotgun',kind:'gun',range:470,shots:1,desc:'خمس طلقات متفرقة بضغطة واحدة، فعالة عن قرب.'},
 {id:'breach',name:'خارق السواتر',cat:'أسلحة نارية',model:'sniper',kind:'gun',range:1750,shots:1,desc:'طلقة مباشرة تفتح فجوة عريضة في الساتر.'},
 {id:'frostpair',name:'صقيع مزدوج',cat:'متفجرات',model:'frost',kind:'charge',p:'frost',fuse:1,desc:'قنبلتا تجميد ترتدان بمؤقتين متعاقبين.'},
 {id:'scatter',name:'بذور الفوضى',cat:'متفجرات',model:'pome',kind:'charge',p:'seed',desc:'ثلاث بذور متفجرة تتوزع على قوس واسع.'},
 {id:'skyline',name:'خط القصف',cat:'من السماء',model:'meteor',kind:'target',sky:110,desc:'حدّد مركز صف من خمس قنابل تسقط عموديًا.'},
 {id:'skydrill',name:'مثقاب السماء',cat:'من السماء',model:'driller',kind:'target',sky:24,desc:'اختر نقطة لإسقاط مثقاب يخترق السطح من أعلى.'},
 {id:'ram',name:'كبش الصخر',cat:'قتال',model:'mallet',kind:'melee',desc:'ضربة أمامية تكسر الساتر وتدفع الخصوم.'},
 {id:'upper',name:'القبضة الصاعدة',cat:'قتال',model:'glove',kind:'melee',desc:'لكمة قريبة تقذف الخصم عاليًا.'},
 {id:'rescue',name:'نداء الإنقاذ',cat:'مهارات',model:'heal',kind:'util',free:1,desc:'يعيد 12 نقطة لكل عضو حي في فريقك ويزيل التسمم.'},
 {id:'guard',name:'حماية الرفاق',cat:'مهارات',model:'shield',kind:'util',free:1,desc:'يمنحك درعًا ويحمي الحلفاء ضمن 100 بكسل.'}
);
// العتاد الكلاسيكي: n عدد البداية، و rd الجولات التي تسبق فتح السلاح
const STOCK = { pome: [2, 0], spice: [2, 0], triple: [2, 0], ball: [2, 0], sticky: [2, 0], bowl: [2, 0], clay: [3, 0], gatling: [2, 0], sniper: [1, 0], lantern: [2, 0], mine: [2, 0], poison: [1, 0], blast: [2, 0], scarab: [1, 0], boomer: [3, 0], katana: [2, 0], glove: [2, 0], whirl: [2, 0], bolt: [1, 0], bridge: [3, 0], carpet: [2, 0], hook: [3, 0], chute: [2, 0], digger: [2, 0], spring: [2, 0], heal: [1, 0], shield: [1, 0], guided: [1, 1], driller: [2, 1], falcon: [1, 1], flamer: [1, 1], frost: [1, 1], bees: [1, 1], tornado: [1, 1], swap: [1, 1], jet: [1, 1], turret: [1, 1], nuke: [1, 3], laser: [1, 3], vortex: [1, 3], works: [1, 3], balloons: [1, 3], piano: [1, 3], meteor: [1, 3], quake: [1, 3] };
for(const w of WEAPONS)if(w.model){w.ammo=['guard','rescue','skyline','skydrill','frostpair'].includes(w.id)?1:2;STOCK[w.id]=[w.ammo,0]}
WEAPONS.forEach(w => { const s = STOCK[w.id] || [0, 0]; w.n = s[0]; w.rd = s[1]; w.sk = w.cat === 'مهارات'; localize(w, 'name', 'desc', 'cat'); });
const WPN = Object.fromEntries(WEAPONS.map(w => [w.id, w]));
// المقذوفات. bounce ارتداد، fr احتكاك، touch ينفجر عند اللمس، quiet لا تتبعه الكاميرا
const PT = {
  rocket: { r: 5, wind: 1, dmg: 50, rad: 48, kb: 1, trail: 'smoke', orient: 1 },
  pot: { r: 7, bounce: .46, dmg: 52, rad: 50, kb: 1, spin: 1 },
  pome: { r: 7, bounce: .4, dmg: 28, rad: 32, kb: .8, spin: 1, sub: ['seed', 6] },
  seed: { r: 4, dmg: 20, rad: 26, kb: .7, spin: 1, trail: 'spark' },
  spice: { r: 6, wind: .6, dmg: 26, rad: 30, kb: .8, orient: 1, trail: 'smoke', sub: ['pouch', 5] },
  pouch: { r: 4, dmg: 17, rad: 24, kb: .6, spin: 1, trail: 'paint' },
  triple: { r: 5, wind: 1, dmg: 36, rad: 38, kb: .9, trail: 'smoke', orient: 1 },
  tri: { r: 4, wind: .6, dmg: 30, rad: 34, kb: .8, trail: 'smoke', orient: 1 },
  guided: { r: 5, dmg: 46, rad: 44, kb: 1, orient: 1, trail: 'smoke', life: 7, nograv: 1 },
  ball: { r: 7, bounce: .93, fr: .03, dmg: 46, rad: 46, kb: 1.15, spin: 1, touch: 1, fuseT: 5 },
  sticky: { r: 6, wind: .2, dmg: 52, rad: 46, kb: 1, spin: 1, own: 1 },
  bowl: { r: 9, dmg: 0, rad: 0, roll: 1 },
  clay: { r: 7, wind: .3, dmg: 10, rad: 38, kb: .3, spin: 1 },
  nuke: { r: 10, wind: .3, dmg: 95, rad: 132, kb: 1.6, orient: 1, trail: 'smoke' },
  arrow: { r: 3, wind: .15, dmg: 38, rad: 0, orient: 1 },
  falcon: { r: 6, dmg: 46, rad: 42, kb: 1, orient: 2, life: 9, nograv: 1 },
  driller: { r: 5, wind: .5, dmg: 46, rad: 42, kb: 1, orient: 1, trail: 'smoke' },
  lantern: { r: 6, wind: .4, dmg: 14, rad: 22, kb: .4, spin: 1, trail: 'spark', fire: 26 },
  frost: { r: 7, bounce: .42, dmg: 8, rad: 84, kb: .1, spin: 1, frost: 1 },
  vortex: { r: 7, bounce: .35, dmg: 36, rad: 44, kb: 1.1, spin: 1 },
  poison: { r: 7, bounce: .35, dmg: 8, rad: 18, kb: .3, spin: 1 },
  blast: { r: 6, wind: .2, dmg: 6, rad: 14, kb: 0, spin: 1 },
  bees: { r: 7, wind: .2, dmg: 6, rad: 16, kb: .3, spin: 1 },
  bee: { r: 4, dmg: 6, rad: 0, life: 5.5, nograv: 1 },
  works: { r: 9, bounce: .1, dmg: 78, rad: 82, kb: 1.35, fuseT: 5, party: 1 },
  mine: { r: 7, bounce: .2, dmg: 46, rad: 44, kb: 1.1 },
  scarab: { r: 8, dmg: 48, rad: 48, kb: 1.05, fuseT: 9 },
  twister: { r: 8, dmg: 12, rad: 0, life: 4.2 },
  bomb: { r: 5, wind: .3, dmg: 30, rad: 34, kb: .8, orient: 1, quiet: 1 },
  piano: { r: 20, dmg: 56, rad: 54, kb: 1.2 },
  meteor: { r: 7, dmg: 20, rad: 30, kb: .7, orient: 1, trail: 'fire', quiet: 1 },
  boomer: { r: 6, nograv: 1, life: 4, dmg: 0, rad: 0 }
};
