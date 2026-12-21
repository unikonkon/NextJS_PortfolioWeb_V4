import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, ChevronLeft, ChevronRight, ExternalLink, Github, Images, KeyRound, Maximize2, Minimize2, Newspaper, Search, X } from 'lucide-react';
import { projects, featuredProjects, type Project } from '../data/personalProjects';
import { workExperience, workProjects, type WorkProject } from '../data/workProject';
import { category, filters, filterCounts } from './sceneStory';

export type Detail = Project | WorkProject;
const pageSize = 6;
const ordered = [...featuredProjects, ...projects.filter(project => !featuredProjects.includes(project))];
const filterKeys = ['', 'ai', 'web', 'api', 'design'];
const projectKey = (item: Detail) => 'id' in item ? item.id : 'work-' + item.slug;
const displayTitle = (item: Detail) => ('id' in item && item.displayTitle) || item.title;

function readCatalog() {
  const params = new URLSearchParams(location.search);
  const filter = filters[filterKeys.indexOf(params.get('category') ?? '')] ?? filters[0];
  const detail = [...projects, ...workProjects].find(item => projectKey(item) === params.get('project')) ?? null;
  const defaultPage = detail && 'id' in detail && !params.has('q') && filter === filters[0]
    ? 1 + Math.floor(ordered.indexOf(detail) / pageSize) : 1;
  return { filter, query: params.get('q') ?? '', page: Math.max(1, Math.floor(Number(params.get('page'))) || defaultPage), detail };
}

export function useCatalog() {
  const [state, setState] = useState(readCatalog);
  const origin = useRef<{ trigger: HTMLElement; top: number } | null>(null);
  const lastDetail = useRef(state.detail);
  const { filter, query, detail } = state;
  const term = query.trim().toLowerCase();
  const matches = ordered.filter(p => (filter === filters[0] || category(p) === filter) &&
    [p.title, p.role, p.type, p.summaryTh, p.description, ...p.technologies].join(' ').toLowerCase().includes(term));
  const pages = Math.max(1, Math.ceil(matches.length / pageSize));
  const page = Math.min(state.page, pages);
  const start = (page - 1) * pageSize;

  useEffect(() => {
    const restore = () => setState(readCatalog());
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, []);
  useLayoutEffect(() => {
    const previous = lastDetail.current;
    lastDetail.current = detail;
    if (detail || !previous) return;
    // History traversal restores the fragment and focus after popstate. Wait until that
    // finishes before returning to the actual opener, including a shortcut in Toolkit.
    const source = origin.current;
    origin.current = null;
    const frame = requestAnimationFrame(() => {
      const item = source?.trigger ?? document.getElementById(projectKey(previous));
      if (!item?.isConnected) return;
      if (source) window.scrollTo({ top: source.top, behavior: 'instant' });
      else item.scrollIntoView({ block: 'center', behavior: 'instant' });
      item.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [detail]);

  function navigate(patch: Partial<typeof state>, replace = false) {
    const next = { ...state, page, ...patch };
    const url = new URL(location.href);
    const params = { category: filterKeys[filters.indexOf(next.filter)], q: next.query.trim(),
      page: next.page > 1 ? String(next.page) : '', project: next.detail ? projectKey(next.detail) : '' };
    for (const [key, value] of Object.entries(params)) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    const target = next.detail ?? detail;
    url.hash = target && 'slug' in target ? 'work' : 'sky';
    const entry = { dialog: Boolean(next.detail) };
    if (replace) history.replaceState(entry, '', url);
    else history.pushState(entry, '', url);
    setState(next);
  }
  function open(item: Detail, trigger: HTMLElement) {
    origin.current = { trigger, top: window.scrollY };
    navigate({ detail: item });
  }
  function close() {
    if (history.state?.dialog) history.back();
    else navigate({ detail: null }, true);
  }
  return { filter, query, page, pages, start, total: matches.length, items: matches.slice(start, start + pageSize),
    detail, open, close, navigate };
}

function repositories(project: Project) {
  return [['Source code', project.githubUrl], ['Frontend', project.githubUrlFrontend],
    ['Backend', project.githubUrlBackend], ['Data pipeline', project.githubUrlNodePullData]]
    .filter((entry): entry is [string, string] => Boolean(entry[1]));
}

function webImage(source: string, thumb = false) {
  const name = source.slice('/project/'.length).replace(/\.[^.]+$/, '');
  return encodeURI(`/project-web/${thumb ? 'thumbs/' : ''}${name}.webp`);
}

function ProjectCover({ project }: { project: Project }) {
  const [broken, setBroken] = useState(false);
  const count = project.slideImages?.length ?? 0;
  if (project.type === 'API') {
    const auth = project.id === 'nestjs-jwt-auth';
    return <div className={`api-cover ${auth ? 'auth' : 'news'}`} aria-hidden="true">
      {auth ? <KeyRound /> : <Newspaper />}
      <strong>{auth ? 'Role-based access' : 'News analysis'}</strong>
      <div><span>{auth ? 'User' : 'RSS'}</span><ArrowRight /><span>{auth ? 'JWT' : 'Gemini'}</span><ArrowRight /><span>{auth ? 'Roles' : 'REST API'}</span></div>
    </div>;
  }
  const mobile = project.type === 'MOBILE APP' || project.id === 'mobile-ceas-flow';
  const images = project.slideImages ?? [];
  return <div className={`project-cover ${mobile ? 'portrait' : ''} ${project.id}`} aria-hidden="true">
    {broken ? <Images /> : <>
      {mobile && images[5] && <img className="phone-secondary" src={webImage(images[5], true)} loading="lazy" alt="" />}
      <img src={webImage(project.image, true)} alt="" loading="lazy" decoding="async" onError={() => setBroken(true)} />
    </>}
    {count > 1 && <span className="cover-count"><Images size={14} /> {count}</span>}
  </div>;
}

export function ProjectBrowser({ catalog, onPage }: { catalog: ReturnType<typeof useCatalog>; onPage: () => void }) {
  const { filter, query, page, pages, items, total, start, open, navigate } = catalog;
  const search = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const moveTo = (target: number) => {
    onPage();
    navigate({ page: target });
    requestAnimationFrame(() => {
      results.current?.focus({ preventScroll: true });
      results.current?.scrollIntoView({ block: 'start' });
    });
  };
  return <div className="project-panel">
    <div className="project-controls">
      <div className="project-filters" role="group" aria-label="หมวดหมู่โปรเจกต์">
        {filters.map(item => <button key={item} className={filter === item ? 'selected' : ''} aria-label={item} aria-pressed={filter === item}
          onClick={() => navigate({ filter: item, page: 1 })}>{item}<span>{filterCounts[item]}</span></button>)}
      </div>
      <label className="search-field"><Search size={18} /><input ref={search} aria-label="ค้นหาโปรเจกต์" placeholder="ค้นหาชื่อ งาน หรือเทคโนโลยี"
        value={query} onChange={e => navigate({ query: e.target.value, page: 1 }, true)} /></label>
      <div ref={results} tabIndex={-1} className="result-count" aria-live="polite">
        {total === 0 ? 'ไม่พบผลลัพธ์' : `แสดง ${start + 1}–${start + items.length} จาก ${total} โปรเจกต์`}
      </div>
    </div>
    <div className="project-grid">
      {items.map(project => <button key={project.id} id={project.id} className="project-card" aria-haspopup="dialog"
        aria-label={'ดูรายละเอียด ' + displayTitle(project)} onClick={e => open(project, e.currentTarget)}>
        <ProjectCover project={project} />
        <div className="project-card-body">
          <div className="project-meta">{project.type}
            {featuredProjects.includes(project) && <span><Check size={13} /> งานเด่น</span>}
          </div>
          <h3>{displayTitle(project)}<ArrowUpRight size={20} /></h3>
          <p>{project.summaryTh}</p>
          <div className="tags">{project.technologies.slice(0, 3).map(tech => <span key={tech}>{tech}</span>)}</div>
          <div className="available-links">
            {project.demoUrl && <span><ExternalLink size={14} /> เดโม</span>}
            {repositories(project).length > 0 && <span><Github size={14} /> โค้ด</span>}
            <strong>ดูรายละเอียด <ArrowRight size={14} /></strong>
          </div>
        </div>
      </button>)}
    </div>
    {!total && <div className="empty-state">
      <Search size={30} /><h3>ยังไม่พบโปรเจกต์ที่ค้นหา</h3>
      <p>{query.trim() && `“${query.trim()}” · `}หมวด {filter}</p>
      {query.trim() && <button className="button secondary" onClick={() => { navigate({ query: '', page: 1 }); search.current?.focus(); }}>ล้างคำค้น</button>}
      {filter !== filters[0] && <button className="button primary" onClick={() => { navigate({ filter: filters[0], page: 1 }); search.current?.focus(); }}>ดูทุกหมวด</button>}
    </div>}
    {total > 0 && <nav className="pagination" aria-label="หน้าผลงาน">
      <button className="text-button" onClick={() => { search.current?.focus({ preventScroll: true }); search.current?.closest('.project-controls')?.scrollIntoView(); }}><Search size={16} /> ปรับตัวกรอง</button>
      {pages > 1 && <div>
        <button disabled={page === 1} onClick={() => moveTo(page - 1)} aria-label="หน้าก่อนหน้า"><ArrowLeft /></button>
        {Array.from({ length: pages }, (_, i) => <button key={i} aria-label={'หน้า ' + (i + 1)} aria-current={page === i + 1 ? 'page' : undefined}
          onClick={() => moveTo(i + 1)}>{i + 1}</button>)}
        <button disabled={page === pages} onClick={() => moveTo(page + 1)} aria-label="หน้าถัดไป"><ArrowRight /></button>
      </div>}
    </nav>}
  </div>;
}

function Screenshot({ src, description }: { src: string; description: string }) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);
  return <>
    <img key={attempt} src={src} alt={description} decoding="async" style={{ opacity: status === 'ready' ? 1 : 0 }}
      onError={() => setStatus('error')} onLoad={async event => {
        const image = event.currentTarget;
        try { await image.decode(); setStatus('ready'); }
        catch { if (image.isConnected) setStatus('error'); }
      }} />
    {status === 'loading' && <span role="status">กำลังโหลดภาพ…</span>}
    {status === 'error' && <button className="button" onClick={() => { setAttempt(value => value + 1); setStatus('loading'); }}>โหลดภาพไม่ได้ · ลองใหม่</button>}
  </>;
}

function Gallery({ project }: { project: Project }) {
  const images = project.slideImages?.length ? project.slideImages : [project.image];
  const [index, setIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const active = useRef<HTMLButtonElement>(null);
  const viewer = useRef<HTMLDialogElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const portrait = project.type === 'MOBILE APP' || project.id === 'mobile-ceas-flow';
  const current = images[index];
  const caption = project.captions[index] || displayTitle(project);
  const go = (change: number) => {
    setZoomed(false);
    setIndex(i => (i + change + images.length) % images.length);
  };
  useLayoutEffect(() => {
    const button = active.current;
    const strip = button?.parentElement;
    if (!strip || !button) return;
    const offset = button.getBoundingClientRect().left - strip.getBoundingClientRect().left;
    strip.scrollLeft += offset - (strip.clientWidth - button.offsetWidth) / 2;
  }, [index]);
  const stage = <div className="gallery-stage"
    onTouchStart={event => { touch.current = event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null; }}
    onTouchCancel={() => { touch.current = null; }}
    onTouchEnd={event => {
      const start = touch.current;
      touch.current = null;
      if (!start || zoomed) return;
      const dx = event.changedTouches[0].clientX - start.x;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(event.changedTouches[0].clientY - start.y) * 1.5) go(dx < 0 ? 1 : -1);
    }}>
    <Screenshot key={current} src={webImage(current)} description={displayTitle(project) + ' · ' + caption} />
  </div>;
  function toolbar(full: boolean) {
    return <div className="gallery-tools">
      {images.length > 1 && <>
        <button className="gallery-nav prev" aria-label="ภาพก่อนหน้า" onClick={() => go(-1)}><ChevronLeft /></button>
        <span aria-live="polite">{index + 1} / {images.length}</span>
        <button className="gallery-nav next" aria-label="ภาพถัดไป" onClick={() => go(1)}><ChevronRight /></button>
      </>}
      <button onClick={() => full ? viewer.current?.close() : viewer.current?.showModal()}>
        {full ? <><Minimize2 size={16} /> ปิดภาพเต็ม</> : <><Maximize2 size={16} /> ดูภาพเต็ม</>}
      </button>
    </div>;
  }
  return <figure className={`dialog-gallery ${portrait ? 'portrait' : ''}`}
    onKeyDown={event => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        go(event.key === 'ArrowLeft' ? -1 : 1);
      }
    }}>
    {stage}
    {toolbar(false)}
    {images.length > 1 && <div className="gallery-thumbs" aria-label="เลือกภาพหน้าจอ">
      {images.map((image, i) => <button key={image} ref={i === index ? active : null}
        className={i === index ? 'selected' : ''} aria-label={`ภาพที่ ${i + 1} ${project.captions[i]}`}
        aria-pressed={i === index} onClick={() => setIndex(i)}>
        <img src={webImage(image, true)} alt="" loading="lazy" />
      </button>)}
    </div>}
    <figcaption>{caption}</figcaption>
    <dialog className={zoomed ? 'full-gallery zoomed' : 'full-gallery'} ref={viewer} onClose={() => setZoomed(false)} aria-label="ภาพหน้าจอแบบเต็ม" onCancel={e => e.stopPropagation()}>
      {stage}{toolbar(true)}
      <button className="zoom" aria-pressed={zoomed} onClick={() => setZoomed(!zoomed)}>{zoomed ? 'พอดีจอ' : 'ขยาย 2 เท่า'}</button>
      <p>{caption}</p>
    </dialog>
  </figure>;
}

export function ProjectDialog({ detail, close }: { detail: Detail; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    const oldOverflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    return () => { dialog.close(); document.body.style.overflow = oldOverflow; };
  }, []);
  const personal = 'id' in detail;
  const links = personal ? repositories(detail) : [];
  return <dialog ref={ref} className={`project-dialog ${personal ? 'sky-dialog' : 'work-dialog'}`}
    aria-labelledby="dialog-title" onCancel={event => { event.preventDefault(); close(); }}
    onClick={event => { if (event.target === event.currentTarget) close(); }}>
    <div className="dialog-inner">
      <button className="dialog-close icon-button" onClick={close} aria-label="ปิดรายละเอียด"><X /></button>
      <span className="eyebrow">{personal ? detail.type : detail.kind + ' · ' + workExperience.company}</span>
      <h2 id="dialog-title">{displayTitle(detail)}</h2>
      <span className="role-label">{detail.role}{!personal && ' · ' + workExperience.period}</span>
      {detail.demoUrl || links.length ? <div className="dialog-links">
        {detail.demoUrl && <a className="button primary" href={detail.demoUrl} target="_blank" rel="noreferrer">เปิดเว็บไซต์ <ExternalLink size={15} /></a>}
        {links.map(([label, url]) => <a key={label} className="button secondary" href={url} target="_blank" rel="noreferrer"><Github size={15} />{label}</a>)}
      </div> : <p className="private-note">งานของบริษัทและลูกค้า จึงไม่มีลิงก์เดโมหรือซอร์สโค้ดสาธารณะ</p>}
      {personal && detail.image.startsWith('/project/') && <Gallery project={detail} />}
      <h3>โจทย์</h3><p>{detail.challenge}</p>
      <h3>สิ่งที่รับผิดชอบ</h3><p>{detail.approach}</p>
      <div className="work-summary-box"><strong>ผลลัพธ์</strong><p>{detail.outcome}</p></div>
      <h3>เทคโนโลยีที่ใช้</h3><div className="tags">{detail.technologies.map(tech => <span key={tech}>{tech}</span>)}</div>
      <details className="technical"><summary>รายละเอียดเพิ่มเติมภาษาอังกฤษ</summary>
        <p lang="en">{detail.description}</p>
        {!personal && <ul lang="en" className="feature-list">{detail.features.map(feature => <li key={feature}>{feature}</li>)}</ul>}
      </details>
    </div>
  </dialog>;
}
