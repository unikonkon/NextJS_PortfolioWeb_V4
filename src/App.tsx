import { lazy, Suspense, useLayoutEffect, useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowDown, ArrowRight, ArrowUp, BookOpen, Check, ChevronDown, ChevronLeft, ChevronRight, Code2, Copy, Download, Github, Linkedin, Mail, Menu, Mountain, Pause, Play, X } from 'lucide-react';
import { projects } from '../data/personalProjects';
import { workExperience, workProjects } from '../data/workProject';
import { ProjectBrowser, ProjectDialog, useCatalog } from './Projects';
import { skillCategories } from '../data/skillCategories';
import { measureProgress, altitudeAt, chapterIds, clamp, formatAltitude } from './journeyMath';
import { filters, milestones } from './sceneStory';

const Journey = lazy(() => import('./Journey.tsx'));
// Source files live in public/ (person1.jpg, person.png, image1.jpg, project/*.png); the web-sized
// copies below are produced by `python3 scripts/optimize-images.py`.
const resumeUrl = encodeURI('/Resume — Suthep Jantawee  Software Developer.pdf');
const resumeFileName = 'Suthep-Jantawee-Resume.pdf';
const photos = { portrait: '/photos/suthep-portrait.webp', outdoor: '/photos/suthep-outdoor.webp', presenting: '/photos/suthep-presenting.webp' };
// Browser chrome colour per chapter: the --chrome-solid tokens in style.css.
const themeColors = { ground: '#f4f7ed', mountain: '#f3f0ea', sky: '#f1f7fd', space: '#172c3d' };
const chapters = [
  { id: 'ground', label: 'พื้นดิน', en: 'THE BEGINNING', altitude: '000 M', legend: [['#e8d8b4', 'กระท่อม', 'บ้านหลังเล็กที่บรรทัดแรกของโค้ดถูกเขียนขึ้น', ''], ['#c7ed91', 'โต๊ะทดลอง', 'รากฐานจากวิศวกรรมอิเล็กทรอนิกส์ IoT และ Arduino', 'bench'], ['#8bb9a0', 'แปลงผัก', 'โครงงาน IoT ที่ทำเพื่อแก้ปัญหาให้เกษตรกร มีเสาเซนเซอร์ปักอยู่', 'farm'], ['#d9c9a2', 'ทางเดิน', 'เส้นทางที่ทอดขึ้นสู่ภูเขาลูกแรกของสายอาชีพ', 'path']] },
  { id: 'mountain', label: 'ภูเขา', en: 'THE CLIMB', altitude: '2,400 M', legend: [['#e8c46a', 'ธงตามทาง', 'แต่ละก้าวในสายอาชีพ 2020 · 2022 · 2023', 'flags'], ['#c7ed91', 'ยอดเขา', 'ธงสีเขียวคือตำแหน่งปัจจุบันที่ iApp Technology', 'summit'], ['#b9b3a2', 'กองหิน 7 กอง', 'โปรเจกต์จากงานจริงทั้ง 7 ชิ้น เรียงตามทางขึ้นเขา', 'cairns']] },
  { id: 'sky', label: 'ท้องฟ้า', en: 'THE EXPLORATION', altitude: '12,000 M', legend: [['#db9872', 'บอลลูน', 'ไอเดียที่ปล่อยให้ลอยออกไปทดลอง', 'balloon'], ['#a4b780', 'เกาะลอย 4 เกาะ', 'หมวดของโปรเจกต์ทั้ง 4 หมวด แต่ละเกาะมีสัญลักษณ์ของหมวดนั้น', 'islands'], ['#fbfbf4', 'เครื่องบินกระดาษ', 'การทดลองเล็ก ๆ ที่ปล่อยออกไปดูว่าอะไรบินได้', 'planes']] },
  { id: 'space', label: 'อวกาศ', en: 'THE NEXT FRONTIER', altitude: '100 KM', legend: [['#9aab90', 'ดาวเคราะห์', 'โลกใบใหม่ที่กำลังสำรวจ', 'planet'], ['#d6926d', 'ยานอวกาศ', 'ขึ้นยานแล้วออกเดินทางสู่บทถัดไปของการทำงาน', 'rocket'], ['#5f7fb0', 'ดาวเทียม', 'เปิดรับสัญญาณเสมอ ทักมาคุยกันได้เลย', 'satellite'], ['#c6edff', 'ดาวหาง', 'ความคิดใหม่ที่เดินทางผ่านเข้ามา', ''], ['#c0ac8f', 'ดวงจันทร์ 2 ดวง', 'สองหัวข้อที่กำลังเรียนรู้เพิ่มเติม', 'moons']] },
] as const;
const workBySlug = Object.fromEntries(workProjects.map(item => [item.slug, item]));
const skillExamples = [['React', 'hub-of-talent'], ['TypeScript', 'nbtc-drone'], ['Node.js', 'ekyb'], ['PostgreSQL', 'act']];
// Journey progress at which the altimeter reaches an altitude, for the ticks on the route beside the page.
function progressAtAltitude(metres: number) {
  let low = 0, high = 3;
  for (let step = 0; step < 40; step++) { const middle = (low + high) / 2; if (altitudeAt(middle) < metres) low = middle; else high = middle; }
  return (low + high) / 2;
}
const routeTicks = milestones.filter(item => ![0, 2400, 12000, 100000].includes(item.metres)).map(item => progressAtAltitude(item.metres) / 3);

const navLinks = [['ground', 'หน้าแรก'], ['toolkit', 'ทักษะ'], ['mountain', 'ประสบการณ์'], ['sky', 'งานส่วนตัว'], ['space', 'ติดต่อ']] as const;
const email = 'bananammm0001@gmail.com';
const toolCount = new Set(skillCategories.flatMap(category => category.skills)).size;
const campCount = Math.ceil(skillCategories.length / 2);
const compactQuery = '(max-height: 550px), (max-width: 359px)';
const social = <div className="hero-social">
  <a href="https://github.com/unikonkon" target="_blank" rel="noreferrer"><Github size={17} /> GitHub</a>
  <a href="https://www.linkedin.com/in/suthep-jantawee" target="_blank" rel="noreferrer"><Linkedin size={17} /> LinkedIn</a>
</div>;

function SkillGroup({ item, index }: { item: typeof skillCategories[number]; index: number }) {
  return <div className="toolkit-group" style={{ '--i': index } as CSSProperties}>
    <div className="group-head"><span className="group-icon" aria-hidden="true">{item.icon}</span><h4>{item.name}</h4><span className="group-count">{item.skills.length}</span></div>
    <ul className="skill-chips">{item.skills.map(skill => <li key={skill}>{skill}</li>)}</ul>
  </div>;
}

function Climb({ grid }: { grid: boolean }) {
  const [camp, setCamp] = useState(0);
  return <div className="travel climb" id="skill-list">
    {grid ? <div className="toolkit in-view"><div className="toolkit-grid">
      {skillCategories.map((item, index) => <SkillGroup item={item} index={index} key={item.name} />)}
    </div></div> : <>
      <div className="climb-head" aria-hidden="true"><ChapterMark to={chapters[1]} /></div>
      <div className="camp-slider">
        <div className="camp-controls">
          <button aria-label="จุดพักก่อนหน้า" disabled={!camp} onClick={() => setCamp(camp - 1)}><ChevronLeft /></button>
          <span aria-live="polite">จุดพัก {camp + 1} จาก {campCount}</span>
          <button aria-label="จุดพักถัดไป" disabled={camp === campCount - 1} onClick={() => setCamp(camp + 1)}><ChevronRight /></button>
        </div>
        {skillCategories.slice(camp * 2, camp * 2 + 2).map((item, index) => <SkillGroup item={item} index={index} key={item.name} />)}
      </div>
      <ul className="sr-only all-skills">{skillCategories.map(item => <li key={item.name}>{item.name}: {item.skills.join(', ')}</li>)}</ul>
    </>}
  </div>;
}

function SceneLegend({ chapter, point }: { chapter: typeof chapters[number]; point: (id: string | null) => void }) {
  const [selected, setSelected] = useState('');
  return <details className="scene-legend" onToggle={e => { if (!e.currentTarget.open) { setSelected(''); point(null); } }}>
    <summary>สำรวจฉาก{chapter.label}</summary>
    <ul>{chapter.legend.map(([color, name, meaning, spot]) => <li key={name}>
      <span className="legend-swatch" style={{ background: color }} aria-hidden="true" />
      <span>{spot ? <button className="legend-button" aria-pressed={selected === spot}
        onPointerEnter={e => { if (e.pointerType === 'mouse') point(spot); }}
        onPointerLeave={() => point(selected || null)} onFocus={() => point(spot)}
        onBlur={() => { setSelected(''); point(null); }} onClick={() => {
          const id = selected === spot ? '' : spot;
          setSelected(id); point(id || null);
        }}>{name}</button> : <strong>{name}</strong>} {meaning}</span>
    </li>)}</ul>
  </details>;
}

const travelNotes = ['', 'ออกจากพื้นดิน มุ่งหน้าขึ้นภูเขา', 'ข้ามยอดเขา ปล่อยไอเดียให้ลอยขึ้นฟ้า', 'ขึ้นยาน พ้นชั้นบรรยากาศ สู่โลกใบต่อไป'];

// What the traveller carries into each chapter: a heading, then the numbers from the chapters behind.
const travelGains = [[], ['เก็บระหว่างทาง', `${toolCount} เครื่องมือ`, `${skillCategories.length} หมวด`], ['เก็บมาแล้ว', '2 ตำแหน่งงาน', `${workProjects.length} โปรเจกต์`, '4+ ปี'], ['เก็บมาแล้ว', `${projects.length} โปรเจกต์ทดลอง`, `${filters.length - 1} หมวด`]];

// The mark of a chapter break: a large outlined chapter number beside the name of the chapter ahead. It keeps to one
// side, so the 3D scene stays uncovered while the traveller moves on.
function ChapterMark({ to }: { to: typeof chapters[number] }) {
  const index = chapters.indexOf(to);
  const [heading, ...gains] = travelGains[index];
  return <div className="chapter-mark"><span className="chapter-number">0{index + 1}</span><div className="chapter-mark-text"><span className="travel-label"><ArrowUp size={12} /> บทที่ {index + 1} · เดินทางสู่{to.label}</span><strong>{to.label}<span>{to.en} · {to.altitude}</span></strong><small>{travelNotes[index]}</small><ul className="chapter-gains"><li>{heading}</li>{gains.map(item => <li key={item}>{item}</li>)}</ul>{index > 1 && <a className="jump" href={`#${to.id}`}>ไปบทถัดไป <ArrowDown size={15} /></a>}</div></div>;
}

// Keep a direct link available during the flight.
function Travel({ to }: { to: typeof chapters[number] }) {
  return <div className={`travel travel-to-${to.id}`}><ChapterMark to={to} /></div>;
}

export default function App() {
  const [active, setActive] = useState<string>(chapterIds[0]);
  const [paused, setPaused] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [menuOpen, setMenuOpen] = useState(false);

  const catalog = useCatalog();
  const { filter, detail, open } = catalog;
  // On a direct visit the browser can look for the fragment before React mounts its target.
  useLayoutEffect(() => {
    const target = document.getElementById(location.hash.slice(1));
    if (!target || window.scrollY || new URLSearchParams(location.search).has('project')) return;
    target.scrollIntoView({ behavior: 'instant', block: 'start' });
  }, []);
  const [reading, setReading] = useState(() => {
    try { return localStorage.getItem('portfolio-reading') === '1'; } catch { return false; }
  });
  const [compact, setCompact] = useState(() => matchMedia(compactQuery).matches);
  const [showSkills, setShowSkills] = useState(false);
  const [atToolkit, setAtToolkit] = useState(false);
  const toolkitStart = useRef(Infinity);
  useLayoutEffect(() => {
    const update = () => {
      const note = document.getElementById('toolkit')!;
      toolkitStart.current = note.getBoundingClientRect().top + window.scrollY;
    };
    const observer = new ResizeObserver(update);
    observer.observe(document.getElementById('ground')!);
    update();
    return () => observer.disconnect();
  }, []);
  const [allWork, setAllWork] = useState(() => Boolean(detail && !('id' in detail)));
  const [copyError, setCopyError] = useState(false);
  const emailText = useRef<HTMLSpanElement>(null);
  const menu = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const [copied, setCopied] = useState(false);
  const [fallback, setFallback] = useState(false);

  const simple = reading || fallback;
  const grid = simple || compact || showSkills;
  // What the page points at in the 3D scene: `pointed` while the pointer is on a timeline entry, work row, legend
  // item or learning topic; a chosen project filter keeps its island highlighted; `pulse` is a one-off reaction.
  const [pointed, setPointed] = useState<string | null>(null);
  const [pulse, setPulse] = useState({ id: '', count: 0 });
  const ping = useCallback((id: string) => setPulse(previous => ({ id, count: previous.count + 1 })), []);
  const spot = pointed ?? (filter === filters[0] ? null : `island-${filters.indexOf(filter) - 1}`);
  const point = (id: string) => ({ onPointerEnter: () => setPointed(id), onPointerLeave: () => setPointed(null) });
  const onFallback = useCallback(() => setFallback(true), []);
  const copyTimeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const altimeter = useRef<HTMLSpanElement>(null);
  const caption = useRef<HTMLSpanElement>(null);
  const route = useRef<HTMLSpanElement>(null);
  const milestone = useRef(0);
  const currentChapter = chapters.find(chapter => chapter.id === active)!;

  // The 3D journey reports which chapter the camera is in; the altimeter is written straight to the DOM so scrolling never re-renders the app.
  // Its JSX seed stays constant so changing the chapter label cannot overwrite the live altitude.
  const onChapter = useCallback((index: number) => setActive(chapterIds[index]), []);
  const onProgress = useCallback((progress: number) => {
    setAtToolkit(window.scrollY + window.innerHeight * 0.38 >= toolkitStart.current && progress < 1);
    const altitude = window.scrollY <= 0 ? 0 : altitudeAt(progress);
    if (altimeter.current) altimeter.current.textContent = altitude ? formatAltitude(altitude) : '000 M';
    route.current?.style.setProperty('--route', (clamp(progress, 0, 3) / 3).toFixed(4));
    // The caption beside the altimeter changes only when the displayed altitude passes a milestone.
    const shown = Math.round(altitude / 10) * 10;
    let index = 0;
    while (index < milestones.length - 1 && milestones[index + 1].metres <= shown) index++;
    if (index !== milestone.current && caption.current) {
      milestone.current = index;
      caption.current.textContent = milestones[index].text;
    }
  }, []);

  useEffect(() => () => clearTimeout(copyTimeout.current), []);
  // The mobile browser bar matches the header, which turns dark in the space chapter.
  useEffect(() => { document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeColors[active as keyof typeof themeColors] ?? themeColors.ground); }, [active]);
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setPaused(preference.matches);
    preference.addEventListener('change', sync);
    return () => preference.removeEventListener('change', sync);
  }, []);
  useEffect(() => {
    const media = matchMedia(compactQuery);
    const update = () => setCompact(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  useEffect(() => {
    if (!menuOpen) return;
    const outside = (e: Event) => {
      if (e.target instanceof Node && !menu.current?.contains(e.target) && !toggle.current?.contains(e.target)) setMenuOpen(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setMenuOpen(false); toggle.current?.focus(); }
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      document.removeEventListener('keydown', key);
    };
  }, [menuOpen]);

  // The static layout has no WebGL scroll driver. Keep the same chapter and route information.
  useLayoutEffect(() => {
    if (!simple) return;
    const update = () => {
      const progress = measureProgress();
      onChapter(clamp(Math.floor(progress + 0.15), 0, 3));
      onProgress(progress);
    };
    const observer = new ResizeObserver(update);
    observer.observe(document.body);
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [simple, onChapter, onProgress]);

  function switchReading() {
    const anchor = document.getElementById(atToolkit ? 'toolkit' : active);
    const before = anchor?.getBoundingClientRect().top ?? 0;
    setReading(!simple);
    setPointed(null);
    if (fallback) setFallback(false);
    try { localStorage.setItem('portfolio-reading', simple ? '0' : '1'); } catch { /* Storage is optional. */ }
    requestAnimationFrame(() => {
      if (anchor && scrollY > 0) window.scrollBy({ top: anchor.getBoundingClientRect().top - before, behavior: 'instant' });
    });
  }

  async function copyEmail() {
    clearTimeout(copyTimeout.current);
    setCopyError(false);
    setCopied(false);
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      ping('contact');
      copyTimeout.current = setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopyError(true);
      if (emailText.current) window.getSelection()?.selectAllChildren(emailText.current);
    }
  }

  useEffect(() => {
    if (detail && 'slug' in detail && workProjects.indexOf(detail) >= 4 && !history.state?.dialog) setAllWork(true);
  }, [detail]);

  const navActive = atToolkit ? 'toolkit' : active;
  const legend = (index: number) => !simple && <SceneLegend chapter={chapters[index]} point={setPointed} />;
  return <div className={`app ${paused || simple ? 'motion-paused' : ''} ${simple ? 'reading' : ''} ${grid ? 'skills-grid' : ''}`} data-chapter={active}>
    <a className="skip-link" href="#main">ข้ามไปเนื้อหา</a>
    {simple ? <div className={fallback ? 'world-fallback static-world' : 'static-world'} aria-hidden="true" /> : <>
    {/* The air of each chapter, behind the 3D scene: Journey fades and shifts these layers with the scroll position. */}
    <div className="journey-backdrop" aria-hidden="true">
      <div className="atmo atmo-ground"><i className="low-clouds" /><i className="hills" /></div>
      <div className="atmo atmo-mountain"><i className="ridge" /><i className="mist" /></div>
      <div className="atmo atmo-sky"><i className="rays" /><i className="cirrus" /><i className="jet" /><i className="cloud-far" /><i className="balloon b1" /><i className="balloon b2" /><i className="balloon b3" /><i className="cloud-sea" /></div>
      <div className="atmo atmo-space"><i className="twinkle" /><i className="twinkle late" /></div>
    </div>
    <Suspense fallback={<div className="journey-stage scene-loading" aria-hidden="true"></div>}><Journey paused={paused} spot={spot} pulse={pulse} onChapter={onChapter} onProgress={onProgress} onFallback={onFallback} /></Suspense>
    {/* What the traveller passes through between chapters, in front of the scene and behind the page content:
        a band of mist on the climb, a cloud bank on the way to the sky, the edge of the atmosphere before space. */}
    <div className="journey-veil" aria-hidden="true"><i className="veil-mist" /><i className="veil-cloud" /><i className="veil-limb" /><i className="veil-flash" /></div>
    </>}

    <header className="site-header">
      <a className="brand" href="#ground" aria-label="Suthep กลับจุดเริ่มต้น"><span className="brand-icon"><Mountain size={21} strokeWidth={1.7} /></span>suthep<span className="brand-period">.</span></a>
      <button ref={toggle} className="menu-toggle icon-button" aria-label={menuOpen ? 'ปิดเมนู' : 'เปิดเมนู'} aria-expanded={menuOpen} aria-controls="main-menu" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X /> : <Menu />}</button>
      <nav ref={menu} id="main-menu" className={menuOpen ? 'main-nav open' : 'main-nav'} aria-label="เมนูหลัก" onClick={() => setMenuOpen(false)}>
        {navLinks.map(([id, label]) => <a key={id} href={`#${id}`} className={navActive === id ? 'active' : undefined}
          aria-current={navActive === id ? 'location' : undefined}>{label}{id === 'sky' && <> <span>{projects.length}</span></>}</a>)}
        <div className="menu-social">{social}</div>
      </nav>
      <div className="header-actions">
        <div className="journey-status">
          <span className="journey-chapter-label">{atToolkit ? 'ทักษะ' : currentChapter.label}<span className="journey-chapter-en"> · {currentChapter.en}</span>
            <span className="journey-caption"> · <span ref={caption}>{milestones[0].text}</span></span>
          </span>
          <span className="altimeter"><span ref={altimeter}>{chapters[0].altitude}</span></span>
          {!simple && <button className="motion-toggle" title={paused ? 'เปิดภาพเคลื่อนไหว' : 'หยุดภาพเคลื่อนไหว'}
            aria-label={paused ? 'เปิดภาพเคลื่อนไหว' : 'หยุดภาพเคลื่อนไหว'} aria-pressed={paused} onClick={() => setPaused(!paused)}>
            {paused ? <Play size={13} /> : <Pause size={13} />}
          </button>}
        </div>
        <button className="reading-toggle" onClick={switchReading} aria-pressed={simple}
          aria-label={simple ? 'กลับสู่ฉาก 3D' : 'โหมดอ่าน'} title={simple ? 'กลับสู่ฉาก 3D' : 'โหมดอ่าน'}>
          {simple ? <Mountain size={18} /> : <BookOpen size={18} />}<span>{simple ? 'ฉาก 3D' : 'โหมดอ่าน'}</span>
        </button>
        <a className="header-contact" href={`mailto:${email}`} aria-label="ส่งอีเมลถึงสุเทพ"><Mail size={17} /><span>ส่งอีเมล</span></a>
      </div>
    </header>

    <aside className="chapter-rail" aria-label="เลือกบทของเรื่อง">
      <span className="rail-track" ref={route} aria-hidden="true">
        {routeTicks.map(position => <i key={position} style={{ top: `${(position * 100).toFixed(2)}%` }} />)}
      </span>
      {chapters.map((chapter, index) => <a key={chapter.id} href={`#${chapter.id}`} className={active === chapter.id ? 'active' : ''}
        aria-current={active === chapter.id ? 'location' : undefined}>
        <span className="rail-label">{chapter.label} · {navLinks.find(([id]) => id === chapter.id)?.[1]}</span><span className="rail-dot" />
      </a>)}
    </aside>

    <main id="main">
      <section id="ground" className="ground-section chapter">
        <div className="hero-stage">
          <div className="hero-layout">
            <div className="hero-copy">
              {!simple && <div className="studio-byline"><img src={photos.portrait} alt="สุเทพ จันทวี" width="44" height="44" /><span>SUTHEP JANTAWEE<small>01 / 04 · BASE CAMP</small></span></div>}
              <span className="opportunity-pill"><span className="status-dot" /> พร้อมเปิดรับโอกาสร่วมงานใหม่</span>
              <h1>สุเทพ จันทวี<span>Full Stack Developer</span></h1>
              <p className="hero-description">จากโค้ดบรรทัดแรก สู่เว็บ แอป และระบบที่ใช้งานได้จริง</p>
              <p className="hero-stack">React · Next.js · Node.js · PostgreSQL</p>
              <div className="hero-facts">
                <span><strong>4+</strong> ปีประสบการณ์</span>
                <a href="#work"><strong>{workProjects.length}</strong> งานบริษัท</a>
                <a href="#sky"><strong>{projects.length}</strong> งานส่วนตัว</a>
              </div>
              <div className="hero-actions">
                <a className="button primary" href="#sky">ดูผลงาน <ArrowRight size={17} /></a>
                <a className="button secondary" href={resumeUrl} download={resumeFileName}>ดาวน์โหลดเรซูเม่ <Download size={16} /></a>
              </div>
              <div className="hero-shortcuts">{social}<a href="#toolkit">เริ่มเดินทาง <ArrowDown size={15} /></a></div>
            </div>
            <figure className="hero-portrait" aria-label="สตูดิโอของสุเทพกลางป่าสน">
              <span className="portrait-glow" aria-hidden="true" />
              <img src={photos.portrait} alt="สุเทพ จันทวี สวมแว่นตาและถือกล้องถ่ายรูป" width={1054} height={1200} fetchPriority="high" decoding="async" />
            </figure>
          </div>
        </div>
        {!simple && <>
          <div className="landscape-window" aria-hidden="true"><span className="trail-cue"><ArrowDown size={15} /> ตามเส้นทางขึ้นเขา</span></div>
          <div className="hero-bottom">{legend(0)}</div>
        </>}
        <div className="climb-note" id="toolkit">
          <span className="eyebrow"><Code2 size={16} /> TOOLKIT</span>
          <h2>เครื่องมือที่ใช้ทำงาน</h2>
          <p>เลือกเทคโนโลยีเพื่อดูงานที่ใช้จริง</p>
          <div className="core-skills">{skillExamples.map(([label, slug]) =>
            <button key={label} onClick={e => open(workBySlug[slug], e.currentTarget)} aria-haspopup="dialog">{label}<ArrowRight size={14} /></button>)}</div>
          <p>{toolCount} รายการใน {skillCategories.length} หมวด{!grid && ' · สำรวจทีละ 2 หมวดตามทางขึ้นเขา'}</p>
          <div className="skill-actions">
            {!simple && !compact && <button aria-controls="skill-list" aria-expanded={showSkills} onClick={() => setShowSkills(!showSkills)}>
              {showSkills ? 'กลับสู่เส้นทาง' : `ดูครบ ${skillCategories.length} หมวด`} <ChevronDown size={16} className={showSkills ? 'rotate' : ''} />
            </button>}
            <a href="#mountain">ไปที่ประสบการณ์ <ArrowDown size={15} /></a>
          </div>
        </div>
      </section>
      <Climb grid={grid} />
      <section id="mountain" className="mountain-section chapter section-padding">
        <div className="chapter-intro">
          <span className="eyebrow">02 / ภูเขา · ประสบการณ์ทำงาน</span>
          <h2>เติบโตจากการแก้ปัญหา<br /><span className="chapter-subtitle">ทีละโปรเจกต์ ทีละก้าว</span></h2>
          <p className="section-description">{workExperience.role} · {workExperience.company}<br />{workExperience.period}</p>
          <a className="section-link" href="#work">ดูงานบริษัท {workProjects.length} ชิ้น <ArrowDown size={16} /></a>
        </div>
        <div className="chapter-content">
          <div className="story-layout">
            <div className="timeline">
              <article {...point('flag-0')}>
                <span className="timeline-year">2015 – 2020</span>
                <h3>วิศวกรรมอิเล็กทรอนิกส์</h3>
                <p>มหาวิทยาลัยเทคโนโลยีสุรนารี</p>
                <p className="muted">เริ่มจาก IoT, Arduino และ ESP8266 ลงมือทำโครงงานเพื่อแก้ปัญหาให้เกษตรกร</p>
              </article>
              <article {...point('flag-1')}>
                <span className="timeline-year">มี.ค. 2022 – ธ.ค. 2022</span>
                <h3>Frontend Developer</h3><p>Vertobase Company</p>
                <p className="muted">พัฒนาหน้าเว็บและแอปด้วย React, Next.js และ Flutter รวมถึงระบบเข้าใช้ Zignway App ด้วย PIN</p>
              </article>
              <article {...point('current')}>
                <span className="timeline-year">{workExperience.period}</span>
                <h3>{workExperience.role}</h3><p>{workExperience.company}</p>
                <p className="muted">ดูแลตั้งแต่หน้าเว็บ API และฐานข้อมูล ไปจนถึงระบบนำเข้าข้อมูล CI/CD และแอปเดสก์ท็อป</p>
              </article>
            </div>
            <div className="mountain-visual">
              <figure className="story-photo"><img src={photos.presenting} alt="สุเทพกำลังนำเสนอระบบในห้องประชุม" width={1600} height={1200} loading="lazy" decoding="async" />
                <figcaption>นำเสนอสถาปัตยกรรม API และสาธิตระบบให้ลูกค้า</figcaption></figure>
              <p className="field-note">“เข้าใจปัญหาให้ลึก แล้วค่อยสร้างสิ่งที่เรียบง่าย”</p>
            </div>
          </div>
          <div className="work-panel" id="work" tabIndex={-1}>
            <div className="work-heading"><div><span className="eyebrow">งานบริษัท · {workExperience.company}</span><h3>สิ่งที่ผมได้มีส่วนพัฒนา</h3></div></div>
            <div className="highlights">
              <button onClick={e => open(workBySlug.ekyb, e.currentTarget)}>iApp EKYB <strong>5,000 รายการ</strong>ตรวจสอบได้สูงสุดต่อครั้ง <ArrowRight size={16} /></button>
              <button onClick={e => open(workBySlug.act, e.currentTarget)}>ACT <strong>3 แหล่งข้อมูล</strong>รวมข้อมูลจัดซื้อจัดจ้างภาครัฐ <ArrowRight size={16} /></button>
            </div>
            <div className="work-list" id="work-list">
              {(allWork ? workProjects : workProjects.slice(0, 4)).map((project, index) =>
                <button id={`work-${project.slug}`} className="work-row" key={project.title} {...point(`work-${index}`)} aria-haspopup="dialog"
                  onFocus={() => setPointed(`work-${index}`)} onBlur={() => setPointed(null)} onClick={e => open(project, e.currentTarget)}>
                  <span className="work-index">0{index + 1}</span>
                  <div><h4>{project.title}</h4>
                    <span className="work-role">{project.role} <span className={`work-kind kind-${project.kind.toLowerCase()}`}>{project.kind}</span></span>
                    <p className="work-summary">{project.outcome}</p>
                    <div className="tags">{project.stack.map(tech => <span key={tech}>{tech}</span>)}</div>
                  </div>
                  <ArrowRight size={20} />
                </button>)}
            </div>
            <button className="text-button all-work" aria-controls="work-list" aria-expanded={allWork} onClick={() => {
              if (allWork) document.getElementById('work')?.scrollIntoView();
              setAllWork(!allWork);
            }}>{allWork ? 'แสดงน้อยลง' : `แสดงอีก ${workProjects.length - 4} งาน`}<ChevronDown size={16} className={allWork ? 'rotate' : ''} /></button>
          </div>
          {legend(1)}
        </div>
      </section>

      {!simple && <Travel to={chapters[2]} />}
      <section id="sky" className="sky-section chapter section-padding" tabIndex={-1}>
        <div className="chapter-intro">
          <span className="eyebrow">03 / ท้องฟ้า · งานส่วนตัว</span>
          <h2>พื้นที่ทดลอง<span className="chapter-subtitle">ของผม</span></h2>
          <p className="section-description">จากเว็บและแอปมือถือ ไปจนถึง AI และ API เลือกงานเพื่อดูวิธีพัฒนา ทดลองใช้งาน หรืออ่านโค้ด</p>
        </div>
        <div className="chapter-content"><ProjectBrowser catalog={catalog} onPage={() => ping('balloons')} />{legend(2)}</div>
      </section>

      {!simple && <Travel to={chapters[3]} />}
      <section id="space" className="space-section chapter section-padding">
        <div className="chapter-content">
          <div className="space-layout">
            <div className="space-copy">
              <div className="availability"><span className="status-dot" /> พร้อมร่วมงานในโปรเจกต์ถัดไป</div>
              <h2>คุยเรื่องงานกับผม</h2>
              <p>มีโจทย์เกี่ยวกับเว็บ แอป หรือระบบหลังบ้านที่อยากให้ผมช่วยพัฒนา ส่งรายละเอียดมาคุยกันได้เลยครับ</p>
              <div className="contact-actions">
                <a className="button lime" href={`mailto:${email}`} onClick={() => ping('contact')}><Mail size={17} /> ส่งอีเมล</a>
                <button className="button secondary" onClick={copyEmail}>{copied ? <Check size={16} /> : <Copy size={16} />} คัดลอกอีเมล</button>
              </div>
              <div className="email-row"><span ref={emailText}>{email}</span>
                <span className="copy-feedback" role="status">{copyError ? 'คัดลอกไม่ได้ กรุณาเลือกที่อยู่อีเมล' : copied ? 'คัดลอกแล้ว' : ''}</span>
              </div>
              <div className="footer-social">{social}<a href={resumeUrl} download={resumeFileName}>เรซูเม่ <Download size={15} /></a></div>
            </div>
            <figure className="space-portrait"><span className="planet-ring" aria-hidden="true" />
              <img src={photos.outdoor} alt="สุเทพ จันทวี สวมหมวกและสะพายเป้" width={936} height={1100} loading="lazy" decoding="async" /></figure>
          </div>
          <div className="skills-footer"><span>กำลังเรียนรู้</span><span {...point('planet')}>AI & RAG</span><span {...point('moon-0')}>System design</span><span {...point('moon-1')}>กระบวนการพัฒนาซอฟต์แวร์</span></div>
          {legend(3)}
          <footer><a className="brand" href="#ground"><span className="brand-icon"><Mountain size={19} /></span>suthep.</a>
            <p>© {new Date().getFullYear()} Suthep Jantawee</p><a className="back-top" href="#ground" aria-label="กลับด้านบน"><ArrowUp size={18} /></a>
          </footer>
        </div>
      </section>
    </main>
    {detail && <ProjectDialog detail={detail} close={catalog.close} />}
  </div>;
}
