# Blueprint — เว็บเล่าเรื่องแบบเลื่อนผ่านโลก 3D ฉากเดียว

เอกสารนี้อธิบายโครงสร้างและวิธีสร้าง UI ของโปรเจกต์นี้ทั้งหมด เพื่อใช้เป็นแม่แบบสร้างเว็บใหม่ในแนวเดียวกัน
(เนื้อหาเลื่อนอยู่ด้านหน้า โลก 3D ฉากเดียวอยู่ด้านหลัง กล้องเดินทางตามการเลื่อน)

เนื้อหาอ้างอิงจากโค้ดจริง ณ commit `7d9936d` ถ้า README.md กับเอกสารนี้ไม่ตรงกัน ให้ยึดโค้ด
(README บางจุดยังเป็นค่าของเวอร์ชันก่อน เช่น `cardAltitudes` และช่วงที่การ์ดจางออก)

> ชื่อโฟลเดอร์คือ `NextJS_PortfolioWeb_V4` แต่โปรเจกต์นี้ **ไม่ใช่ Next.js** เป็น Vite + React SPA หน้าเดียว ไม่มี router ไม่มี backend

---

## 1. แนวคิดของเว็บ

เว็บเล่าเรื่องหนึ่งเรื่องเป็น 4 บท เรียงตามแนวตั้ง: **พื้นดิน → ภูเขา → ท้องฟ้า → อวกาศ**

- โลก 3D ถูกสร้างครั้งเดียวเป็น "เสาแนวตั้ง" แล้วเรนเดอร์เป็นพื้นหลังแบบ `position: fixed`
- เนื้อหา HTML เลื่อนทับด้านบนตามปกติ ตำแหน่งการเลื่อนถูกแปลงเป็นค่า `progress` ค่าเดียว (0–3.7)
- `progress` ขับทุกอย่าง: กล้อง สีท้องฟ้า ตัวละครที่เดินทาง อากาศ ป้ายความสูง และธีมสีของหน้า
- ทุกวัตถุในฉากมีความหมายตรงกับเนื้อหา (อุปมา) และหน้าเว็บ "ชี้" ไปที่วัตถุในฉากได้

| บท | id | อุปมาในฉาก | เนื้อหาบนหน้า |
|---|---|---|---|
| 01 พื้นดิน | `ground` | กระท่อม โต๊ะทดลอง แปลงผัก ทางเดิน | Hero แนะนำตัว สถิติ ลิงก์ |
| (ช่วงไต่เขา) | `toolkit` | แคมป์ 8 จุดบนทางขึ้นเขา | การ์ดทักษะ 8 หมวด ผูกกับแคมป์ |
| 02 ภูเขา | `mountain` | ธง 3 ผืน ยอดเขา กองหิน 7 กอง | Timeline งาน + รายการโปรเจกต์งาน |
| 03 ท้องฟ้า | `sky` | เกาะลอย 4 เกาะ บอลลูน เครื่องบินกระดาษ | คลังโปรเจกต์ส่วนตัว กรอง ค้นหา |
| 04 อวกาศ | `space` | ดาวเคราะห์ ดวงจันทร์ ดาวเทียม ยาน | ติดต่อ สิ่งที่กำลังเรียน footer |

---

## 2. Tech stack และคำสั่ง

| ส่วน | ที่ใช้ | หมายเหตุ |
|---|---|---|
| Build | Vite 7 + `@vitejs/plugin-react` | `manualChunks: { three: ['three'] }` แยก three ออกเป็น chunk ของตัวเอง |
| UI | React 19 + TypeScript 5.9 (strict) | ไม่มี state library, ไม่มี router, ไม่มี CSS framework |
| 3D | three 0.180 | เขียนตรง ไม่ใช้ react-three-fiber ไม่โหลดโมเดลหรือ texture จากไฟล์ |
| Motion | gsap 3 + ScrollTrigger | ใช้ scrub การเลื่อน และ tween ตกแต่ง |
| Icons | lucide-react | |
| Style | CSS ไฟล์เดียว `src/style.css` | ใช้ custom properties เป็น design tokens |
| Fonts | DM Sans + IBM Plex Sans Thai (Google Fonts) | โหลดใน `index.html` |
| Test | Playwright (Chrome channel, swiftshader) | โปรเจกต์ `desktop` 1440×1000 และ `mobile` iPhone 13 |
| Scripts | Python 3 (`Pillow` สำหรับรูป) | แปลงรูปเป็น WebP และวาด SVG พื้นหลัง |

```sh
npm install
npm run dev        # vite --host 127.0.0.1  (http://127.0.0.1:5173)
npm run build      # tsc -b && vite build  -> dist/
npm run preview
npm run test:e2e   # playwright test (เปิด dev server เอง)
python3 scripts/optimize-images.py   # หลังเพิ่มหรือเปลี่ยนรูป
python3 scripts/make-atmosphere.py   # หลังแก้ภาพพื้นหลัง SVG
```

ต้องใช้ Node.js 22.12+ หรือ 24+ Deploy เป็น static site (`dist/`) เช่น Vercel

---

## 3. โครงสร้างไฟล์

```
index.html                 meta, theme-color, Google Fonts, <div id="root">
vite.config.ts             react plugin + แยก chunk three
playwright.config.ts       2 โปรเจกต์ (desktop, mobile), workers: 1
.vercelignore              ตัดรูปต้นฉบับออกจาก deploy (~152 MB -> ~10 MB)

data/                      เนื้อหาทั้งหมด แยกจากโค้ด UI
  personalProjects.ts      Project[]      คลังโปรเจกต์ส่วนตัว
  workProject.ts           WorkProject[]  โปรเจกต์จากงาน + workExperience
  skillCategories.ts       SkillCategory[] 8 หมวด (= 8 แคมป์ในฉาก)

src/
  main.tsx                 mount <App/> + import style.css
  App.tsx                  หน้าเว็บทั้งหมด: เนื้อหา 4 บท, chrome, dialog
  style.css                design tokens, ธีมต่อบท, layout, breakpoints
  journeyMath.ts           scroll -> progress -> altitude (ไม่พึ่ง three)
  journey.ts               ค่าคงที่ของตัวละคร (สเกล, ช่วงชุดตามความสูง)
  sceneStory.ts            ข้อความของฉาก: ป้ายวัตถุ, milestones, หมวดโปรเจกต์ (ไม่พึ่ง three)
  Journey.tsx              ฉาก 3D ทั้งหมด + frame loop + overlay HTML
  Flourish.ts              GSAP: scroll driver + tween ตกแต่ง
  SceneAssets.ts           noise, texture, เมฆ, ดาวเคราะห์, ต้นสน, batchStaticScene
  Traveler.ts              ตัวละครมีข้อต่อ + ชุด 4 แบบ + ไฟตัวละคร
  StoryProps.ts            พร็อพที่ผูกกับเนื้อหา (เซนเซอร์ กองหิน สัญลักษณ์หมวด บอลลูน)
  SkyFlight.ts             เครื่องบิน + ฝูงนก + เส้นทางบิน
  SpaceFlight.ts           แคปซูลอวกาศ + ดาวหาง
  Weather.ts               ฝน หิมะ ลม ตามความสูง (shader)
  MountainWater.ts         ทางน้ำไหลลงเขา + แม่น้ำ + น้ำตก
  MountainFarm.ts          แปลงผัก นาข้าว ชาวสวน
  Wildlife.ts              ผีเสื้อ นกอินทรี นกนางนวล (1 draw call)
  assets/air/*.svg         ภาพพื้นหลังของแต่ละบท (สร้างจากสคริปต์)

scripts/
  optimize-images.py       รูปต้นฉบับ -> WebP (1600px แกลเลอรี, 720px thumbs)
  make-atmosphere.py       วาด SVG พื้นหลัง 13 ไฟล์ลง src/assets/air/

public/
  photos/*.webp            รูปเจ้าของเว็บที่ปรับขนาดแล้ว
  project/*.png            ภาพหน้าจอต้นฉบับ (ไม่ deploy)
  project-web/*.webp       ภาพสำหรับแกลเลอรี
  project-web/thumbs/      ภาพสำหรับการ์ด

tests/*.spec.ts            9 ไฟล์: ทดสอบ logic ของโมดูล + ทดสอบในเบราว์เซอร์
```

กฎการแบ่งไฟล์ที่ควรรักษาไว้:

1. `journeyMath.ts` และ `sceneStory.ts` **ห้าม import three** เพราะ `App.tsx` ใช้ทั้งสองไฟล์ และ `App` ต้องโหลดได้โดยไม่ต้องรอ bundle 3D
2. `Journey.tsx` ถูกโหลดแบบ `lazy()` เนื้อหาอ่านได้ก่อนฉากจะพร้อม
3. โมดูลฉากย่อยทุกตัวเป็นฟังก์ชัน `createXxx(...)` คืน `{ root, update(...), dispose? }` ไม่มี loop ของตัวเอง

---

## 4. สถาปัตยกรรม: ชั้นของหน้าจอ

`.app` ตั้ง `isolation: isolate` ชั้นที่ `z-index` ติดลบจึงอยู่ภายใน `.app` ไม่หลุดไปหลัง `body`

```
z 100   .skip-link
z  30   .journey-status      แคปซูลสถานะ มุมขวาล่าง (ชื่อบท + altimeter + ปุ่มพัก)
z  25   .chapter-rail        จุดนำทาง 4 บท ขอบขวา (ซ่อนบนจอ <= 760px)
z  20   .site-header         sticky, สูง --header-height (76px / 64px มือถือ)
z   1   <main>               เนื้อหา 4 บท + ช่วงเดินทาง (.travel)
z   0   .journey-veil        สิ่งที่ผ่านระหว่างบท: หมอก, ก้อนเมฆ, ขอบชั้นบรรยากาศ, แสงวาบ
z  -1   .skill-overlay       การ์ดทักษะ + ป้ายวัตถุ (HTML ที่ตามตำแหน่งในฉาก 3D)
z  -1   .journey-stage       <canvas> WebGL (alpha: true), fixed ใต้ header
z  -2   .journey-backdrop    ไล่สีท้องฟ้า + ดาว + ชั้นอากาศ .atmo ของแต่ละบท
```

ผลคือ canvas โปร่งใสวางบนไล่สี CSS ท้องฟ้าจึงไม่ต้องเรนเดอร์ใน WebGL เลย
และเนื้อหาส่วนที่ไม่มีแผงพื้นหลังจะเห็นฉากทะลุได้

### การไหลของข้อมูล

```
scroll ──ScrollTrigger(scrub)──> progress (0..3.7)
                                    │
     ┌──────────────────────────────┼──────────────────────────────────┐
     ▼                              ▼                                  ▼
 applyProgress()               frame loop (rAF)                   callbacks ไป App
 - --sky-top/--sky-bottom      - กล้อง ease ตาม goal             - onChapter(index)
 - --stars                     - runner ease ตาม progress          -> data-chapter (ธีม)
 - ชั้น .atmo / .veil-*        - weather, wildlife, flights       - onProgress(progress)
                               - render เมื่อ dirty                 -> เขียน altimeter,
                               - วางการ์ด/ป้าย HTML                   caption, --route ลง DOM ตรง ๆ

App ──props──> Journey:  paused, spot (วัตถุที่หน้าเว็บชี้อยู่), pulse (ปฏิกิริยาครั้งเดียว)
```

หลักสำคัญ: **การเลื่อนไม่ทำให้ React re-render** ค่าที่เปลี่ยนทุกเฟรมถูกเขียนลง DOM โดยตรงผ่าน `ref`
และ CSS custom property React re-render เฉพาะตอนเปลี่ยนบท (`setActive`) เท่านั้น

CSS custom properties ที่ JS เขียน:

| ตัวแปร | เขียนที่ | ใช้ทำอะไร |
|---|---|---|
| `--sky-top`, `--sky-bottom` | `:root` โดย Journey | ไล่สีของ `.journey-backdrop` |
| `--stars` | `:root` โดย Journey | opacity ของชั้นดาว |
| `--warp` | `.journey-backdrop` | ยืดดาวเป็นเส้นตอนพ้นชั้นบรรยากาศ |
| `--rise` | `.atmo-*` แต่ละชั้น | parallax ของภาพพื้นหลังตามความสูงกล้อง |
| `--climb-fade` | `:root` | จางป้ายบทของช่วงไต่เขาเมื่อการ์ดคู่แรกโผล่ |
| `--route` | `.rail-track` โดย App | เติมเส้นทางบน chapter rail |
| `--slide` | `.scene-label` | เลื่อนข้อความป้ายให้อยู่ในจอบนมือถือ |

---

## 5. ระบบ progress (หัวใจของทั้งเว็บ)

ไฟล์: `src/journeyMath.ts`, `src/Flourish.ts`

### 5.1 scroll → progress

- เส้นอ้างอิงอยู่ที่ 38% ของความสูงจอ (`scrollAnchor`)
- ภายใน section ของบทที่ `i`: progress วิ่งจาก `i` ถึง `i + 0.7`
- ช่องว่างระหว่างบท (ช่วง `.travel`): progress วิ่งจาก `i + 0.7` ถึง `i + 1`
- หลังบทสุดท้าย: ค้างที่ `3.7`

`createScrollDriver()` ใน `Flourish.ts` อ่านขอบบน/ล่างของ `#ground #mountain #sky #space`
สร้าง GSAP timeline แบบ piecewise-linear แล้วให้ ScrollTrigger scrub
`ResizeObserver` บน `body`, `main` และทั้ง 4 section เรียก `scroll.refresh()` เมื่อ layout เปลี่ยน
(เช่น กด "ดูทั้งหมด" แล้ว section ยาวขึ้น)

### 5.2 progress → การเคลื่อนของกล้อง

```ts
// ใน 70% แรกของบท กล้องขยับช้า (20% ของระยะ) การเดินทางจริงเกิดในช่องว่างก่อนบทถัดไป
travel(f) = f < 0.7 ? (f / 0.7) * 0.2 : 0.2 + 0.8 * smooth((f - 0.7) / 0.3)
// สีพื้นหลัง: คงสีของบทไว้ แล้ว cross-fade ใน 40% ท้าย
blend(f)  = f < 0.6 ? 0 : smooth((f - 0.6) / 0.4)
```

- `stations[]` ใน `Journey.tsx` คือจุดที่กล้องมองของแต่ละบท (5 จุด = 4 บท + จุด "เลยอวกาศ")
- เป้ากล้อง = `lerp(stations[i], stations[i+1], travel(progress - i))`
- กล้องจริง ease เข้าหาเป้าด้วย time constant 250 ms: `target.lerp(goal, 1 - exp(-delta / 250))`
- ตัวละครใช้ time constant เดียวกัน จึงเดินคู่กับกล้องเสมอ

### 5.3 progress → altitude (ตัวเลขที่ผู้ชมเห็น)

```ts
altitudes = [0, 2400, 12000, 100000, 400000]   // เมตร ต่อ station
altitudeAt(progress) = lerp(altitudes[i], altitudes[i+1], travel(progress - i))
formatAltitude(m)    = m >= 100000 ? 'NNN KM' : ปัดเป็นหลัก 10 + ' M'
```

altitude คือ "หน่วยกลาง" ที่ใช้นัดหมายเหตุการณ์ข้ามโมดูล เพราะผู้ชมเห็นตัวเลขนี้บนจอ:

| เหตุการณ์ | เกณฑ์ (เมตรที่แสดง) | กำหนดที่ |
|---|---|---|
| ฝน | 210–1,120 | `weatherBands` ใน Weather.ts |
| หิมะ + ลม | 1,120–2,950 | `weatherBands` |
| การ์ดทักษะคู่ที่ 1–4 โผล่ | 490 / 630 / 880 / 1,190 | `cardAltitudes` ใน Journey.tsx |
| ตัวละครเปลี่ยนชุดวัยทำงาน | 1,120 | `travelerStages` ใน journey.ts |
| ตัวละครเปลี่ยนชุดสูท | 5,510 | `travelerStages` |
| ขึ้นเครื่องบิน | 10,000 | `flightTakeoffAltitude` ใน SkyFlight.ts |
| caption ในแคปซูลสถานะ | 9 จุด | `milestones` ใน sceneStory.ts |

### 5.4 การเปลี่ยนบท

`nextChapter = clamp(floor(progress + 0.15), 0, 3)` แล้วเรียก `onChapter(index)`
App ตั้ง `data-chapter` บน `.app` ธีมสีของ header, rail, แคปซูลสถานะ และ dialog เปลี่ยนตาม
พร้อมอัปเดต `<meta name="theme-color">`

---

## 6. หน้าเว็บ: `src/App.tsx`

ไฟล์เดียว มี component ย่อยอยู่ในไฟล์ โครงของ `App()`:

```
<div class="app" data-chapter={active}>          motion-paused เมื่อพักภาพเคลื่อนไหว
  <a class="skip-link">
  <div class="journey-backdrop">                 ชั้น .atmo 4 ชั้น
  <Suspense><Journey .../></Suspense>            canvas + overlay
  <div class="journey-veil">                     veil-mist / veil-cloud / veil-limb / veil-flash
  <header class="site-header">                   brand, nav 4 ลิงก์, ปุ่มติดต่อ, ปุ่มเมนู
  <aside class="chapter-rail">                   4 จุด + เส้นทาง + ขีด milestone
  <main>
    <section id="ground">      hero + .landscape-window + .hero-bottom + <ClimbNote/>
    <Climb/>                   id="toolkit"  ช่วงไต่เขา (90svh)
    <section id="mountain">    .chapter-intro + .chapter-content
    <Travel to=sky/>           96svh (55svh มือถือ)
    <section id="sky">         .chapter-intro + การ์ดโปรเจกต์ลอย
    <Travel to=space/>         80svh
    <section id="space">       .chapter-intro + .chapter-content + footer
  </main>
  <div class="journey-status">                   ชื่อบท · caption | altimeter | ปุ่มพัก
  <ProjectDialog/>
</div>
```

### 6.1 Component ย่อย

| Component | หน้าที่ |
|---|---|
| `Toolkit` | ตารางทักษะธรรมดา ใช้แทนการ์ด 3D เมื่อไม่มี WebGL มี stagger reveal ด้วย `IntersectionObserver` |
| `ClimbNote` | ป้ายปิดท้ายบทพื้นดิน บอกว่าการ์ดจะโผล่ระหว่างไต่เขา |
| `Climb` | ช่วงสูง 90svh ที่ฉากเต็มจอ มี `<ul class="sr-only">` ให้ screen reader อ่านทักษะได้ |
| `ChapterMark` | เลขบทขนาดใหญ่แบบเส้นขอบ + ชื่อบท + "สิ่งที่เก็บมาแล้ว" (`travelGains`) |
| `Travel` | หน้าจอเต็มระหว่างบท มีแค่ `ChapterMark` แบบ `position: sticky` |
| `SceneLegend` | แถบท้ายบท อธิบายว่าวัตถุในฉากหมายถึงอะไร hover แล้ววัตถุนั้นเด้ง |
| `ProjectCover` | ปกการ์ด ตรวจรูปแนวตั้งด้วย `naturalHeight > naturalWidth` แล้ววางบนสำเนาเบลอ |
| `ProjectArt` | ภาพจำลองวาดด้วย CSS ล้วน สำหรับโปรเจกต์ที่ไม่มีภาพหน้าจอ |
| `Gallery` | แกลเลอรีใน dialog: ปุ่มซ้ายขวา คีย์ลูกศร ปัดนิ้ว แถบ thumbnail |
| `ProjectDialog` | `<dialog>` + `showModal()` ล็อก scroll ของ body คืน focus ตอนปิด ปิดด้วยคลิกพื้นหลัง |

### 6.2 State ทั้งหมดของ App

`active` (บท), `paused`, `menuOpen`, `filter`, `query`, `expanded`, `allWork`, `detail`, `copied`,
`fallback`, `pointed`, `pulse` ไม่มี state ที่เปลี่ยนตามการเลื่อนนอกจาก `active`

### 6.3 สะพานจากหน้าเว็บไปฉาก 3D

```ts
// ชี้ค้าง: วัตถุมีป้ายขึ้นและเด้งหนึ่งครั้ง
const point = (id) => ({ onPointerEnter: () => setPointed(id), onPointerLeave: () => setPointed(null) });
<article {...point('flag-0')}>            // timeline -> ธงบนเขา
<button class="work-row" {...point(`work-${i}`)} onFocus=... onBlur=...>   // แถวงาน -> กองหิน
// ตัวกรองที่เลือกอยู่ ทำให้เกาะของหมวดนั้นถูกชี้ค้างไว้
const spot = pointed ?? (filter === filters[0] ? null : `island-${index}`);

// ปฏิกิริยาครั้งเดียว: เพิ่ม count ทุกครั้งที่ยิง
const ping = (id) => setPulse(p => ({ id, count: p.count + 1 }));
ping('balloons');   // กด "สำรวจทั้งหมด" -> ปล่อยบอลลูน 6 ลูก (เฉพาะจอ > 1100px)
ping('contact');    // กดติดต่อ/คัดลอกอีเมล -> ดาวเคราะห์ + ดาวเทียมเด้ง
```

id ที่ใช้ได้กำหนดใน `spots` และ `spotGroups` ของ `Journey.tsx`:
`bench farm path summit balloon planes planet moon-0 moon-1 satellite rocket flag-N work-N island-N`
และกลุ่ม `flags current cairns islands moons contact`

### 6.4 สิ่งที่ App รับกลับจากฉาก

- `onChapter(index)` → `setActive`
- `onProgress(progress)` → เขียน `altimeter.textContent`, `--route`, และ caption (เปลี่ยนเฉพาะเมื่อข้าม milestone)
- `onFallback()` → `setFallback(true)` แสดง `Toolkit` แทนการ์ด 3D และซ่อน caption

---

## 7. ฉาก 3D: `src/Journey.tsx`

Component เดียว ทุกอย่างอยู่ใน `useEffect` ตัวเดียวที่ทำงานครั้งเดียว
prop ที่เปลี่ยนได้ถูกเก็บลง `ref` (`pauseRef`, `spotRef`, `pulseRef`, ...) เพื่อไม่ต้องสร้างฉากใหม่

### 7.1 การตั้งค่า renderer และกล้อง

- `WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' })` ถ้าสร้างไม่ได้ → `setFailed(true)`
- ACES Filmic tone mapping, exposure 1.12, sRGB output, shadow map เปิด
- Environment: `RoomEnvironment` ผ่าน `PMREMGenerator` ขนาด 128, intensity 0.32 (ไม่โหลด HDR)
- **กล้อง Orthographic** มองจากทิศคงที่ `(11, 9, 14)` ห่างจากเป้า 40 หน่วย ได้ภาพแบบ isometric
  - `camera.top = vertical * 1.6`, `camera.bottom = -vertical * 0.4` จุดที่กล้องมองจึงอยู่ค่อนไปด้านล่างของจอ
  - ความกว้างคำนวณจาก aspect ใน `resize()`; จอ ≤ 800px ใช้ framing อีกชุด
- ไฟ: `HemisphereLight` + `DirectionalLight` (ดวงอาทิตย์ ให้เงา) ที่ตามเป้ากล้อง
- เลื่อนตอนเริ่ม: `requestAnimationFrame(setup)` หนึ่งเฟรม เพื่อให้ StrictMode ยกเลิกได้ก่อนจอง GPU

### 7.2 ตัวช่วยสร้างฉาก (ใช้ซ้ำได้ทันทีในเว็บใหม่)

```ts
material(color, glow?)        // cache ต่อสี: MeshStandardMaterial หรือ MeshBasicMaterial (glow)
mesh(geometry, color, pos, parent?, glow?)
box(size, color, pos, parent?)
group(pos, parent?, scale?)
tree(pos, scale, parent?)     // ต้นสน 1 mesh (merge + vertex colors) ลงทะเบียนให้ไหวตามลม
cloud(pos, scale, speed, castShadow?)   // ใช้ geometry เดียวกันทุกก้อน
flag(pos, color, height, parent?)
float(object, amplitude, phase)         // ลงทะเบียนให้ลอยขึ้นลง
```

- `materials: Map<string, Material>` เป็นทะเบียนกลาง ทุกโมดูลย่อยรับ map นี้ไปใส่ material ของตัวเอง
  ตอน unmount จึง dispose ได้ครบในที่เดียว
- `stage` คือ parent เริ่มต้นของวัตถุใหม่: `world` สำหรับพื้นดินและภูเขา แล้วสลับเป็น `upper`
  (กลุ่มที่ยกขึ้น `lift = 4` หน่วย) สำหรับท้องฟ้าและอวกาศ

### 7.3 เนื้อหาของแต่ละบท (แกน y คือความสูง)

| บท | y โดยประมาณ | สิ่งที่สร้าง |
|---|---|---|
| พื้นดิน | −3 ถึง 2 | เกาะทรงกระบอก + กรวยคว่ำ, ต้นไม้ 8 ต้น, `createMountainFarm`, กระท่อม, โต๊ะทดลอง, ป้ายบอกทาง, โคมไฟ, ก้อนหิน |
| ภูเขา | 0 ถึง 14 | `detailedMountain` 5 ลูก (ลูกหลักสูง 14), หิน/ต้นสนแบบ instanced, ดวงอาทิตย์ + ลำแสง (shader), `createWeather`, ทางเดิน switchback, ขั้นหิน, ธง 3 ผืน, เต็นท์, แคมป์ 8 จุด, ธงยอดเขา, กองหิน 7 กอง |
| ท้องฟ้า | 16 ถึง 26 | บอลลูน, เกาะลอย 4 เกาะ + สัญลักษณ์หมวด, เครื่องบินกระดาษ 3 ลำ, แผ่นโค้ด 4 แผ่น, เมฆ 8 + ชั้นเมฆ 5 (มือถือ 2) |
| อวกาศ | 28 ถึง 40 | `createPlanet`, ดวงจันทร์ 2 ดวง, ดาวเทียม, ดาว 108 ดวง (instanced), ดาวหาง 3 ดวง (ติดกับกล้อง) |

ภูเขาสร้างด้วยโค้ดทั้งหมด: วนสร้าง vertex เป็นวงตามระดับ ใช้ `mountainRadiusAt()` + `noise3()` ทำสัน
แล้วระบายสีต่อ vertex (หญ้า → หิน → ชั้นตะกอน → มอส → หิมะตาม `mountainSnowline`)
ตำแหน่งวางของบนเขาได้จาก `slopePoint()` ที่ raycast ใส่สามเหลี่ยมจริง **ครั้งเดียวตอนเริ่ม**

### 7.4 ตัวละครที่เดินทางตลอดเรื่อง (runner)

- `route: [c, x, y, z][]` คือ keyframe ที่ `c` เป็น progress **หลังผ่าน `travel()` แล้ว** (สเกลเดียวกับกล้อง)
  การผูก route กับ easing ของกล้องทำให้ตัวละครอยู่ในแถบฉากที่มองเห็นเหนือการ์ดเนื้อหาเสมอ
- ผ่านจุดทั้งหมดด้วย `CatmullRomCurve3` แบบ centripetal
- ช่วงบิน: ตำแหน่งมาจาก `flight.sample()` / `spaceFlight.sample()` (Bezier) แทน route
- ท่าทาง **คำนวณจากระยะทางที่เคลื่อนจริง ไม่ใช่เวลา**: `advanceRunStride(stride, distance, dt, ...)`
  เลื่อนเร็วก็ก้าวเร็ว หยุดเลื่อนก็หยุดก้าว จำกัดสูงสุด 2 รอบก้าวต่อวินาที
- เอนตัวต้านลมตาม `weather.lean`, pose นั่งเมื่อ `boarding > 0`
- `createPopTriggers()` ยิงเหตุการณ์ครั้งเดียวเมื่อ progress **ข้ามขึ้น** ผ่าน key (ป้ายแคมป์เด้ง ธงเด้ง ตัวละครกระโดดดีใจ)
  การเรียกครั้งแรกไม่ยิงอะไร เปิดหน้ากลางทางจึงไม่มีอะไรเด้งพร้อมกัน

`Traveler.ts`: ตัวละครเดียว มีข้อต่อ (สะโพก เข่า ไหล่ ศอก) ชุด 4 แบบ (`student`, `worker`, `professional`,
`astronaut`) สร้าง geometry เก็บไว้ล่วงหน้าทุกแบบ แล้วสลับ `mesh.geometry` เมื่อข้ามเกณฑ์ความสูง
เลื่อนย้อนกลับก็เปลี่ยนชุดกลับได้ ไม่มีการสร้าง geometry ระหว่างเล่น

### 7.5 HTML ที่ตามตำแหน่งในฉาก 3D

Journey เรนเดอร์ `.skill-overlay` ที่มีการ์ดทักษะและป้ายวัตถุเป็น DOM ธรรมดา แล้วหลัง `renderer.render()`
ทุกครั้งจะ project ตำแหน่งโลกเป็นพิกัดจอ เขียน `transform` / `opacity` / `visibility` ลง style โดยตรง

```ts
projected.copy(anchor).applyMatrix4(world.matrixWorld).project(camera);
const x = ((projected.x + 1) / 2) * width;
const y = ((1 - projected.y) / 2) * height;
node.style.transform = `translate3d(${x}px, ${y}px, 0) ...`;
```

**การ์ดทักษะ** (`updateSkillCards`):

- โผล่ทีละคู่ (ซ้าย + ขวา) ตามค่า altimeter fade เข้าในช่วง 20 M ก่อนถึงค่า
- สิ่งที่การ์ด "ควรเป็น" มาจากตำแหน่งเลื่อนล้วน ๆ ส่วนค่าที่แสดงจริง ease ตามด้วย time constant 180 ms
- จัดวางจากใบใหม่สุดก่อน ใบเก่าถูกดันลง หรือย้ายไปคอลัมน์นอกเมื่อจอกว้างพอ ใบที่ล้นขอบล่างจางออกตามระยะที่ล้น
- ความสูงและจำนวนแถวของ chip วัดไว้ตอน `resize` และหลัง `document.fonts.ready` ไม่อ่าน layout ทุกเฟรม
- จางออกทั้งหมดที่ progress 0.88–0.94 ก่อนหัวบทภูเขาเข้าจอ

**ป้ายวัตถุ** (`updateLabels`):

- ข้อความอยู่ใน `sceneLabels` ของ `sceneStory.ts` แต่ละป้ายมี `id`, ช่วง `from`–`until`, `title`, `note`, `side`
- แสดงเฉพาะตอนหน้าเว็บชี้อยู่ และเฉพาะในบทของมัน
- ทุก 5 เฟรมใช้ `document.elementFromPoint()` ตรวจว่าจุดและมุมข้อความถูกเนื้อหาทับหรือไม่
  (รายการ selector อยู่ในตัวแปร `cover`) ถ้าด้านที่ต้องการถูกทับจะสลับด้าน ถ้าทับทั้งสองด้านจะซ่อน
- บนจอแคบ ข้อความวางเหนือหรือใต้จุดแทน

> ถ้าเพิ่มแผงเนื้อหาใหม่ที่ทับฉาก ต้องเพิ่ม selector ของแผงนั้นใน `cover` ด้วย ไม่งั้นป้ายจะขึ้นทับเนื้อหา

### 7.6 Frame loop

rAF ตัวเดียวของทั้งหน้า (GSAP ถูกถอดจาก ticker ของตัวเอง แล้ว tick จาก loop นี้) ลำดับในแต่ละเฟรม:

1. ปรับคุณภาพ: ถ้าเฟรมช้าต่อเนื่อง (> 29 ms นานกว่า 90 เฟรม) ลด `pixelRatio` ทีละ 0.2 ไม่ต่ำกว่า 1 เว้นอย่างน้อย 5 วินาที
2. จำกัดอัตราเฟรม: ~60 fps ขณะกล้องหรือตัวละครเคลื่อน, ~30 fps ตอนนิ่ง
3. ข้ามทั้งหมดถ้าแท็บถูกซ่อน
4. `applyProgress()` → กล้อง ease → ตัวละคร ease → อากาศ → สัตว์ → ท่าตัวละคร
5. ถ้าไม่พัก: หมุนโลกเล็กน้อยตาม pointer, `motion.tick(delta)`, หมุนดาวเคราะห์
6. ตรวจ `spot` / `pulse` ที่เปลี่ยน
7. **ถ้า `dirty` เป็น false ก็จบ ไม่เรนเดอร์** (โหมดพักจึงเรนเดอร์เฉพาะตอนเลื่อน)
8. ตั้งกล้อง ไฟ สีเมฆ ลมต้นไม้ → `renderer.render()` → วางการ์ดและป้าย

### 7.7 การเริ่มและการเก็บกวาด

- ก่อนแสดง canvas: `renderer.compileAsync(scene, camera)` แล้วเรนเดอร์ 1 ครั้งใน viewport 1×1 px โดยเปิดทุกวัตถุ
  เพื่ออัปโหลด buffer และ shader ของทุกบทล่วงหน้า บทหลัง ๆ จึงไม่กระตุกตอนเข้าถึงครั้งแรก
- canvas ซ่อนไว้จนเฟรมแรกเสร็จ แล้ว fade เข้าด้วย CSS (`transition: opacity .6s`)
- cleanup: ยกเลิก rAF, ตัด observer และ listener, `motion.dispose()` (gsap.context revert),
  dispose geometry / material / texture / shadow map / renderer ทั้งหมด หลัง `compileAsync` จบแล้วเท่านั้น
- `webglcontextlost` → เข้าโหมด fallback

---

## 8. โมดูลฉากย่อย

ทุกตัวใช้แบบแผนเดียวกัน: รวมชิ้นส่วนเป็น geometry เดียวด้วย `mergeGeometries` ใส่สีเป็น vertex colors
ใช้ material เดียวต่อโมดูล งบ draw call จึงคงที่

| ไฟล์ | สร้างอะไร | draw calls | จุดเด่น |
|---|---|---|---|
| `SceneAssets.ts` | `noise3`, `createRockRelief` (bump 128px), `createCloudGeometry`, `createPlanet`, `createPineCrown`, `batchStaticScene` | — | texture ทั้งหมดสร้างบน CPU ครั้งเดียว ไม่มี request |
| `Traveler.ts` | ตัวละคร + ไฟ key/rim | ~17 | ชุด 4 แบบ cache geometry ไว้ล่วงหน้า |
| `StoryProps.ts` | เซนเซอร์ บอร์ด กองหิน สัญลักษณ์หมวด ดวงจันทร์ บอลลูนที่ปล่อย | 1 ต่อพร็อพ | ตัวช่วย `sculpt()` สำหรับปั้นพร็อพใหม่ |
| `SkyFlight.ts` | เครื่องบิน กระจก ใบพัด นก 5 ตัว | 6 | เส้นทาง `CubicBezierCurve3` |
| `SpaceFlight.ts` | แคปซูล บันได ไอพ่น ดาวหาง 3 ดวง | ~6 | ดาวหางเป็นลูกของกล้อง อยู่ขอบจอเสมอ |
| `Weather.ts` | ฝน น้ำกระเด็น วงน้ำ หิมะ เส้นลม | ≤ 5 | อนุภาคเคลื่อนใน vertex shader, จุดตกจาก raycast ครั้งเดียว |
| `MountainWater.ts` | ทางน้ำ แม่น้ำ น้ำตก | 4 | หาเส้นทางไหลลงเขาครั้งเดียวตอนเริ่ม |
| `MountainFarm.ts` | แปลงผัก นาข้าว รั้ว ชาวสวน | 6 | หยุดขยับเมื่ออยู่นอก frustum |
| `Wildlife.ts` | ผีเสื้อ 3 อินทรี 2 นางนวล 7 | 1 | ปีกทุกข้างเป็น instance ของรูปเดียว |

`batchStaticScene(world, animatedSet)`: หลังสร้างฉากเสร็จ รวม mesh ที่ไม่ขยับและใช้ material เดียวกันเข้าด้วยกัน
แบ่งกลุ่มตามความสูงทีละ 7 หน่วย เพื่อให้บทที่อยู่ไกลยังถูก cull แยกกัน
วัตถุที่ต้องขยับ (ตัวละคร เมฆ ธง ของลอย ฯลฯ) ต้องอยู่ใน `animatedSet` ไม่งั้นจะถูกรวมแล้วขยับไม่ได้

---

## 9. Motion: `src/Flourish.ts`

GSAP ทำ 2 อย่าง:

1. **Scroll driver** (หัวข้อ 5.1)
2. **การเคลื่อนไหวตกแต่ง**
   - `drift(items)` ของลอยขึ้นลงไม่พร้อมกัน (sine, yoyo)
   - `flutter(banners)` ธงสะบัดสลับกัน
   - `pop(target, from)` สปริงด้วย `elastic.out(1.05, 0.62)` 0.9 วินาที
   - `createHop()` กระโดดดีใจครั้งเดียว เล่นตามเวลาจริง
   - `createJump()` timeline กระโดดที่ถูก `seek()` ตามการเลื่อน ให้ทั้งความสูงและ squash/stretch

การตั้งค่าที่ต้องคงไว้:

```ts
gsap.ticker.remove(gsap.updateRoot);   // ถอด GSAP จาก ticker ของตัวเอง
gsap.ticker.lagSmoothing(0);
ScrollTrigger.config({ ignoreMobileResize: true });
// แล้วเดินนาฬิกาเองจาก frame loop เฉพาะตอนไม่พัก
tick(deltaMs) { clock += deltaMs / 1000; gsap.updateRoot(clock); }
```

ผลคือทั้งหน้ามี rAF เดียว และเมื่อผู้ใช้กดพักภาพเคลื่อนไหว ทุก tween หยุดแล้วเล่นต่อจากจุดเดิมได้
ทุก tween และ ScrollTrigger สร้างภายใน `gsap.context` จึงล้างได้ด้วย `context.revert()` คำสั่งเดียว

---

## 10. Design system: `src/style.css`

ลำดับในไฟล์: tokens → base → ชิ้นส่วนร่วม → หน้าเว็บจากบนลงล่าง → breakpoint (กว้างสุดก่อน)
นอกบล็อก breakpoint แต่ละ selector มี rule ของตัวเองที่เดียว

### 10.1 Tokens สองชั้น

**ชั้นพื้นผิวอ่าน** (ตั้งที่ `:root` แล้วแต่ละ section ย้อมใหม่):
`--text-strong --text --text-soft --text-faint --heading-accent --on-dark --forest --leaf --leaf-soft --lime --lime-soft --border --border-soft --surface --surface-raised --fill-soft`

พื้นผิวเดียวกัน 3 ระดับความทึบ:

| token | ใช้กับ |
|---|---|
| `--float` | ป้ายและข้อความที่ลอยบนฉาก (ทึบ ~91%) |
| `--panel` | แผงอ่านเนื้อหา |
| `--panel-solid` | แผงที่ไม่มี blur (มือถือ) |

**ชั้น chrome** (ตั้งที่ `.app[data-chapter=...]` ตามบทที่กล้องอยู่):
`--paper --ink --muted --line --glass --accent --accent-soft --chrome --chrome-solid --chrome-text`

รัศมี: `--r-sm 6px`, `--r-md 12px`, `--r-lg 20px`, `--r-pill 999px` ความสูง header: `--header-height`

### 10.2 ธีมสีต่อบท

| บท | เรื่องสี | accent | สีท้องฟ้าในฉาก (`palette`) |
|---|---|---|---|
| พื้นดิน | เขียวใบไม้บนครีมยามเช้า | `#687e52` | `#f7efd8` |
| ภูเขา | ส้มแดดบนหินอุ่น | `#b2591c` | `#f3cb98` |
| ท้องฟ้า | ฟ้าใสบนขาว | `#2a74b8` | `#9dcdf5` |
| อวกาศ | เขียวมะนาวบนกลางคืน | `#c7ed91` | `#101a2d` → `#070b17` |

วิธีทำธีม: **ไม่เขียน style ใหม่ให้ทุกแผง** แต่ให้ section ย้อม token ชุดเดียวกัน

```css
.sky-section, .travel-to-sky, .app[data-chapter=sky] .project-dialog {
  --text-strong: #1e3550; --heading-accent: #2a74b8; --forest: #1f4d7a; --surface: #f1f7fd; ...
}
```

สีต้องตั้ง 3 ที่ให้ตรงกัน: token ใน CSS, `palette` / `ambience` ใน `Journey.tsx`, และ `themeColors` ใน `App.tsx`

### 10.3 Typography

- `font-family: 'DM Sans', 'IBM Plex Sans Thai', sans-serif`
- `h1`: `clamp(38px, 4.4vw, 65px)`, weight 500, `line-height: 1.35`
- `h2`: `clamp(31px, 3.4vw, 47px)`, weight 500, `line-height: 1.35`
- ภาษาไทยต้องการที่สำหรับสระและวรรณยุกต์ซ้อน: **1.35 คือ line-height ต่ำสุดของหัวข้อ**
- บรรทัดที่สองของหัวข้อใหญ่ใช้ `--heading-accent`
- `.eyebrow`: 11px, weight 600, letter-spacing 1.8px
- เนื้อความ 13–15px, `line-height` 1.7–1.8, `text-wrap: pretty` / `balance`

### 10.4 ชิ้นส่วนร่วม

`.eyebrow` `.status-dot` `.icon-button` `.button` (+ `.primary` `.secondary` `.lime`) `.text-button`
`.tags` `.skill-chips` `.group-icon` `.legend-swatch` `.flag-mark`

### 10.5 แบบแผน layout ของบท

**แบบ A — hero โปร่ง (บท 01):** ไม่มีแผง มีแค่รอยเบลอนุ่มหลังข้อความ (`.hero-copy::before` ใช้ `filter: blur(30px)`)
ตามด้วย `.landscape-window` สูง 48svh ที่ว่างเปล่าเพื่อโชว์ฉาก แล้ว `.hero-bottom` เป็นแผงกระจก

**แบบ B — intro ลอย + แผงอ่าน (บท 02, 04):**

```html
<section class="chapter section-padding">
  <div class="chapter-intro">       <!-- ไม่มีแผง แต่ละก้อนข้อความมีพื้นหลัง --float ของตัวเอง -->
    <div class="chapter-heading"><span class="eyebrow">..</span><span class="altitude">..</span></div>
    <h2>บรรทัดแรก<br><span class="chapter-subtitle">บรรทัดสอง</span></h2>
    <p class="section-description">..</p>
  </div>
  <div class="chapter-content">     <!-- แผงกระจก: --panel + backdrop-filter blur(16px) -->
    ... เนื้อหา ...
    <SceneLegend/>
  </div>
</section>
```

**แบบ C — ทุกชิ้นลอยเอง (บท 03):** `.chapter-content` ไม่มีพื้นหลัง แถบควบคุม การ์ดแต่ละใบ และ legend
ลอยแยกกัน ฉากจึงเห็นได้ระหว่างการ์ด บนจอ ≥ 1101px คอลัมน์กลางของ grid เลื่อนลง 22px

**ช่วงเดินทาง:** `.travel` สูง 80–96svh มีแค่ `ChapterMark` แบบ sticky ชิดซ้าย

**ลายประจำบท:** ขอบบนของแผงวาดเป็นรูปทรงของบท (เนินดิน สันเขา ยอดเมฆ) ด้วย `mask` บนแถบสี `--panel`
ของ pseudo-element จึงเปลี่ยนสีตามธีมเอง

### 10.6 Breakpoints

| เงื่อนไข | สิ่งที่เปลี่ยน |
|---|---|
| `min-width: 1400px` | ป้ายชื่อบทบน rail แสดงค้าง |
| `min-width: 1101px` | บทภูเขา: คอลัมน์อ่านชิดซ้าย กว้าง `min(60%, 800px)` และ **กล้องเลื่อนไปทางขวา** ให้ยอดเขาอยู่กลางที่ว่าง (`sideShift` ใน Journey อ่านขอบขวาของคอลัมน์จาก DOM) |
| `max-width: 1100px` | grid โปรเจกต์ 2 คอลัมน์, แถบควบคุมซ้อนแนวตั้ง |
| `max-width: 900px` | hero / story / space เหลือคอลัมน์เดียว |
| `max-width: 800px` | **ปิด `backdrop-filter` ทุกจุดที่ทับ canvas** ใช้พื้นทึบขึ้นแทน, หยุด animation ของชั้นอากาศขนาดเต็มจอ |
| `max-width: 760px` | header 64px, เมนูเป็น dropdown, ซ่อน rail, grid โปรเจกต์ 1 คอลัมน์, ตัวกรองเป็นแถวปัดได้ |
| `max-width: 600 / 560 / 400px` | ปรับขนาดย่อย |
| `prefers-reduced-motion` | ปิด animation และ transition ทั้งหมด |

เกณฑ์ใน JS ที่ต้องตรงกับ CSS: `mobile` (≤ 800px หรือ pointer coarse), `wide` (> 800px),
`narrow` สำหรับการ์ดและป้าย (< 700px), บอลลูน (> 1100px)

---

## 11. อากาศและการข้ามบท (CSS ล้วน ไม่ใช้ WebGL)

**ชั้น `.atmo`** (หลัง canvas) หนึ่งชั้นต่อบท:

- ส่วนที่นิ่ง (ดวงอาทิตย์ หมอก ลำแสง ทางช้างเผือก) เป็น `background` ของชั้นเอง
- ส่วนที่ขยับเป็น `<i>` แยก ใช้ภาพ SVG จาก `src/assets/air/`
- Journey fade แต่ละชั้นตาม progress และตั้ง `visibility: hidden` ให้ชั้นที่ไม่แสดง
- parallax ใช้ property `translate` กับ `--rise` เพื่อปล่อย `transform` ไว้ให้ animation ลอย
- บทท้องฟ้ามี "ลม": แถบภาพกว้างกว่าจอหนึ่ง tile เลื่อนซ้ายไปหนึ่ง tile พอดี วนไม่มีรอยต่อ
- ไม่ใช้ `filter`, `mask` หรือ `backdrop-filter` ในชั้นเหล่านี้

**ชั้น `.journey-veil`** (หน้า canvas หลังเนื้อหา) เคลื่อนตาม progress เลื่อนย้อนก็เล่นย้อน:

| ช่วง progress | ชิ้น | ภาพ |
|---|---|---|
| 0.86 – 1.00 | `.veil-mist` | แถบหมอกกวาดลง |
| 1.85 – 2.00 | `.veil-cloud` | ก้อนเมฆสูงครึ่งจอ |
| 2.80 – 2.99 | `.veil-limb` + `.veil-flash` | ขอบโค้งชั้นบรรยากาศ แล้วแสงวาบ พร้อม `--warp` ยืดดาว |

ถ้า WebGL ทำงานแบบ software (renderer string มี `swiftshader|llvmpipe|software`)
Journey ตั้ง `data-air="off"` ปิดชั้นทั้งสองชุด เพราะทุกชั้นเต็มจอจะถูกผสมบน CPU

---

## 12. โมเดลข้อมูล (`data/`)

```ts
interface Project {            // personalProjects.ts
  id: string; index: string;
  type: 'WEB APP' | 'MOBILE APP' | 'DESIGN' | 'AI APP & FULL STACK' | 'Landing Page' | 'PORTFOLIO' | 'API';
  title: string; role: string; description: string; date: string;
  image: string;               // '/project/Name1.png' (path ของต้นฉบับ)
  slideImages?: string[];
  technologies: string[];
  githubUrl?; githubUrlFrontend?; githubUrlBackend?; githubUrlNodePullData?; demoUrl?: string;
  colorScheme: ColorScheme; featured?: boolean;
}

interface WorkProject {        // workProject.ts
  title: string; kind: 'Project' | 'Product'; role: string;
  summary: string; description: string;
  technologies: string[]; features: string[];
  icon: string; colorScheme: ColorScheme; demoUrl?: string;
}

interface SkillCategory { name: string; path: string; icon: string; skills: string[]; }
```

- ข้อมูลอ้าง path ของรูปต้นฉบับ (`/project/X.png`) แล้ว `webImage()` ใน App แปลงเป็น
  `/project-web/X.webp` หรือ `/project-web/thumbs/X.webp`
- `category(project)` ใน `sceneStory.ts` จับ `type` ลง 4 หมวดของตัวกรอง = 4 เกาะลอยในฉาก
- **ข้อมูลขับฉาก**: จำนวน `skillCategories` = จำนวนแคมป์, จำนวน `workProjects` = จำนวนกองหิน (สูงสุด 7 ตำแหน่ง),
  จำนวนหมวด = จำนวนเกาะ ตัวเลขบนหน้าเว็บคำนวณจากข้อมูลทั้งหมด ไม่มีเลขที่พิมพ์ตายตัว

---

## 13. Asset pipeline

- `scripts/optimize-images.py` แปลงเฉพาะรูปที่ถูกอ้างใน `personalProjects.ts`
  ตัดพื้นหลังดำของรูปคนด้วย flood fill จาก 4 มุม แล้วกร่อนและเบลอขอบ mask
- `scripts/make-atmosphere.py` วาด SVG แบบ seeded (ผลลัพธ์เปลี่ยนเมื่อแก้สคริปต์เท่านั้น)
  tile ที่ต่อกันไร้รอยต่อเพราะเส้นโค้งทุกเส้นเป็นผลรวมของ sine เต็มคาบตลอดความกว้าง tile
- ฉาก 3D **ไม่มีไฟล์ asset เลย**: geometry, texture, สี สร้างด้วยโค้ดทั้งหมด
- รูปใช้ `loading="lazy"`, `decoding="async"`, ใส่ `width`/`height`, รูป hero ใช้ `fetchPriority="high"`
- เพิ่มโฟลเดอร์รูปต้นฉบับใหม่ ต้องเพิ่มใน `.vercelignore`

---

## 14. กฎด้านประสิทธิภาพ (สาเหตุที่เว็บลื่น)

1. **ไม่ re-render React ตอนเลื่อน** เขียน DOM ตรงผ่าน ref และ CSS variable
2. **เรนเดอร์เมื่อ `dirty` เท่านั้น** และลดเป็น ~30 fps ตอนไม่มีอะไรเคลื่อน หยุดเมื่อแท็บซ่อน
3. **โปรไฟล์มือถือ** ตัดสินครั้งเดียวตอนเริ่ม:

   | | Desktop | Mobile |
   |---|---|---|
   | pixel ratio สูงสุด | 1.75 | 1 |
   | shadow | PCFSoft 1024 | PCF 512 |
   | ผู้ทอดเงา | ~113 | ~20 (เฉพาะภูเขาและตัวละคร) |
   | อนุภาคฝน | 1,100 | 480 |

4. **งบ draw call คงที่**: merge geometry + vertex colors, `InstancedMesh`, `batchStaticScene`
   เกณฑ์ในเทสต์: draw calls < 220, สามเหลี่ยม < 180,000 ต่อบท
5. **งานหนักทำครั้งเดียวตอนเริ่ม**: raycast วางของบนเขา, จุดตกของฝน, เส้นทางน้ำ, texture
   ไม่มี raycast หรือสร้าง geometry ใน frame loop
6. **อนุภาคเคลื่อนใน vertex shader** CPU ส่งแค่ uniform เวลา
7. **ห้าม `backdrop-filter` ทับ canvas บนมือถือ** เบราว์เซอร์ต้องอ่านเฟรม 3D กลับมาเบลอใหม่ทุกเฟรม เป็นสาเหตุหลักของอาการกระตุก
8. **precompile ก่อนแสดง** ด้วย `compileAsync` + เรนเดอร์ 1×1 px
9. **โหลดแบบแบ่งส่วน**: `lazy(() => import('./Journey.tsx'))` + chunk `three` แยก
10. easing ทุกตัวอิงเวลา (`1 - exp(-delta / T)`) ผลจึงเหมือนกันทุกอัตราเฟรม
11. ในโหมด dev มี `canvas.journeyDiagnostics` (calls, triangles, frames, pixelRatio, ...) ให้เทสต์อ่าน

---

## 15. Accessibility และ fallback

- `skip-link`, `aria-label` ภาษาไทย, `aria-current="location"` บน nav และ rail, `aria-pressed`, `aria-live`
- canvas อยู่ใน `<div role="img" aria-label="...">` ที่บรรยายทั้งฉาก; overlay เป็น `aria-hidden`
- ทักษะมีรายการ `sr-only` คู่กับการ์ด 3D
- dialog ใช้ `<dialog>` ของเบราว์เซอร์: ดัก focus ปิดด้วย Esc คืน focus ให้ปุ่มที่เปิด
- ปุ่มพักภาพเคลื่อนไหว + เคารพ `prefers-reduced-motion` (เริ่มต้นเป็นพัก และตามเมื่อค่าระบบเปลี่ยน)
  โหมดพัก: กล้องและการ์ด snap ทันที ไม่มีสปริง ไม่มี parallax ตาม pointer
- ปุ่มเล็กขยายพื้นที่สัมผัสด้วย pseudo-element (`.motion-toggle::after { inset: -10px }`)
- **ไม่มี WebGL**: แสดง `.world-fallback` แทน canvas และ `Toolkit` แทนการ์ด 3D เนื้อหาทุกส่วนยังใช้งานได้

---

## 16. การทดสอบ

`tests/*.spec.ts` มี 2 แบบในไฟล์เดียวกัน:

1. **Logic test** — import โมดูลจาก `src/` มารันใน Node ของ Playwright โดยตรง ไม่เปิดเบราว์เซอร์
   (เช่น ทางเดินมี 2 โค้งพอดี, จังหวะก้าวที่เฟรมเรตต่างกัน, งบสามเหลี่ยมของเมฆ, เส้นทางบินต่อเนื่อง)
   ทำได้เพราะโมดูลฉากเป็นฟังก์ชันล้วนที่ไม่แตะ DOM
2. **Browser test** — เปิดหน้า เลื่อนไปยังบท อ่าน `journeyDiagnostics` ตรวจงบ ถ่ายภาพ ตรวจว่าไม่มี error ของ THREE/WebGL

ข้อควรรู้: headless Chrome กับ swiftshader เรนเดอร์ฉากได้ราว 2 fps ภาพที่ถ่ายหลังเลื่อนทันทีจะเห็นกล้องและป้ายค้างกลางทาง
ให้กดพักภาพเคลื่อนไหวก่อน (กล้อง snap) หรือรอจากจำนวนเฟรมใน `journeyDiagnostics.frames` แทนการรอเวลา
ชั้นอากาศถูกปิดใน swiftshader ถ้าจะดูต้องเปิด Chrome ด้วย GPU จริง

---

## 17. วิธีนำไปสร้างเว็บใหม่ในแนวเดียวกัน

### ขั้นที่ 1 — ออกแบบเรื่องก่อนเขียนโค้ด

กรอกตารางนี้ให้ครบ เพราะทุกไฟล์อ้างถึงมัน:

| ต้องตัดสินใจ | ตัวอย่างในโปรเจกต์นี้ |
|---|---|
| แกนการเดินทาง | แนวตั้ง จากพื้นดินขึ้นอวกาศ |
| จำนวนบทและ id | 4: `ground mountain sky space` |
| หน่วยที่ผู้ชมเห็น | ความสูงเป็นเมตร (`altitudes`) |
| อุปมาของแต่ละบท | วัตถุในฉาก ↔ เนื้อหา (ตารางหัวข้อ 1) |
| ตัวเดินทาง | คน 1 คน เปลี่ยนชุดตามช่วงชีวิต ขึ้นเครื่องบิน ขึ้นยาน |
| สีของแต่ละบท | ท้องฟ้า 1 สี + accent 1 สี ต่อบท |
| สิ่งที่ผ่านระหว่างบท | หมอก เมฆ ขอบชั้นบรรยากาศ |

### ขั้นที่ 2 — ยกโครงมาใช้

ไฟล์ที่ใช้ซ้ำได้เกือบทั้งไฟล์:

- `journeyMath.ts` — แก้ `chapterIds`, `altitudes` (ตัดฟังก์ชันภูเขาออกถ้าไม่ใช้)
- `Flourish.ts` — ใช้ได้ทั้งไฟล์
- `SceneAssets.ts` — `noise3`, `batchStaticScene`, `createCloudGeometry`
- `style.css` — ส่วน Tokens, Base, Shared pieces, Scene chrome, Chapters 02-04, Dialog, Breakpoints
- `App.tsx` — โครง shell: backdrop, Suspense + Journey, veil, header, rail, status, `onProgress`, `point` / `ping`
- `Journey.tsx` — ส่วน setup renderer, ตัวช่วยสร้างฉาก, `applyProgress`, frame loop, `updateLabels`, cleanup

ไฟล์ที่ต้องเขียนใหม่ตามเรื่อง: เนื้อหาใน `data/`, ข้อความใน `sceneStory.ts`, วัตถุของแต่ละบทใน `Journey.tsx`,
โมดูลฉากย่อย, `make-atmosphere.py`

### ขั้นที่ 3 — ลำดับการสร้างที่แนะนำ

1. ทำหน้า HTML/CSS ให้ครบทุกบทก่อน โดยยังไม่มีฉาก (ใช้ไล่สี `--sky-*` เป็นพื้นหลัง)
2. ต่อ scroll driver แล้วแสดง `progress` กับ altimeter ให้ถูกต้อง
3. ใส่ฉาก 3D แบบกล่องหยาบ ๆ ต่อบท ตั้ง `stations` ให้กล้องหยุดถูกที่
4. ปรับ `travel()` และความสูงของช่วง `.travel` ให้จังหวะการเดินทางพอดี
5. เพิ่มตัวเดินทางและ `route`
6. ผูกเนื้อหากับฉาก: `sceneLabels`, `spots`, `SceneLegend`, `point()`
7. ลงรายละเอียดฉาก แล้วเรียก `batchStaticScene`
8. เพิ่มชั้นอากาศและ veil
9. ทำโปรไฟล์มือถือ fallback และเทสต์งบ draw call

### ขั้นที่ 4 — จุดที่ต้องแก้พร้อมกันเมื่อเปลี่ยนจำนวนบท

จำนวนบท 4 ถูกเขียนตายตัวหลายที่ ถ้าใช้ N บท ต้องแก้ทั้งหมดนี้:

| ไฟล์ | สิ่งที่ต้องแก้ |
|---|---|
| `journeyMath.ts` | `chapterIds` (N), `altitudes` (N+1), ค่า `3.7` ท้าย `measureProgress` → `N - 0.3` |
| `Journey.tsx` | `stations`, `palette`, `ambience` (N+1 ตัว); ทุก `Math.min(3, ...)` และ `clamp(..., 0, 3)` → `N - 1`; รายชื่อใน `airs`; เกณฑ์ใน `updateAtmosphere`; selector ของ `layoutObserver` |
| `App.tsx` | `chapters`, `navLinks`, `themeColors`, `travelNotes`, `travelGains`; `clamp(progress, 0, 3) / 3`; `high = 3` ใน `progressAtAltitude`; ตัวหาร `/ 3` ของ `routeTicks` |
| `sceneStory.ts` | ช่วง `from`/`until` ของป้ายแต่ละบท, `milestones` |
| `style.css` | `.app[data-chapter=...]`, บล็อกย้อม token ต่อ section, `.atmo-*`, `.veil-*`, ความสูง `.rail-track` |

แนะนำให้ย้ายค่าเหล่านี้ไปเป็น config เดียว (เช่น `chapters.ts` ที่มี id, altitude, station, สี)
ตั้งแต่เริ่มโปรเจกต์ใหม่ จะแก้ง่ายกว่ามาก

### ขั้นที่ 5 — ถ้าเว็บใหม่ใช้ Next.js

- `App` และ `Journey` ต้องเป็น client component (`'use client'`)
- โหลด Journey ด้วย `dynamic(() => import('./Journey'), { ssr: false })`
- `useState(() => window.matchMedia(...))` ใน App ทำงานตอน render แรก ต้องย้ายไปอ่านใน `useEffect` หรือกันกรณีไม่มี `window`
- โมดูล `Flourish.ts` เรียก `gsap.registerPlugin` ตอน import ต้อง import ฝั่ง client เท่านั้น
- ใช้ `next/font` แทนลิงก์ Google Fonts ได้ แต่ต้องยังเรียก `measureCards()` หลังฟอนต์โหลด

### Checklist ก่อนปล่อย

- [ ] เลื่อนเร็ว เลื่อนย้อน และเปิดหน้ากลางทาง (มี hash) ไม่มีอะไรเด้งผิดจังหวะ
- [ ] กดพักภาพเคลื่อนไหวแล้วจำนวนเฟรมหยุดเพิ่ม และเลื่อนแล้วฉากยัง snap ตาม
- [ ] ปิด WebGL แล้วเนื้อหาทุกส่วนยังอ่านและกดได้
- [ ] จอ 360px ไม่มี scroll แนวนอน การ์ดซ้ายขวาไม่ชนกัน
- [ ] มือถือไม่มี `backdrop-filter` ทับ canvas
- [ ] ป้ายวัตถุไม่ขึ้นทับเนื้อหา (อัปเดต `cover` แล้ว)
- [ ] draw calls และจำนวนสามเหลี่ยมอยู่ในงบทุกบท
- [ ] สี 3 ที่ตรงกัน: CSS tokens, `palette`, `themeColors`
- [ ] unmount แล้วไม่มี geometry, material, listener หรือ tween ค้าง
