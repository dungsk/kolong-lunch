// 뭐 먹지 결정소: what to eat, who pays. Pure: no screen, no storage, so tests/menu.test.mjs can play it thousands of times.
// A menu: [name, dish drawing, main colour, second colour, tags, what 뭉치 says]
// tags: c cold day, h hot day, r rain, s after drinking, f filling, l light, p spicy, w cheap, a alone, g together, n late at night, m lunch, d dinner
export const WANTS = { r: '비 와', c: '추워', h: '더워', s: '어제 마심', f: '배 많이 고픔', l: '가볍게', p: '매운 거', w: '돈 없음', a: '혼자', g: '여럿이' };
export const MEALS = { m: '점심', d: '저녁', n: '야식' };
const WHY = { r: '비 오는 날이라', c: '추우니까', h: '더우니까', s: '속 풀어야 하니까', f: '배고프다며. 그래서', l: '가볍게 먹는다길래', p: '매운 거 찾길래', w: '지갑 생각해서', a: '혼자 먹기 좋아서', g: '같이 먹기 좋아서' };
export const RAW = `김치찌개|soup|d8452e|f7e9c8|crfwamd|찌개는 식으면 슬퍼. 빨리 가
된장찌개|soup|b98245|e8f0d0|crfwamd|엄마가 이걸로 나를 이만큼 키웠어
순두부찌개|soup|df4b2c|fff4e0|cspwam|입천장은 오늘 포기해
부대찌개|soup|e0552f|ffd98a|crfpgmd|라면 사리는 두 개야. 안 그러면 싸움 나
청국장|soup|a87a3e|f0e6c8|cwam|옷에 냄새 배는 건 훈장이야
동태찌개|soup|db5233|e9f1f5|crspgd|국물 한 숟갈에 오늘 일 다 잊었어
설렁탕|soup|f2ead8|9cc57a|csfam|깍두기 국물 부어? 안 부어? 나는 부어
곰탕|soup|efe2c2|8fbf6c|csfam|나 곰인데 이거 먹어도 되나 잠깐 고민했어
순대국|soup|d9c4a3|6b4a3a|csfwamn|순대 먼저 먹는 사람이랑은 친구 안 해
뼈해장국|soup|c2482b|e7d3b0|csfpamd|젓가락 내려놔. 이건 손이야
콩나물국밥|soup|f0e4b8|9fca78|csrwaml|어제의 너를 용서하는 맛
소머리국밥|soup|ead9b8|87b565|csfam|밥은 처음부터 말아. 이건 양보 못 해
돼지국밥|soup|eadfc9|6fae5c|csfwamn|부산 사람 앞에서는 말 조심해
육개장|soup|c93a22|b9d08c|cspfam|땀 닦을 휴지 먼저 챙겨
갈비탕|soup|e6d3ab|a4672f|csfmd|결혼식 아닌데 먹으면 더 맛있어
삼계탕|soup|f1e5c4|e8b65a|hfcmd|꼬대표한테는 비밀이야
추어탕|soup|9c7a4a|a9c777|csfam|미꾸라지 얼굴은 안 나와. 안심해
감자탕|soup|cc4c2b|efd48b|crfpgdn|감자탕인데 감자가 두 개야. 매번 억울해
샤부샤부|soup|f0d9b0|e58f86|clgd|고기 넣고 여덟까지 세. 일곱은 안 돼
마라탕|soup|c8321f|e9b04b|cpagmdn|바구니에 조금만 담았는데 이만 원 나와
어묵탕|soup|ecd9ac|c98d4e|crwlgdn|국물은 공짜일 때 제일 맛있어
짬뽕|noodle|d63b22|f3e3b5|crspfam|짜장이냐 짬뽕이냐 물었는데 짬뽕 나왔다. 끝
짜장면|noodle|4b2f22|f3e3b5|fwagmd|흰옷 입은 날이면 오늘 너한테 튄다
간짜장|noodle|3d281e|f3e3b5|fam|비비기 전에 사진 찍어. 비비면 늦어
칼국수|noodle|f1e6c6|9cc57a|crwlam|겉절이가 맛있으면 거긴 진짜야
수제비|noodle|eedfb8|c7d98a|crwam|뜯다 만 것처럼 생겨야 제맛
잔치국수|noodle|f3e8c8|f0b84a|rwlam|면은 빠른데 포만감은 느려. 두 그릇 각이야
비빔국수|noodle|d94a2d|f7e6bd|hpwlam|입은 매운데 손은 안 멈춰
물냉면|noodle|d5e3e6|e78a7c|hslamd|가위로 자를까요, 물으면 두 번만이라고 해
비빔냉면|noodle|d44327|e7d8b5|hplamd|육수 주전자는 꼭 옆에 둬
평양냉면|noodle|e6ece4|c9ad88|hslad|처음엔 모르겠고 세 번째부터 생각나
막국수|noodle|b58a5e|d9472e|hlam|들기름이냐 비빔이냐. 나는 둘 다
콩국수|noodle|f4efd9|8cc06a|hflam|소금파랑 설탕파는 아직 화해 안 했어
쌀국수|noodle|efe0bd|9ccf6f|csrlam|고수 빼 달라는 말, 지금 해
라면|noodle|e0582f|ffe08a|crswan|한 입만, 이라고 하는 사람 조심해
라멘|noodle|ecd2a0|e9a94a|cfamd|면 추가는 국물 남았을 때만. 계산 잘해
우동|noodle|f2e6cb|7fb7a0|crwlam|휴게소에서 먹는 상상 하면서 먹어
메밀소바|noodle|7c6a58|3d5a4b|hlam|와사비는 조금만. 조금이라고 했다
쫄면|noodle|d9432a|b6d978|hpwam|쫄면 먹고 쫄지 마
파스타|noodle|e8643c|f6dfa0|agmd|포크로 돌돌 말 때만 우아해
크림파스타|noodle|f5ead2|e7a58c|fgd|마지막 세 입이 고비야. 피클 아껴 놔
팟타이|noodle|e6a04c|f1e2b0|lamd|땅콩 가루가 다 했어
탄탄면|noodle|c8552c|f2d49a|cpam|고소하다가 갑자기 매워. 사람도 그래
볶음우동|noodle|b5713a|e7c27a|famdn|불맛이라는데 어디 불인지는 몰라
비빔밥|rice|e7a23f|d94a2d|lfam|예쁘게 나온 걸 부수는 게 먹는 법이야
돌솥비빔밥|rice|d98d3c|5d463b|cfam|누룽지 소리 들려? 저건 나를 부르는 거야
제육볶음|rice|d2472c|eec67c|fpwam|직장인 셋 중 하나는 지금 이걸 먹고 있어
제육덮밥|rice|cf4a2d|f5edd8|fpwam|설거지가 하나야. 그게 제일 맛있는 이유
오징어볶음|rice|cf3d2a|f3e0d0|pfamd|밥 볶아 달라고 할 거지? 나도
낙지볶음|rice|c9301f|eedabd|pgd|물 말고 계란찜을 시켜
김치볶음밥|rice|dc5a35|ffd45c|fwan|계란은 반숙. 협의 없어
볶음밥|rice|eac47a|8fbf6c|fwamn|내 인생 요리. 두 번째는 내일의 볶음밥
오므라이스|rice|ffcf4a|d8432c|fam|케첩으로 이름 써 줄까? 길면 안 돼
카레|rice|d99a34|e9705a|fwam|하루 지난 카레가 더 맛있는데 하루를 못 참아
규동|rice|a7683c|f5edd8|fwam|빨라. 줄 서는 시간보다 먹는 시간이 짧아
연어덮밥|rice|f58d63|e9efda|hlamd|와사비는 간장에 풀지 말래. 나는 풀어
회덮밥|rice|ee8a7c|a8d27a|hlam|초장 맛이라고 하지 마. 맞긴 한데
텐동|rice|e2a543|f5edd8|famd|튀김 탑부터 무너뜨려. 조심조심
쌈밥|rice|7db35a|b5683f|lfgm|입 크게 벌려. 부끄러운 건 3초야
보리밥|rice|cdb48a|7db35a|lwam|나물 이름은 몰라도 다 맛있어
백반|rice|f5f0e2|d77f4b|fwam|메뉴 고르기 싫을 때 메뉴. 오늘의 나물이 정해 줘
생선구이|plate|c98c52|dfe8ea|lam|가시 바르는 동안은 아무 생각이 안 나
돈가스|fry|d59a4a|a9d07a|fam|경양식이면 스프부터. 후추 톡톡
치즈돈가스|fry|dba04c|ffe28c|fgm|치즈 늘어날 때 사진. 놓치면 식어
냉모밀돈가스|fry|d59a4a|7c6a58|hfam|둘 중 하나 못 고르는 사람을 위한 세트
떡볶이|plate|de3d27|f3d6a6|pwagn|국물은 튀김 찍으려고 있는 거야
로제떡볶이|plate|eb8f72|f7e2c8|fgdn|안 맵다더니 조금 매워. 늘 그래
순대|plate|5d463b|e8c9a0|wagn|소금이냐 쌈장이냐로 고향이 나와
튀김|fry|e6ae4f|f4dcae|wrgn|김말이부터 먹는 사람 손
김밥|roll|3a4a3a|f0c65a|wlam|꼬투리는 내 거야
참치김밥|roll|3a4a3a|f1d9c0|wlam|이백 원, 아니 요즘은 천 원 더 내는 행복
충무김밥|roll|3a4a3a|d8452e|lpam|밥이랑 반찬이 따로 놀아. 그게 매력
유부초밥|roll|d9a44c|f7efdc|wlam|소풍 안 가도 먹을 수 있어
초밥|roll|f39b76|f7efdc|hlagd|계란부터 먹으면 고수라는데 나는 연어
샌드위치|bread|e7c07a|8fc46a|lwam|양상추는 꼭 반대쪽으로 탈출해
햄버거|bread|d9963f|8a4a2b|fwamn|종이를 벗기는 순간부터 건강은 내일
핫도그|bread|dda04c|cf4a35|wan|설탕 묻혀? 응. 무조건 응
토스트|bread|eab765|ffd75a|wlam|양배추 많이요, 한마디면 두 배가 돼
피자|bread|e8a94a|d4452f|fgdn|꼭지 안 먹는 사람 옆자리가 명당이야
부리토|bread|e3c08a|7db35a|fam|아래로 새기 전에 먹는 시합
타코|bread|efc25f|6fae5c|lgd|세 개면 충분하다며. 왜 다섯 개야
샐러드|plate|8ccb5e|ef6f52|hlam|먹고 나서 과자 봉지 뜯으면 무효야
포케|plate|f58d63|8ccb5e|hlam|건강한 척하면서 배부르기
닭가슴살 도시락|plate|efdcb8|8ccb5e|lwam|닭이 불쌍해지는 식감이지만 근육은 고마워해
월남쌈|roll|e9f0d8|ef7f5a|hlgd|욕심내면 찢어져. 인생이랑 똑같아
마라샹궈|plate|bb3220|e2a94c|pgdn|마라탕보다 밥을 더 부르는 놈
탕수육|fry|e2a24a|c9532e|fgd|부먹 찍먹으로 싸우는 동안 내가 다 먹었어
양꼬치|grill|a9683a|d4452f|gdn|돌아가는 걸 보고만 있어도 시간이 가
삼겹살|grill|e79b86|f7e0cf|rfgd|뒤집는 사람 따로, 먹는 사람 따로. 나는 먹는 쪽
목살|grill|d98d72|f4d9c5|fgd|한 번만 뒤집어. 제발
돼지갈비|grill|a65a30|e9b56a|fgd|탄 데 잘라 주는 사람이 진짜 친구야
닭갈비|grill|d2492b|f0b85a|pfgd|볶음밥까지 가야 식사가 끝나
곱창|grill|c99a5e|8fbf6c|rgdn|지글지글 소리에 지갑이 열려
불고기|grill|94552f|9cc57a|fgmd|국물에 밥 비비는 순간을 기다려
족발|plate|9b5c3a|8fbf6c|gdn|콜라겐이라고 우기면 화장품이야
보쌈|plate|e9c9b0|d8452e|fgdn|김치가 주인공이고 고기는 들러리야
닭발|plate|c92f1e|f2c8a0|pdn|매운데 왜 자꾸 손이 가지. 손이 발에 가네
치킨|fry|d98f38|d4452f|gdn|반반은 평화 협정이야
닭강정|fry|cc5f2c|f2d08a|wgn|한 컵만 사면 꼭 후회해
찜닭|plate|7d4a2b|efd9a8|fgmd|당면이 먼저 없어져. 서둘러
아귀찜|plate|cf3f27|e8e0b8|pgd|콩나물찜에 아귀가 놀러 왔어
해물파전|plate|e5b95c|7db35a|rgdn|비 소리랑 부치는 소리가 똑같대. 확인하러 가자
김치전|plate|d95a33|f0c46a|rwgn|제일 바삭한 테두리는 부친 사람 거야
만두|plate|f5ead2|b9c98a|cwamn|하나만 더, 를 네 번 했어
쭈꾸미볶음|rice|cb3522|f3dccb|pgmd|매운데 맛있다, 를 열 번 말하게 돼
육회비빔밥|rice|c8342c|f4cf5a|lfam|곰은 원래 이렇게 먹어
전복죽|rice|f0ead0|b9b48a|cslam|아플 때만 먹기엔 억울한 맛
단호박죽|soup|f0b040|fff1c9|clam|숟가락이 저절로 천천히 가
버섯전골|soup|cfa877|a9764a|clgd|버섯은 식감이 다 다른데 이름은 몰라
규카츠|fry|a9483c|dba04c|fgd|겉은 익고 속은 안 익고. 나 같네
오코노미야키|plate|c98a44|7a4a2c|gdn|가다랑어포가 춤추는 동안은 못 먹어
똠얌꿍|soup|e26a3a|f5e2b8|cspgd|첫 입에 놀라고 세 입째에 이해해
분짜|noodle|efe9d4|8ccb5e|hlgm|다 적셔. 망설이지 마
스테이크|grill|8a4a35|8ccb5e|fgd|월급날이면 인정. 아니면 이건 사고야`;
export const MENUS = RAW.split('\n').map(l => { const [name, dish, a, b, tags, say] = l.split('|'); return { name, dish, a: '#' + a, b: '#' + b, tags, say }; });
const bat = w => (w.charCodeAt(w.length - 1) - 0xac00) % 28 > 0;
export const eun = w => w + (bat(w) ? '은' : '는'), i_ga = w => w + (bat(w) ? '이' : '가'), eul = w => w + (bat(w) ? '을' : '를');

/** How well a menu answers what was asked. Going against the weather is worse than missing a wish. */
const score = (m, want) => want.reduce((n, t) => n + (m.tags.includes(t) ? 3 : 0), 0) - (want.includes('h') && m.tags.includes('c') && !m.tags.includes('h') ? 4 : 0) - (want.includes('l') && m.tags.includes('f') && !m.tags.includes('l') ? 3 : 0) - (want.includes('f') && m.tags.includes('l') && !m.tags.includes('f') ? 2 : 0);
/** One menu for this meal and these wishes, not one of the last days, not one already refused. The best fits share the chance, so it is not the same every time. */
export function choose({ meal = 'm', want = [], recent = [], no = [] }, rnd = Math.random) {
  const all = MENUS.filter(m => m.tags.includes(meal) && !no.includes(m.name)), fresh = all.filter(m => !recent.includes(m.name)), l = (fresh.length ? fresh : all.length ? all : MENUS).map(m => [m, score(m, want)]), top = Math.max(...l.map(x => x[1])), good = l.filter(x => x[1] >= top - (want.length ? 1 : 0)), wide = good.length > 2 ? good : l.sort((a, b) => b[1] - a[1]).slice(0, 4);
  const menu = wide[Math.floor(rnd() * wide.length)][0], hit = want.filter(t => menu.tags.includes(t)); return { menu, why: hit.length ? `${WHY[hit[Math.floor(rnd() * hit.length)]]} ${menu.name}` : want.length ? '네 말 다 들어주는 메뉴는 없어. 이걸로 해' : '이유? 내가 먹고 싶어서' };
}
export const deal = (n, meal, rnd = Math.random) => { const l = MENUS.filter(m => m.tags.includes(meal)); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l.slice(0, n); };

/** A ladder for n people: rungs[row] is the list of left posts joined to the next one. Never two rungs touching in a row. */
export function ladder(n, rnd = Math.random) {
  const rungs = []; for (let y = 0; y < 9 + n; y++) { const r = []; for (let x = 0; x < n - 1; x++) if (!r.includes(x - 1) && rnd() < .42) r.push(x); rungs.push(r); }
  for (let x = 0; x < n - 1; x++) if (!rungs.some(r => r.includes(x))) { const y = rungs.findIndex(r => !r.includes(x - 1) && !r.includes(x + 1)); if (y < 0) return ladder(n, rnd); rungs[y].push(x); } return rungs;
}
/** The way down from post x: the posts one stands on before each row, and after the last. */
export const down = (rungs, x) => { const way = [x]; for (const r of rungs) { if (r.includes(x)) x++; else if (r.includes(x - 1)) x--; way.push(x); } return way; };
