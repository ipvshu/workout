// Telegram workout bot — Cloudflare Worker + Durable Object (one per chat).
// Secret needed: BOT_TOKEN. After deploy open https://<worker>/setup once.

const TZ = 'Europe/Berlin';
const MW = s => 'https://musclewiki.com/exercise/' + s;

const W = {
  p1: { t: "№1 · Низ · знакомство со штангой", ex: [
    ['📏 Замеры: талия, бёдра, грудь, рука, бедро', 1, '5 мин', '—', 0, null],
    ['🔥 Разминка: дорожка 5 мин (уклон 8%, 5 км/ч), суставная, 2 разминочных подхода к первому упражнению', 1, '8 мин', '—', 0, null],
    ["Присед со штангой в раме",4,"6–8","50–60",150,"barbell-high-bar-squat"],
    ["Жим ногами сидя (стопы ниже)",3,"10–12","90–110",120,"machine-leg-press"],
    ["Разгибание ног в тренажёре",3,"12–15","35",60,"machine-leg-extension"],
    ["Румынская тяга с гантелями",3,"10","2×24–28",90,"dumbbell-romanian-deadlift"],
    ["Отведение ног в тренажёре",2,"15","45",60,"machine-hip-abduction"],
    ["Планка на локтях",3,"40 с","—",45,"forearm-plank"]],
    cardio: "Лестница 10 мин в ровном темпе — так, чтобы мог говорить." },
  p2: { t: "№2 · Верх · жим лёжа 5×5", ex: [
    ['🔥 Разминка: дорожка 5 мин (уклон 8%, 5 км/ч), суставная, 2 разминочных подхода к первому упражнению', 1, '8 мин', '—', 0, null],
    ["Жим штанги лёжа",5,"5","60–70",180,"barbell-bench-press"],
    ["Тяга верхнего блока широким хватом",4,"8–10","60",120,"machine-pulldown"],
    ["Жим гантелей сидя над головой",3,"8–10","2×18–22",90,"dumbbell-seated-overhead-press"],
    ["Тяга нижнего блока узким хватом",3,"10–12","55",90,"machine-seated-cable-row"],
    ["5a Сгибание рук на блоке",3,"10–12","20–25",0,"cable-bar-curl"],
    ["5b Разгибание рук на блоке (канат)",3,"12","20–25",75,"cable-rope-pushdown"]],
    cardio: "Велотренажёр 15 мин ровно, пульс 120–135." },
  p3: { t: "№3 · Низ · задняя поверхность", ex: [
    ['🔥 Разминка: дорожка 5 мин (уклон 8%, 5 км/ч), суставная, 2 разминочных подхода к первому упражнению', 1, '8 мин', '—', 0, null],
    ["Румынская тяга со штангой",4,"8","60–70",150,"barbell-romanian-deadlift"],
    ["Жим ногами сидя (стопы выше и шире)",3,"12","90–110",120,"machine-leg-press"],
    ["Выпады назад с гантелями",3,"8 / нога","2×14–16",90,"dumbbell-reverse-lunge"],
    ["Гиперэкстензия",3,"12–15","—",60,"machine-back-extension"],
    ["Сведение ног в тренажёре",2,"15","45",60,"machine-hip-adduction"],
    ["Броски медбола в пол",3,"10","6–10",45,"slam"]],
    cardio: "Эллипс 15 мин ровно, пульс 120–135." },
  p4: { t: "№4 · Верх · объём и спина", ex: [
    ['📏 Замеры: талия, бёдра, грудь, рука, бедро', 1, '5 мин', '—', 0, null],
    ['🔥 Разминка: дорожка 5 мин (уклон 8%, 5 км/ч), суставная, 2 разминочных подхода к первому упражнению', 1, '8 мин', '—', 0, null],
    ["Жим штанги лёжа — объём",4,"8","50–55",150,"barbell-bench-press"],
    ["Тяга гантели одной рукой в наклоне",3,"10 / рука","26–30",90,"dumbbell-row-unilateral"],
    ["Жим вверх в тренажёре",3,"10–12","30–40",90,"dumbbell-seated-overhead-press"],
    ["Сведение в тренажёре (бабочка)",3,"12","27,5",60,"machine-pec-fly"],
    ["Тяга каната к лицу",3,"15","15–20",60,"band-face-pull"],
    ["Махи гантелями в стороны",3,"12–15","2×10–12",45,"dumbbell-lateral-raise"]],
    cardio: "Лестница 8 мин: 4 × (1 мин быстрее + 1 мин спокойно)." },
  p5: { t: "№5 · Низ · сила в приседе", ex: [
    ['🔥 Разминка: дорожка 5 мин (уклон 8%, 5 км/ч), суставная, 2 разминочных подхода к первому упражнению', 1, '8 мин', '—', 0, null],
    ["Присед со штангой в раме",4,"5–6","55–65",180,"barbell-high-bar-squat"],
    ["Сгибание ног сидя",3,"12","40",75,"machine-seated-leg-curl"],
    ["Жим ногами сидя (стопы ниже)",3,"10","100–120",120,"machine-leg-press"],
    ["Румынская тяга с гантелями",3,"10","2×26–28",90,"dumbbell-romanian-deadlift"],
    ["Махи гирей",3,"15","16–20",60,"kettlebell-swing"],
    ["Разгибание ног в тренажёре",2,"15","35",60,"machine-leg-extension"]],
    cardio: "Дорожка 12 мин в горку: уклон 8–10%, 5 км/ч." },
  p6: { t: "№6 · Верх · жим лёжа и наклонный", ex: [
    ['🔥 Разминка: дорожка 5 мин (уклон 8%, 5 км/ч), суставная, 2 разминочных подхода к первому упражнению', 1, '8 мин', '—', 0, null],
    ["Жим штанги лёжа",5,"5","62,5–72,5",180,"barbell-bench-press"],
    ["Тяга верхнего блока обратным хватом",4,"8–10","55–57,5",120,"underhand-pulldown"],
    ["Жим гантелей на наклонной 30°",3,"8–10","2×24–28",90,"dumbbell-incline-bench-press"],
    ["Тяга нижнего блока узким хватом",3,"10–12","55–57,5",90,"machine-seated-cable-row"],
    ["Махи гантелями в стороны",3,"12–15","2×10–12",45,"dumbbell-lateral-raise"],
    ["Разгибание с канатом из-за головы",3,"12","15–20",60,"cable-rope-overhead-tricep-extension"]],
    cardio: "Велотренажёр 15 мин ровно, пульс 120–135." },
  p7: { t: "№7 · Низ · ягодицы", ex: [
    ['🔥 Разминка: дорожка 5 мин (уклон 8%, 5 км/ч), суставная, 2 разминочных подхода к первому упражнению', 1, '8 мин', '—', 0, null],
    ["Румынская тяга со штангой",4,"8","65–75",150,"barbell-romanian-deadlift"],
    ["Ягодичный мост со штангой",3,"10–12","60–80",90,"barbell-hip-thrust"],
    ["Выпады назад с гантелями",3,"8 / нога","2×16–18",90,"dumbbell-reverse-lunge"],
    ["Отведение ног в тренажёре",2,"15","45–50",60,"machine-hip-abduction"],
    ["Гиперэкстензия",3,"12–15","—",60,"machine-back-extension"],
    ["Планка на локтях",3,"45 с","—",45,"forearm-plank"]],
    cardio: "Эллипс 15 мин ровно, пульс 120–135." },
  p8: { t: "№8 · Верх · объём и плечи", ex: [
    ['📏 Замеры: талия, бёдра, грудь, рука, бедро', 1, '5 мин', '—', 0, null],
    ['🔥 Разминка: дорожка 5 мин (уклон 8%, 5 км/ч), суставная, 2 разминочных подхода к первому упражнению', 1, '8 мин', '—', 0, null],
    ["Жим штанги лёжа — объём",4,"8","52,5–57,5",150,"barbell-bench-press"],
    ["Тяга гантели одной рукой в наклоне",3,"10 / рука","28–32",90,"dumbbell-row-unilateral"],
    ["Жим от груди в тренажёре",3,"10–12","40–50",90,"machine-chest-press"],
    ["Обратная бабочка",3,"15","10",60,"machine-reverse-fly"],
    ["Тяга каната к лицу",3,"15","15–20",60,"band-face-pull"],
    ["Сгибание рук на блоке",3,"10–12","20–25",60,"cable-bar-curl"]],
    cardio: "Лестница 8 мин: 4 × (1 мин быстрее + 1 мин спокойно)." },
  p9: { t: "№9 · Низ · последняя тяжёлая", ex: [
    ['🔥 Разминка: дорожка 5 мин (уклон 8%, 5 км/ч), суставная, 2 разминочных подхода к первому упражнению', 1, '8 мин', '—', 0, null],
    ["Присед со штангой в раме",4,"5","60–70",180,"barbell-high-bar-squat"],
    ["Жим ногами сидя (стопы выше и шире)",3,"10","100–120",120,"machine-leg-press"],
    ["Румынская тяга с гантелями",3,"10","2×26–30",90,"dumbbell-romanian-deadlift"],
    ["Разгибание ног в тренажёре",3,"12","35–40",60,"machine-leg-extension"],
    ["Сведение ног в тренажёре",2,"15","45–50",60,"machine-hip-adduction"],
    ["Броски медбола в пол",3,"10","6–10",45,"slam"]],
    cardio: "Лестница 10 мин в ровном темпе — так, чтобы мог говорить." },
  p10: { t: "№10 · Верх · 🎯 пиковый жим", ex: [
    ['🔥 Разминка: дорожка 5 мин (уклон 8%, 5 км/ч), суставная, 2 разминочных подхода к первому упражнению', 1, '8 мин', '—', 0, null],
    ["Жим штанги лёжа — пик",3,"3","75–80",240,"barbell-bench-press"],
    ["Тяга верхнего блока широким хватом",3,"8–10","60",120,"machine-pulldown"],
    ["Жим гантелей сидя над головой",2,"10","2×16–18",90,"dumbbell-seated-overhead-press"],
    ["Тяга нижнего блока узким хватом",3,"10–12","55",90,"machine-seated-cable-row"],
    ["5a Сгибание рук на блоке",2,"12","20",0,"cable-bar-curl"],
    ["5b Разгибание рук на блоке (канат)",2,"12","20",60,"cable-rope-pushdown"]],
    cardio: "Велотренажёр 15 мин ровно, пульс 120–135." },
  p11: { t: "№11 · Низ · лёгкая", ex: [
    ['🔥 Разминка: дорожка 5 мин (уклон 8%, 5 км/ч), суставная, 2 разминочных подхода к первому упражнению', 1, '8 мин', '—', 0, null],
    ["Присед со штангой в раме",3,"6","50–60",150,"barbell-high-bar-squat"],
    ["Жим ногами сидя (стопы ниже)",3,"12","90–100",90,"machine-leg-press"],
    ["Румынская тяга с гантелями",3,"10","2×22–24",90,"dumbbell-romanian-deadlift"],
    ["Отведение ног в тренажёре",2,"15","40",60,"machine-hip-abduction"],
    ["Планка на локтях",3,"40 с","—",45,"forearm-plank"]],
    cardio: "Дорожка 12 мин в горку: уклон 8–10%, 5 км/ч." },
  p12: { t: "№12 · Верх · финал", ex: [
    ['📏 Замеры: талия, бёдра, грудь, рука, бедро', 1, '5 мин', '—', 0, null],
    ['🔥 Разминка: дорожка 5 мин (уклон 8%, 5 км/ч), суставная, 2 разминочных подхода к первому упражнению', 1, '8 мин', '—', 0, null],
    ["Жим штанги лёжа — объём",4,"8","50–55",150,"barbell-bench-press"],
    ["Тяга верхнего блока широким хватом",3,"10","55–60",90,"machine-pulldown"],
    ["Жим вверх в тренажёре",3,"10–12","30–35",90,"dumbbell-seated-overhead-press"],
    ["Сведение в тренажёре (бабочка)",3,"12","25–27,5",60,"machine-pec-fly"],
    ["Махи гантелями в стороны",3,"12–15","2×10",45,"dumbbell-lateral-raise"],
    ["Тяга каната к лицу",3,"15","15",60,"band-face-pull"]],
    cardio: "Лестница 8 мин: 4 × (1 мин быстрее + 1 мин спокойно)." }
};

// Замены (как в мини-приложении): [название, вес, видео, повторы?]
const ALT = {"p1":[null,null,[["Гоблет-присед","32–36","dumbbell-goblet-squat","8–10"],["Жим ногами сидя","100–120","machine-leg-press","10"]],[["Гоблет-присед","32–36","dumbbell-goblet-squat","10"]],[["Гоблет-присед","28–32","dumbbell-goblet-squat","12"]],[["Сгибание ног сидя","40","machine-seated-leg-curl","12"]],[["Ягодичный мост со штангой","60","barbell-hip-thrust","10–12"]],[["Броски медбола в пол","6–10","slam","10"]]],"p2":[null,[["Жим гантелей лёжа","2×26–30","dumbbell-bench-press"],["Жим от груди в тренажёре","40–50","machine-chest-press","10"]],[["Тяга верхнего блока обратным хватом","55–57,5","underhand-pulldown"]],[["Жим вверх в тренажёре","30–40","dumbbell-seated-overhead-press","10–12"]],[["Тяга гантели одной рукой в наклоне","26–30","dumbbell-row-unilateral","10 / рука"]],[["Подъём гантелей на бицепс стоя","2×12–14","dumbbell-curl"]],[["Разгибание с канатом из-за головы","15–20","cable-rope-overhead-tricep-extension"]]],"p3":[null,[["Румынская тяга с гантелями","2×26–30","dumbbell-romanian-deadlift"]],[["Ягодичный мост со штангой","60–80","barbell-hip-thrust","10–12"]],[["Гоблет-присед","28–32","dumbbell-goblet-squat","10"],["Сплит-присед с опорой","16–20","dumbbell-assisted-bulgarian-split-squat","10 / нога"]],[["Сгибание ног сидя","40","machine-seated-leg-curl","12"]],[["Плие-присед с гантелью","30–34","dumbbell-sumo-squat","12"]],[["Махи гирей","16–20","kettlebell-swing","15"]]],"p4":[null,null,[["Жим штанги на наклонной скамье","40–50","barbell-incline-bench-press","8"],["Жим гантелей на наклонной 30°","2×24–28","dumbbell-incline-bench-press"]],[["Тяга нижнего блока узким хватом","55","machine-seated-cable-row","12"]],[["Жим гантелей сидя над головой","2×16–20","dumbbell-seated-overhead-press"]],[["Разводка гантелей на наклонной","2×18–20","dumbbell-incline-chest-fly"]],[["Обратная бабочка","10","machine-reverse-fly","15"]],[["Махи гантелями в наклоне","2×12–14","dumbbell-rear-delt-fly"]]],"p5":[null,[["Гоблет-присед","32–36","dumbbell-goblet-squat","8–10"],["Жим ногами сидя","100–120","machine-leg-press","10"]],[["Румынская тяга с гантелями","2×20–24","dumbbell-romanian-deadlift","12"]],[["Гоблет-присед","32–36","dumbbell-goblet-squat","10"]],[["Сгибание ног сидя","40","machine-seated-leg-curl","12"]],[["Броски медбола в пол","6–10","slam","10"]],[["Гоблет-присед","28–32","dumbbell-goblet-squat","12"]]],"p6":[null,[["Жим гантелей лёжа","2×26–30","dumbbell-bench-press"],["Жим от груди в тренажёре","40–50","machine-chest-press","10"]],[["Тяга верхнего блока широким хватом","60","machine-pulldown"]],[["Жим штанги на наклонной скамье","40–50","barbell-incline-bench-press","8"]],[["Тяга гантели одной рукой в наклоне","26–30","dumbbell-row-unilateral","10 / рука"]],[["Махи гантелями в наклоне","2×12–14","dumbbell-rear-delt-fly"]],[["Разгибание рук на блоке (канат)","20–25","cable-rope-pushdown"]]],"p7":[null,[["Румынская тяга с гантелями","2×26–30","dumbbell-romanian-deadlift"]],[["Жим ногами сидя (стопы выше и шире)","90–110","machine-leg-press","12"]],[["Гоблет-присед","28–32","dumbbell-goblet-squat","10"],["Сплит-присед с опорой","16–20","dumbbell-assisted-bulgarian-split-squat","10 / нога"]],[["Ягодичный мост со штангой","60","barbell-hip-thrust","10–12"]],[["Сгибание ног сидя","40","machine-seated-leg-curl","12"]],[["Броски медбола в пол","6–10","slam","10"]]],"p8":[null,null,[["Жим штанги на наклонной скамье","40–50","barbell-incline-bench-press","8"],["Жим гантелей на наклонной 30°","2×24–28","dumbbell-incline-bench-press"]],[["Тяга нижнего блока узким хватом","55","machine-seated-cable-row","12"]],[["Жим гантелей лёжа","2×26–30","dumbbell-bench-press"]],[["Махи гантелями в наклоне","2×12–14","dumbbell-rear-delt-fly"]],[["Обратная бабочка","10","machine-reverse-fly","15"]],[["Подъём гантелей на бицепс стоя","2×12–14","dumbbell-curl"]]],"p9":[null,[["Гоблет-присед","32–36","dumbbell-goblet-squat","8–10"],["Жим ногами сидя","100–120","machine-leg-press","10"]],[["Ягодичный мост со штангой","60–80","barbell-hip-thrust","10–12"]],[["Сгибание ног сидя","40","machine-seated-leg-curl","12"]],[["Гоблет-присед","28–32","dumbbell-goblet-squat","12"]],[["Плие-присед с гантелью","30–34","dumbbell-sumo-squat","12"]],[["Махи гирей","16–20","kettlebell-swing","15"]]],"p10":[null,[["Жим штанги лёжа","70","barbell-bench-press","5"]],[["Тяга верхнего блока обратным хватом","55–57,5","underhand-pulldown"]],[["Жим вверх в тренажёре","30–40","dumbbell-seated-overhead-press","10–12"]],[["Тяга гантели одной рукой в наклоне","26–30","dumbbell-row-unilateral","10 / рука"]],[["Подъём гантелей на бицепс стоя","2×12–14","dumbbell-curl"]],[["Разгибание с канатом из-за головы","15–20","cable-rope-overhead-tricep-extension"]]],"p11":[null,[["Гоблет-присед","32–36","dumbbell-goblet-squat","8–10"],["Жим ногами сидя","100–120","machine-leg-press","10"]],[["Гоблет-присед","32–36","dumbbell-goblet-squat","10"]],[["Сгибание ног сидя","40","machine-seated-leg-curl","12"]],[["Ягодичный мост со штангой","60","barbell-hip-thrust","10–12"]],[["Броски медбола в пол","6–10","slam","10"]]],"p12":[null,null,[["Жим штанги на наклонной скамье","40–50","barbell-incline-bench-press","8"],["Жим гантелей на наклонной 30°","2×24–28","dumbbell-incline-bench-press"]],[["Тяга верхнего блока обратным хватом","55–57,5","underhand-pulldown"]],[["Жим гантелей сидя над головой","2×16–20","dumbbell-seated-overhead-press"]],[["Разводка гантелей на наклонной","2×18–20","dumbbell-incline-chest-fly"]],[["Махи гантелями в наклоне","2×12–14","dumbbell-rear-delt-fly"]],[["Обратная бабочка","10","machine-reverse-fly","15"]]]};
const APP = 'https://ipvshu.github.io/workout/';
// Упражнение с учётом замены
function E0(c, i) {
  const b = W[c.w].ex[i]; const k = c.swap && c.swap[i];
  const a = k != null && ALT[c.w] && ALT[c.w][i] && ALT[c.w][i][k];
  if (!a) return b;
  const pre = (b[0].match(/^\d[ab] /) || [''])[0];
  return [pre + a[0] + ' ⇄', b[1], a[3] || b[2], a[1], b[4], a[2]];
}

// Лёгкий режим после короткого сна: в базовых (3+ подхода) на один подход меньше
function E(c, i) {
  const r = E0(c, i);
  return c.mode === 'light' && r[1] >= 3 && !isPre(r[0]) ? [r[0], r[1] - 1, ...r.slice(2)] : r;
}

// Замеры тела: шаг «📏» в №1, 4, 8, 12
const MK = ['waist', 'hips', 'chest', 'arm', 'thigh'], MN = ['талия', 'бёдра', 'грудь', 'рука', 'бедро'];
const MEAS_HELP = 'Сантиметровой лентой, до разминки, лента прилегает без сдавливания:\n• талия — на уровне пупка, на выдохе, живот не втягивай\n• бёдра — по самой выступающей точке ягодиц\n• грудь — по линии сосков, руки опущены\n• рука — правая, середина плеча, расслаблена\n• бедро — правое, середина между пахом и коленом\n\nПришли 5 чисел через пробел в этом порядке, например: <code>112 118 120 39,5 68</code>';
const isPre = name => /^(🔥|📏)/.test(name);

// Сон из health-digest (@healthdigestpasha_bot): GET /health с токеном отдаёт сон прошлой ночи
// План: 12 тренировок по порядку, без привязки к датам
const PLAN12 = [["", "p1"], ["", "p2"], ["", "p3"], ["", "p4"], ["", "p5"], ["", "p6"], ["", "p7"], ["", "p8"], ["", "p9"], ["", "p10"], ["", "p11"], ["", "p12"]];
// Задача каждой из 12 тренировок (по дате плана)
const GOALS12 = [
  "Знакомство со штангой: присед — начни с 50 кг и прибавляй по 5, пока 6–8 повторов идут чисто.",
  "Жим лёжа: найди рабочий вес на 5×5 с 1–2 повторами в запасе (ориентир 60–65 кг).",
  "Румынская тяга со штангой: 60 кг, ищи натяжение задней поверхности, спина ровная.",
  "Жим на объём 4×8 с паузой на груди. Замерь талию.",
  "Присед +5 кг к прошлому разу, если все подходы были чистыми. Сегодня 5–6 повторов.",
  "Жим лёжа +2,5 кг к прошлому разу. Ориентир 65–70 × 5.",
  "Румынская +5 кг. Ягодичный мост — новый: подбери вес на 10–12.",
  "Жим на объём +2,5 кг, ориентир 55–57,5 × 8. Замерь талию.",
  "Последняя тяжёлая для ног: присед +5 кг к прошлой силовой (№5).",
  "Пиковый жим: 3×3 с самым тяжёлым чистым весом (ориентир 75–80). Остальное сегодня — легко.",
  "Лёгкая: на 1 подход меньше, веса −10%, без отказа. Задача — восстановиться к жиму жены.",
  "Последняя перед отдыхом — легко и в удовольствие. Замерь талию и сравни с первым замером."
  ];
const todayISO = () => new Date().toLocaleDateString('sv-SE', { timeZone: TZ });
const ddmm = d => d.slice(8, 10) + '.' + d.slice(5, 7);
const wday = d => ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'][new Date(d + 'T12:00:00Z').getUTCDay()];
function planInfo(s) {
  const ds = doneIds(s), done = PLAN12.map(p => p[1]).filter(id => ds.has(id));
  const next = PLAN12.find(([, id]) => !ds.has(id));
  let line = `📅 Сделано ${done.length} из ${PLAN12.length}.`;
  const sg = suggestNext(s);
  if (sg) line += `\n👉 Следующая: ${sg.text}.`;
  return { line, todayId: null, nextId: next ? next[1] : null };
}
/* ---------- Когда следующая тренировка: по датам и времени прошлых ---------- */
const DAY = 86400000;
function lp(ms) { // локальные части даты в TZ
  const o = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(ms)).map(x => [x.type, x.value]));
  return { iso: `${o.year}-${o.month}-${o.day}`, h: +o.hour, m: +o.minute };
}
function localMs(iso, h, m) { // локальные дата+время → UTC ms
  const guess = Date.parse(iso + 'T' + String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ':00Z');
  const p = lp(guess), off = Date.parse(p.iso + 'T' + String(p.h).padStart(2, '0') + ':' + String(p.m).padStart(2, '0') + ':00Z') - guess;
  return guess - off;
}
const addDays = (iso, n) => new Date(Date.parse(iso + 'T12:00:00Z') + n * DAY).toISOString().slice(0, 10);
const mondayOf = iso => { const d = new Date(iso + 'T12:00:00Z').getUTCDay(); return addDays(iso, -((d + 6) % 7)); };
function doneIds(s) { return new Set([...(s.planDone || []), ...Object.keys(s.appSess || {})]); }
function sessions(s) { // все тренировки с временем начала
  const L = Object.entries(s.appSess || {}).filter(([, v]) => v && v.start).map(([id, v]) => ({ id, start: v.start }));
  (s.botSess || []).forEach(x => { if (!L.some(y => y.id === x.id)) L.push(x); });
  return L.sort((a, b) => a.start - b.start);
}
function suggestNext(s, now = Date.now()) {
  const done = doneIds(s), next = PLAN12.find(([, id]) => !done.has(id));
  if (!next) return null;
  const L = sessions(s), today = lp(now).iso;
  // обычное время: медиана начала прошлых тренировок, округлённая до 30 мин
  let h = 19, m = 0;
  if (L.length) { const mins = L.map(x => { const p = lp(x.start); return p.h * 60 + p.m; }).sort((a, b) => a - b); const md = Math.round(mins[Math.floor(mins.length / 2)] / 30) * 30; h = Math.floor(md / 60) % 24; m = md % 60; }
  let day;
  if (L.length) {
    const last = lp(L[L.length - 1].start).iso;
    day = addDays(last, 2); // один день отдыха между тренировками
  } else day = today;
  if (day < today) day = today;
  if (day === today && localMs(today, h, m) - now < 90 * 60000) day = addDays(today, 1); // сегодня уже поздно
  if (L.length && lp(L[L.length - 1].start).iso === day) day = addDays(day, 1);
  // не больше 4 в неделю (пн–вс)
  for (let k = 0; k < 3; k++) { const wk = mondayOf(day); const cnt = L.filter(x => mondayOf(lp(x.start).iso) === wk).length; if (cnt >= 4) day = addDays(wk, 7); else break; }
  const hm = String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
  const when = day === today ? 'сегодня' : day === addDays(today, 1) ? 'завтра' : '';
  return { id: next[1], day, hm, at: localMs(day, h, m),
    text: `${W[next[1]].t.split(' · ')[0]} · ${W[next[1]].t.split(' · ').slice(1).join(' · ')} — ${when ? when + ', ' : ''}${wday(day)} ${ddmm(day)} около ${hm}`,
    why: L.length ? `после прошлой (${wday(lp(L[L.length - 1].start).iso)} ${ddmm(lp(L[L.length - 1].start).iso)}) — день отдыха; время — как ты обычно ходишь` : 'истории пока нет — время по умолчанию' };
}
const HEALTH_URL = 'https://134-209-255-190.sslip.io/health';
async function sleepHint(env) {
  if (!env.HEALTH_TOKEN) return null;
  try {
    const r = await fetch(HEALTH_URL, { headers: { Authorization: 'Bearer ' + env.HEALTH_TOKEN }, signal: AbortSignal.timeout(4000) });
    if (!r.ok) return null;
    const j = await r.json();
    return j && j.ok ? j : null;
  } catch { return null; }
}
function sleepMode(h) {
  if (!h || h.sleep_h == null) return [null, ''];
  const x = h.sleep_h, mm = Math.round(x * 60), t = Math.floor(mm / 60) + ' ч' + (mm % 60 ? ' ' + String(mm % 60).padStart(2, '0') + ' мин' : '');
  if (x < 6) return ['light', `😴 Сон ${t} → лёгкий режим: в базовых на 1 подход меньше, веса −10%, до отказа не доводим.`];
  if (x < 7) return ['hold', `😐 Сон ${t} → по плану, но вес сегодня не прибавляем.`];
  return [null, `😴 Сон ${t} — работаем по плану.`];
}

/* ---------------- Mini app API ---------------- */
const APP_ORIGIN = 'https://ipvshu.github.io';
function cors(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': APP_ORIGIN, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'content-type' } });
}
async function hmac(key, data) {
  const k = await crypto.subtle.importKey('raw', typeof key === 'string' ? new TextEncoder().encode(key) : key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(data)));
}
async function checkInitData(env, initData) {
  if (!initData) return null;
  const p = new URLSearchParams(initData), hash = p.get('hash');
  if (!hash) return null;
  p.delete('hash');
  const dcs = [...p.entries()].sort(([a], [b]) => a < b ? -1 : 1).map(([k, v]) => k + '=' + v).join('\n');
  const sig = await hmac(await hmac('WebAppData', env.BOT_TOKEN), dcs);
  const hex = [...sig].map(b => b.toString(16).padStart(2, '0')).join('');
  if (hex !== hash) return null;
  if (Date.now() / 1000 - Number(p.get('auth_date') || 0) > 7 * 86400) return null;
  try { return JSON.parse(p.get('user') || 'null'); } catch { return null; }
}

/* ---------------- Telegram helpers ---------------- */
// Telegram rate-limits Cloudflare's shared IPs, so calls go through a relay on Vercel.
const RELAY = 'https://workout-proxy-sigma.vercel.app/api/tg';
async function tg(env, method, body) {
  const r = await fetch(`${RELAY}?method=${method}`, {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-bot-token': env.BOT_TOKEN }, body: JSON.stringify(body)
  });
  try { return await r.json(); } catch (e) { return { ok: false, error_code: r.status, description: 'relay returned non-JSON' }; }
}
async function secretOf(env) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('wk:' + env.BOT_TOKEN));
  return [...new Uint8Array(d)].slice(0, 16).map(b => b.toString(16).padStart(2, '0')).join('');
}
// Подход-вес: стартовые значения из плана
const num = v => { const m = String(v).replace(',', '.').match(/^\s*(?:\d+×)?(\d+(?:\.\d+)?)/); return m ? +m[1] : null; };
const kg = v => v == null ? '?' : String(v).replace('.', ',');
const stepOf = e => (/dumbbell|kettlebell/.test(e[5] || '') || /×/.test(e[3])) ? 2 : 2.5;
const hasW = e => e[3] !== '—';
const hasR = e => /^\d/.test(e[2]) && !/[мс]$/.test(e[2]) && !/мин/.test(e[2]);
// Упражнения на время (планка «40 с»): второе поле — секунды
const isT = e => /^\d+\s*с$/.test(e[2]);
const hasQ = e => hasR(e) || isT(e);
const fmtV = (e, v, r) => (hasW(e) ? kg(v) + ' кг' : '') + (hasW(e) && hasQ(e) ? ' × ' : '') + (hasQ(e) ? (r == null ? '?' : r) + (isT(e) ? ' с' : '') : '');
// Тоннаж: вес × повторы; «2×…» — гантели в каждой руке, считаем обе
const tonnage = (e, L) => hasW(e) && hasR(e) ? L.reduce((a, [v, r]) => a + (v || 0) * (r || 0) * (/^\s*2×/.test(e[3]) ? 2 : 1), 0) : 0;
const big = n => Math.round(n).toLocaleString('ru-RU').replace(/\u00a0/g, ' ');
// ---- Память и рекомендации ----
const dur = ms => { const m = Math.max(0, Math.round(ms / 60000)); return m >= 60 ? Math.floor(m / 60) + ' ч ' + String(m % 60).padStart(2, '0') + ' мин' : m + ' мин'; };
const hkey = e => e[0].replace(/^\d[ab] /, '').replace(/ ⇄$/, '').replace(/\s*\((суперсет|тяжёлый|лёгкая)\)/g, '').replace(/ стоя$/, '').trim().toLowerCase();
const range = e => { const m = String(e[2]).match(/(\d+)(?:\s*[–-]\s*(\d+))?/); return m ? [+m[1], +(m[2] || m[1])] : [null, null]; };
// Двойная прогрессия: все подходы на верхней границе → +шаг; сильно не добрал → −шаг; иначе тот же вес и добираем повторы
function recommend(e, h, mode) {
  if (!h || !h.L || !h.L.length) return null;
  const L = h.L.filter(x => x[0] != null || x[1] != null); if (!L.length) return null;
  const [lo, hi] = range(e), st = stepOf(e);
  if (hasW(e) && L.some(x => x[0] != null)) {
    const cnt = {}; L.forEach(x => { if (x[0] != null) cnt[x[0]] = (cnt[x[0]] || 0) + 1; });
    const wb = +Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a] || b - a)[0];
    const at = L.filter(x => x[0] === wb && x[1] != null).map(x => x[1]);
    if (!hasR(e) || !at.length || lo == null) return { v: [wb, num(e[2])], tip: `тот же вес ${kg(wb)} кг` };
    const avg = at.reduce((a, b) => a + b, 0) / at.length;
    if (at.every(r => r >= hi) && mode) return { v: [wb, hi], tip: `в прошлый раз все подходы на ${hi}+, но сон короткий — сегодня держим ${kg(wb)} кг` };
    if (at.every(r => r >= hi)) return { v: [Math.round((wb + st) * 10) / 10, lo], tip: `в прошлый раз все подходы на ${hi}+ — пробуй ${kg(wb + st)} кг на ${lo}` };
    if (avg < lo - 1) return { v: [Math.max(st, Math.round((wb - st) * 10) / 10), lo], tip: `повторы просели — сними до ${kg(Math.max(st, wb - st))} кг и сделай ${lo}–${hi} чисто` };
    return { v: [wb, Math.min(hi, Math.max(lo, at[0]))], tip: `тот же вес ${kg(wb)} кг, цель — ${hi === lo ? hi : lo + '–' + hi} повторов в каждом подходе` };
  }
  const rs = L.map(x => x[1]).filter(x => x != null); if (!rs.length) return null;
  if (isT(e)) { const best = Math.max(...rs), plan = num(e[2]); return best >= plan ? { v: [null, best + 5], tip: `прошлый раз ${best} с — попробуй ${best + 5} с` } : { v: [null, best], tip: `прошлый раз до ${best} с — цель ${plan} с` }; }
  return { v: [null, rs[0]], tip: `прошлый раз ${rs.join(', ')} повт` };
}
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const restTxt = s => !s ? 'без отдыха' : s >= 120 ? String(s / 60).replace('.', ',') + ' мин' : s + ' с';
const clock = ms => new Date(ms).toLocaleTimeString('ru-RU', { timeZone: TZ, hour: '2-digit', minute: '2-digit', second: '2-digit' });

/* ---------------- Worker entry ---------------- */
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!env.BOT_TOKEN) return new Response('BOT_TOKEN secret is not set', { status: 500 });
    if (url.pathname === '/setup') {
      const body = {
        url: `${url.origin}/tg`, secret_token: await secretOf(env),
        allowed_updates: ['message', 'callback_query'], drop_pending_updates: true
      };
      let res;
      for (let k = 0; k < 3; k++) {
        res = await tg(env, 'setWebhook', body);
        if (res.ok || res.error_code !== 429) break;
        await new Promise(r => setTimeout(r, ((res.parameters && res.parameters.retry_after) || 5) * 1000 + 1000));
      }
      await tg(env, 'setMyCommands', { commands: [
        { command: 'start', description: 'Выбрать тренировку' },
        { command: 'stop', description: 'Остановить тренировку' }] });
      return new Response(res.ok ? 'Готово! Webhook установлен. Открой бота в Telegram и нажми /start.' : 'Ошибка: ' + JSON.stringify(res),
        { headers: { 'content-type': 'text/plain; charset=utf-8' } });
    }
    if (url.pathname === '/info') {
      const me = await tg(env, 'getMe', {});
      const wh = await tg(env, 'getWebhookInfo', {});
      const r = wh.result || {};
      return new Response(JSON.stringify({ bot: me.result && me.result.username, bot_id: String(env.BOT_TOKEN).split(':')[0], me_error: me.ok ? undefined : me,
        webhook: r.url, pending: r.pending_update_count, last_error: r.last_error_message, last_error_date: r.last_error_date,
        wh_error: wh.ok ? undefined : wh }, null, 2), { headers: { 'content-type': 'application/json; charset=utf-8' } });
    }
    if (url.pathname === '/api/sync') {
      if (req.method === 'OPTIONS') return cors({});
      if (req.method !== 'POST') return cors({ ok: false }, 405);
      let body = {}; try { body = await req.json(); } catch {}
      const user = await checkInitData(env, body.initData);
      if (!user || !user.id) return cors({ ok: false, error: 'auth' }, 403);
      const stub = env.CHAT.get(env.CHAT.idFromName(String(user.id)));
      const r = await stub.fetch('https://do/sync', { method: 'POST', body: JSON.stringify({ chat: user.id, sessions: body.sessions, finished: body.finished }) });
      return cors(await r.json());
    }
    if (url.pathname === '/api/hint') {
      if (req.method === 'OPTIONS') return cors({});
      if (req.method !== 'POST') return cors({ ok: false }, 405);
      let body = {}; try { body = await req.json(); } catch {}
      const user = await checkInitData(env, body.initData);
      if (!user) return cors({ ok: false, error: 'auth' }, 403);
      const h = await sleepHint(env);
      const [mode, note] = sleepMode(h);
      return cors({ ok: true, mode, note, sleep_h: h ? h.sleep_h : null, weight_kg: h ? h.weight_kg : null, date: h ? h.date : null, at: new Date().toISOString() });
    }
    if (url.pathname === '/tg' && req.method === 'POST') {
      if (req.headers.get('X-Telegram-Bot-Api-Secret-Token') !== await secretOf(env)) return new Response('forbidden', { status: 403 });
      const upd = await req.json();
      const chatId = upd.message?.chat?.id ?? upd.callback_query?.message?.chat?.id;
      if (chatId == null) return new Response('ok');
      const stub = env.CHAT.get(env.CHAT.idFromName(String(chatId)));
      await stub.fetch('https://do/update', { method: 'POST', body: JSON.stringify(upd) });
      return new Response('ok');
    }
    return new Response('Workout bot is running.', { headers: { 'content-type': 'text/plain; charset=utf-8' } });
  }
};

/* ---------------- Per-chat state ---------------- */
export class ChatState {
  constructor(ctx, env) { this.ctx = ctx; this.env = env; }

  async load() { return (await this.ctx.storage.get('s')) || { done: {}, cur: null }; }
  async save(s) { await this.ctx.storage.put('s', s); }

  async fetch(req) {
    let path = ''; try { path = new URL(req.url).pathname; } catch {}
    if (path === '/sync') return this.onSync(await req.json());
    const upd = await req.json();
    const s = await this.load();
    try {
      if (upd.callback_query) await this.onButton(s, upd.callback_query);
      else if (upd.message?.text) await this.onText(s, upd.message);
    } finally { await this.save(s); await this.arm(s); }
    return new Response('ok');
  }

  // Приложение прислало, какие тренировки сделаны и когда
  async onSync(b) {
    const s = await this.load();
    if (!s.chat) s.chat = b.chat;
    const m = {};
    (b.sessions || []).forEach(x => { if (x && W[x.id]) m[x.id] = { start: x.start || null, end: x.end || null }; });
    s.appSess = m;
    const sg = suggestNext(s);
    s.next = sg ? { id: sg.id, at: sg.at, day: sg.day } : null;
    s.remindAt = null;
    if (sg && s.reminded !== sg.day) { const rem = Math.max(localMs(sg.day, 9, 0), sg.at - 3 * 3600000); s.remindAt = rem > Date.now() ? rem : (sg.day === lp(Date.now()).iso ? Date.now() + 5000 : null); }
    await this.arm(s);
    if (b.finished && W[b.finished] && s.chat) {
      const n = PLAN12.filter(([, id]) => doneIds(s).has(id)).length;
      const se = m[b.finished] || {};
      const t = `✅ <b>${esc(W[b.finished].t)}</b> — записал из приложения` + (se.start ? ` (${ddmm(lp(se.start).iso)}, ${String(lp(se.start).h).padStart(2, '0')}:${String(lp(se.start).m).padStart(2, '0')}` + (se.end ? `, ${dur(se.end - se.start)}` : '') + ')' : '') + `.\n📅 Сделано ${n} из ${PLAN12.length}.`
        + (sg ? `\n\n👉 <b>Следующая:</b> ${esc(sg.text)}.\n<i>${esc(sg.why)}</i>\nНапомню в тот день.` : '\n\n🎉 Все тренировки плана сделаны!');
      await tg(this.env, 'sendMessage', { chat_id: s.chat, text: t, parse_mode: 'HTML' });
    }
    await this.save(s);
    return new Response(JSON.stringify({ ok: true, next: sg ? { text: sg.text, why: sg.why } : null }), { headers: { 'content-type': 'application/json' } });
  }
  // Один будильник на всё: таймер отдыха и напоминание о тренировке
  async arm(s) {
    const now = Date.now(), T = [s.cur && s.cur.restUntil, s.remindAt].filter(t => t && t > now - 1000);
    if (T.length) await this.ctx.storage.setAlarm(Math.max(now + 500, Math.min(...T))); else await this.ctx.storage.deleteAlarm();
  }
  // Напоминание в день следующей тренировки
  async remind(s) {
    s.remindAt = null;
    if (!s.chat || s.cur) return;
    const sg = suggestNext(s);
    if (!sg || sg.day !== lp(Date.now()).iso || s.reminded === sg.day) return;
    s.reminded = sg.day;
    await tg(this.env, 'sendMessage', { chat_id: s.chat, parse_mode: 'HTML',
      text: `💪 Сегодня тренировка: <b>${esc(W[sg.id].t)}</b>, около ${sg.hm}.\nНе получается — ничего страшного, просто сделай её в следующий раз.`,
      reply_markup: { inline_keyboard: [[{ text: '📱 Открыть в приложении', web_app: { url: APP + '?w=' + sg.id } }]] } });
  }

  /* ----- rendering ----- */
  menu(s) {
    const p = planInfo(s);
    const done = doneIds(s), rows = [], ids = Object.keys(W), focus = p.todayId || p.nextId;
    if (focus) rows.push([{ text: (p.todayId ? '👉 Сегодня: ' : '⏭ Следующая: ') + W[focus].t, callback_data: 'w:' + focus }]);
    for (let i = 0; i < ids.length; i += 3) rows.push(ids.slice(i, i + 3).map(id => ({ text: (done.has(id) ? '✅ ' : '') + '№' + id.slice(1), callback_data: 'w:' + id })));
    rows.push([{ text: '📱 Приложение', web_app: { url: APP } }]);
    return { text: '<b>Выбери тренировку</b>\n' + p.line + '\nВес и повторы подхода меняй кнопками ± или напиши «34 8». Для планки — секунды: «30».', reply_markup: { inline_keyboard: rows } };
  }
  card(s, note) {
    const c = s.cur, w = W[c.w], e = E(c, c.i);
    const [name, sets, reps, wt, rest, vid] = e;
    const done = c.sets[c.i] || 0;
    const meas = name.startsWith('📏'), warm = name.startsWith('🔥') || meas;
    let t = `${note ? note + '\n' : ''}<b>${esc(w.t.split(' · ')[0])} · ${c.i + 1}/${w.ex.length}</b> · ⏱ ${dur(Date.now() - c.started)}\n<b>${esc(name)}</b>\n`
      + `план: ${sets} × ${esc(reps)}${wt !== '—' ? ' · ' + esc(wt) + (/\d$/.test(wt) ? ' кг' : '') : ''} · ${rest ? 'отдых ' + restTxt(rest) : 'без отдыха'}`;
    const kb = [];
    if (meas) { const m = s.meas && s.meas[c.w]; t += '\n' + MEAS_HELP + (m ? '\n\n✍️ Записано: ' + MK.filter(k => m[k] != null).map(k => MN[MK.indexOf(k)] + ' ' + kg(m[k])).join(', ') : ''); kb.push([{ text: '📷 Как мерить — картинки', web_app: { url: APP + '?w=' + c.w } }]); }
    if (warm) t += '\n' + (done ? '✅' : '⬜');
    else {
      const log = (c.log && c.log[c.i]) || [], cur = this.curVals(s);
      const fmtSet = (v, r) => fmtV(e, v, r) || esc(reps);
      const h = s.hist && s.hist[hkey(e)], rec = recommend(e, h, c.mode);
      if (h && done === 0) {
        t += `\n📈 ${esc(h.d)}: ` + h.L.map(([v, r]) => fmtV(e, v, r).replace(/ кг × /, '×')).join(', ');
        if (rec) t += `\n💡 ${esc(rec.tip)}`;
      }
      for (let k = 0; k < sets; k++) {
        if (k < log.length) t += `\n${k + 1}) ${fmtSet(log[k][0], log[k][1])} ✅`;
        else if (k === done) t += `\n▶️ ${k + 1}) <b>${fmtSet(cur[0], cur[1])}</b>`;
        else t += `\n${k + 1}) ⬜`;
      }
      if (done < sets && hasW(e) && cur[0] == null) t += '\n<i>Вес подбираешь сам — напиши число, например «20».</i>';
      if (done < sets && isT(e)) t += '\n<i>Простоял меньше? Напиши секунды, например «30».</i>';
      if (done < sets && (hasW(e) || hasQ(e))) {
        const st = stepOf(e), row = [];
        if (hasW(e) && cur[0] != null) row.push({ text: '−' + kg(st) + ' кг', callback_data: 'w-' }, { text: '+' + kg(st) + ' кг', callback_data: 'w+' });
        if (hasR(e)) row.push({ text: '−1 повт', callback_data: 'r-' }, { text: '+1 повт', callback_data: 'r+' });
        if (isT(e)) row.push({ text: '−5 с', callback_data: 'r-' }, { text: '+5 с', callback_data: 'r+' });
        if (row.length) kb.push(row);
      }
    }
    if (c.restUntil) {
      t += `\n⏳ Отдых до ${clock(c.restUntil)}`;
      kb.push([{ text: '⏭ Пропустить отдых', callback_data: 'skip' }]);
    } else if (done < sets) {
      kb.push([{ text: meas ? '✅ Замерил' : warm ? '✅ Размялся' : `✅ Подход ${done + 1}`, callback_data: 'set' }]);
    } else {
      kb.push([{ text: c.i + 1 < w.ex.length ? '➡️ Следующее упражнение' : '🏁 Завершить', callback_data: 'next' }]);
    }
    if (!c.restUntil && ALT[c.w] && ALT[c.w][c.i]) kb.push([{ text: '⇄ Заменить', callback_data: 'sw' }]);
    const nav = [{ text: '⬅️', callback_data: 'prev' }, { text: '➡️', callback_data: 'next' }];
    if (vid) nav.push({ text: '🎬', url: MW(vid) });
    kb.push(nav, [{ text: '⏹ Стоп', callback_data: 'stop' }]);
    return { text: t, reply_markup: { inline_keyboard: kb } };
  }

  // Значения следующего подхода: что выставлено → прошлый подход → план
  curVals(s) {
    const c = s.cur, e = E(c, c.i); c.cv = c.cv || {}; c.log = c.log || {};
    if (!c.cv[c.i]) {
      const last = (c.log[c.i] || []).at(-1);
      const rec = !last && recommend(e, s.hist && s.hist[hkey(e)], c.mode);
      c.cv[c.i] = last ? [last[0], last[1]] : rec ? [hasW(e) ? rec.v[0] : null, rec.v[1] ?? num(e[2])] : [num(e[3]), num(e[2])];
      // лёгкий режим: стартовый вес −10%, с округлением до шага
      if (!last && c.mode === 'light' && c.cv[c.i][0] != null) { const st = stepOf(e); c.cv[c.i][0] = Math.max(st, Math.round(c.cv[c.i][0] * 0.9 / st) * st); }
    }
    return c.cv[c.i];
  }

  swapView(s) {
    const c = s.cur, b = W[c.w].ex[c.i], alts = ALT[c.w][c.i], cur = c.swap && c.swap[c.i];
    const kb = [[{ text: (cur == null ? '● ' : '') + b[0] + ' (по плану)', callback_data: 'sw:-1' }]];
    alts.forEach((a, k) => kb.push([{ text: (cur === k ? '● ' : '') + a[0] + ' · ' + a[1] + (/\d$/.test(a[1]) ? ' кг' : ''), callback_data: 'sw:' + k }]));
    kb.push([{ text: '↩️ Назад', callback_data: 'sw:x' }]);
    return { text: '<b>Чем заменить?</b>\n' + esc(b[0]), reply_markup: { inline_keyboard: kb } };
  }

  /* ----- messaging ----- */
  async send(s, view) {
    const chat_id = s.chat;
    if (s.cur?.msg) await tg(this.env, 'editMessageReplyMarkup', { chat_id, message_id: s.cur.msg, reply_markup: { inline_keyboard: [] } }).catch(() => {});
    const r = await tg(this.env, 'sendMessage', { chat_id, text: view.text, parse_mode: 'HTML', reply_markup: view.reply_markup, disable_web_page_preview: true });
    if (s.cur && r.ok) s.cur.msg = r.result.message_id;
    return r;
  }
  async edit(s, view) {
    if (!s.cur?.msg) return this.send(s, view);
    const r = await tg(this.env, 'editMessageText', { chat_id: s.chat, message_id: s.cur.msg, text: view.text, parse_mode: 'HTML', reply_markup: view.reply_markup, disable_web_page_preview: true });
    if (!r.ok && !/not modified/.test(r.description || '')) return this.send(s, view);
    return r;
  }

  /* ----- handlers ----- */
  async onText(s, m) {
    s.chat = m.chat.id;
    const txt = m.text.trim();
    if (/^\/(start|menu)/.test(txt)) { await this.stopRest(s); this.saveHist(s); s.cur = null; return tg(this.env, 'sendMessage', { chat_id: s.chat, parse_mode: 'HTML', ...this.menu(s) }); }
    if (/^\/stop/.test(txt)) return this.finish(s, true);
    // «34» — вес, «34 8» / «34х8» — вес и повторы, «х8» — только повторы
    if (s.cur && E(s.cur, s.cur.i)[0].startsWith('📏')) {
      const nums = txt.replace(/,/g, '.').match(/\d+(?:\.\d+)?/g) || [];
      if (nums.length) {
        s.meas = s.meas || {}; const cur = s.meas[s.cur.w] = {};
        MK.forEach((k, j) => { if (nums[j]) cur[k] = +nums[j]; });
        const ids = PLAN12.map(p => p[1]); let prev = null;
        for (let j = ids.indexOf(s.cur.w) - 1; j >= 0; j--) if (s.meas[ids[j]]) { prev = s.meas[ids[j]]; break; }
        const lines = MK.filter(k => cur[k] != null).map(k => { const d = prev && prev[k] != null ? Math.round((cur[k] - prev[k]) * 10) / 10 : null;
          return `• ${MN[MK.indexOf(k)]}: ${kg(cur[k])} см` + (d != null ? ` (${d > 0 ? '+' : ''}${kg(d)})` : ''); });
        return this.send(s, this.card(s, '📏 <b>Записал:</b>\n' + lines.join('\n') + (prev ? '\n<i>В скобках — разница с прошлым замером.</i>' : '')));
      }
    }
    const mm = txt.replace(/,/g, '.').match(/^(\d+(?:\.\d+)?)?\s*(?:[xх×*\s]\s*(\d+))?$/i);
    if (mm && (mm[1] || mm[2]) && s.cur) {
      const c = s.cur, cur = this.curVals(s), e = E(c, c.i);
      if (mm[1] && !mm[2] && !hasW(e)) { mm[2] = mm[1]; mm[1] = undefined; }
      if (mm[1]) cur[0] = +mm[1];
      if (mm[2]) cur[1] = +mm[2];
      const log = c.log[c.i] || [];
      // во время отдыха — правим только что сделанный подход
      let what = 'Следующий подход';
      if (c.restUntil && log.length) { const L = log.at(-1); if (mm[1]) L[0] = +mm[1]; if (mm[2]) L[1] = +mm[2]; what = `Подход ${log.length} исправлен`; }
      return this.send(s, this.card(s, `✍️ ${what}: ${fmtV(e, cur[0], cur[1])}`));
    }
    return tg(this.env, 'sendMessage', { chat_id: s.chat, text: s.cur ? 'Пришли вес и повторы: «34 8» (или просто «34», или «х8»). Или /stop.' : 'Нажми /start, чтобы выбрать тренировку.' });
  }

  async onButton(s, q) {
    s.chat = q.message.chat.id;
    const d = q.data || '';
    await tg(this.env, 'answerCallbackQuery', { callback_query_id: q.id }).catch(() => {});
    if (d.startsWith('w:')) {
      const id = d.slice(2); if (!W[id]) return;
      await this.stopRest(s);
      let mode = null, sleepNote = '';
      { const k = PLAN12.findIndex(([, pid]) => pid === id);
        if (k >= 0) sleepNote = `📅 <b>${W[id].t.split(' · ')[0]} · ${k + 1}-я из ${PLAN12.length}</b>` + (GOALS12[k] ? '\n🎯 ' + GOALS12[k] : '') + (sleepNote ? '\n' + sleepNote : ''); }
      s.cur = { w: id, i: 0, sets: {}, fact: {}, log: {}, cv: {}, msg: null, restUntil: null, started: Date.now(), mode };
      return this.send(s, this.card(s, `🏋️ <b>${esc(W[id].t)}</b>${sleepNote ? '\n' + sleepNote : ''}\nНачинаем с ${W[id].ex[0][0].startsWith('📏') ? 'замеров' : 'разминки'}.`));
    }
    if (!s.cur) return tg(this.env, 'sendMessage', { chat_id: s.chat, parse_mode: 'HTML', ...this.menu(s) });
    if (q.message.message_id !== s.cur.msg) s.cur.msg = q.message.message_id;
    const c = s.cur, w = W[c.w];
    if (d === 'sw') { if (!ALT[c.w] || !ALT[c.w][c.i]) return; await this.stopRest(s); return this.edit(s, this.swapView(s)); }
    if (d.startsWith('sw:')) {
      const v = d.slice(3); if (v === 'x') return this.edit(s, this.card(s));
      const k = +v; c.swap = c.swap || {};
      if (k < 0) delete c.swap[c.i]; else if (ALT[c.w][c.i] && ALT[c.w][c.i][k]) c.swap[c.i] = k; else return;
      if (c.cv) delete c.cv[c.i];
      return this.edit(s, this.card(s, k < 0 ? '↩️ Вернул по плану' : '⇄ Заменил'));
    }
    if (/^[wr][+-]$/.test(d)) {
      const e = E(c, c.i), cur = this.curVals(s), sg = d[1] === '+' ? 1 : -1;
      if (d[0] === 'w' && cur[0] != null) cur[0] = Math.max(0, Math.round((cur[0] + sg * stepOf(e)) * 10) / 10);
      if (d[0] === 'r') cur[1] = Math.max(isT(e) ? 5 : 1, (cur[1] || 0) + sg * (isT(e) ? 5 : 1));
      return this.edit(s, this.card(s));
    }
    if (d === 'set') {
      const e = E(c, c.i);
      if ((c.sets[c.i] || 0) >= e[1]) return this.edit(s, this.card(s));
      if (!isPre(e[0])) { const cur = this.curVals(s); c.log[c.i] = c.log[c.i] || []; c.log[c.i].push([hasW(e) ? cur[0] : null, hasQ(e) ? cur[1] : null]); }
      c.sets[c.i] = Math.min(e[1], (c.sets[c.i] || 0) + 1);
      const last = c.sets[c.i] >= e[1];
      const isLastEx = c.i + 1 >= w.ex.length;
      if (e[4] > 0 && !(last && isLastEx)) {
        c.restUntil = Date.now() + e[4] * 1000;
        await this.arm(s);
        return this.edit(s, this.card(s));
      }
      if (isPre(e[0])) {
        c.i++;
        let note = e[0].startsWith('📏') ? '📏 Замеры есть — теперь разминка.' : '🔥 Разминка готова — поехали!';
        // после разминки берём свежие данные из бота здоровья и под них подстраиваем веса
        if (e[0].startsWith('🔥') && !c.hinted) {
          c.hinted = true;
          const h = await sleepHint(this.env), [mode, sn] = sleepMode(h);
          c.mode = mode;
          if (mode) for (const k in (c.cv || {})) if (!(c.log && c.log[k] && c.log[k].length)) delete c.cv[k];
          if (sn) note += '\n' + sn;
          else if (h) note += '\n<i>Сон за сегодня в боте здоровья ещё не появился — работаем по плану.</i>';
          if (h && h.weight_kg) note += `\n⚖️ Вес сегодня: ${kg(h.weight_kg)} кг`;
        }
        return this.send(s, this.card(s, note));
      }
      if (e[4] === 0 && !isLastEx) { c.i++; return this.send(s, this.card(s, '⚡ Суперсет — сразу без отдыха')); }
      if (last && isLastEx) return this.finish(s, false);
      return this.edit(s, this.card(s));
    }
    if (d === 'skip') { await this.stopRest(s); return this.advanceAfterRest(s, false); }
    if (d === 'next') {
      await this.stopRest(s);
      if (c.i + 1 >= w.ex.length) return this.finish(s, false);
      c.i++; return this.edit(s, this.card(s));
    }
    if (d === 'prev') { await this.stopRest(s); if (c.i > 0) c.i--; return this.edit(s, this.card(s)); }
    if (d === 'stop') return this.finish(s, true);
  }

  async stopRest(s) {
    if (s.cur) s.cur.restUntil = null;
    await this.arm(s);
  }

  async advanceAfterRest(s, fromAlarm) {
    const c = s.cur; if (!c) return;
    const w = W[c.w], e = E(c, c.i);
    let note = fromAlarm ? '⏰ <b>Отдых окончен!</b>' : '';
    const prev = c.i > 0 ? E(c, c.i - 1) : null;
    if (prev && prev[4] === 0 && !isPre(prev[0]) && (c.sets[c.i - 1] || 0) < prev[1]) {
      c.i--; note += (note ? '\n' : '') + 'Суперсет, следующий круг:';
    } else if ((c.sets[c.i] || 0) >= e[1]) {
      if (c.i + 1 >= w.ex.length) return this.finish(s, false);
      c.i++; note += (note ? '\n' : '') + 'Следующее упражнение:';
    }
    return fromAlarm ? this.send(s, this.card(s, note)) : this.edit(s, this.card(s, note));
  }

  async alarm() {
    const s = await this.load(), now = Date.now();
    try {
      if (s.cur && s.cur.restUntil && s.cur.restUntil <= now + 1000) {
        s.cur.restUntil = null;
        await this.advanceAfterRest(s, true);
      }
      if (s.remindAt && s.remindAt <= now + 1000) await this.remind(s);
    } finally { await this.save(s); await this.arm(s); }
  }

  saveHist(s) {
    const c = s.cur; if (!c || !c.log) return;
    s.hist = s.hist || {};
    const d = new Date().toLocaleDateString('ru-RU', { timeZone: TZ, day: '2-digit', month: '2-digit' });
    Object.entries(c.log).forEach(([i, L]) => { if (L.some(x => x[0] != null || x[1] != null)) s.hist[hkey(E(c, +i))] = { d, L }; });
  }

  async finish(s, stopped) {
    await this.stopRest(s);
    const c = s.cur;
    if (!c) return tg(this.env, 'sendMessage', { chat_id: s.chat, parse_mode: 'HTML', ...this.menu(s) });
    const w = W[c.w];
    if (c.msg) await tg(this.env, 'editMessageReplyMarkup', { chat_id: s.chat, message_id: c.msg, reply_markup: { inline_keyboard: [] } }).catch(() => {});
    const totalSets = w.ex.reduce((a, e, i) => a + E(c, i)[1], 0);
    const doneSets = Object.values(c.sets).reduce((a, b) => a + b, 0);
    this.saveHist(s);
    const took = dur(Date.now() - c.started);
    let t = stopped ? `⏹ <b>${esc(w.t)}</b> остановлена.` : `🏁 <b>${esc(w.t)}</b> — готово! 💪`;
    t += `\n⏱ <b>Тренировка заняла: ${took}</b>\nПодходов: ${doneSets}/${totalSets}`;
    let total = 0, best = null;
    const facts = Object.entries(c.log || {}).filter(([, L]) => L.some(([v, r]) => v != null || r != null)).map(([i, L]) => {
      const e = E(c, +i), ton = tonnage(e, L); total += ton;
      if (ton && (!best || ton > best[1])) best = [e[0], ton];
      return `• ${esc(e[0].replace(/ ⇄$/, ''))}: ` + L.map(([v, r]) => fmtV(e, v, r).replace(/ кг × /, '×').replace(/ кг$/, ' кг')).join(', ') + (ton ? ` = ${big(ton)} кг` : '');
    });
    if (total) t += `\n🏋️ <b>Поднято всего: ${big(total)} кг</b>` + (best ? `\nБольше всего — ${esc(best[0].replace(/ ⇄$/, ''))} (${big(best[1])} кг)` : '');
    if (facts.length) t += '\n\n<b>Подходы:</b>\n' + facts.join('\n') + '\n<i>Запомнил — в следующий раз подскажу веса.</i>';
    if (total) t += '\n<i>Тоннаж = вес × повторы; для гантелей «2×» считаю обе руки.</i>';
    if (!stopped) {
      t += `\n\n<b>Кардио:</b> ${esc(w.cardio)}`; s.done[c.w] = new Date().toLocaleDateString('ru-RU', { timeZone: TZ });
      s.planDone = s.planDone || []; if (PLAN12.some(([, id]) => id === c.w) && !s.planDone.includes(c.w)) s.planDone.push(c.w);
      const n = PLAN12.filter(([, id]) => doneIds(s).has(id)).length;
      s.botSess = s.botSess || []; if (!s.botSess.some(x => x.id === c.w)) s.botSess.push({ id: c.w, start: c.started });
      { const sg = suggestNext(s); s.remindAt = sg ? Math.max(localMs(sg.day, 9, 0), sg.at - 3 * 3600000) : null; }
      t += n >= PLAN12.length ? '\n\n🎉 <b>Все тренировки плана сделаны!</b> Отдыхай — и удачи с жимом жены.' : `\n\n📅 <b>Сделано ${n} из ${PLAN12.length}</b>`;
    }
    s.cur = null;
    await tg(this.env, 'sendMessage', { chat_id: s.chat, text: t, parse_mode: 'HTML' });
    return tg(this.env, 'sendMessage', { chat_id: s.chat, parse_mode: 'HTML', ...this.menu(s) });
  }
}
