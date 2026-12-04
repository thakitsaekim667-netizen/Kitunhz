const slides = [
  [257, 'แผ่นดิน คือมูลค่าและคุณค่าสูงสุดของชาติ'],
  [258, 'ทำไมเรื่องนี้จึงสำคัญในเวลานี้'],
  [260, '4 มิติความมั่นคงของแผ่นดิน'],
  [261, '4 ระบบพื้นฐานที่ทำให้แผ่นดินมีคุณค่า'],
  [262, 'จากความมั่นคงของแผ่นดิน สู่ตลาดเทคโนโลยีแห่งอนาคต'],
  [263, 'การปฏิรูประบบการศึกษาเพื่อรองรับอนาคต'],
  [264, 'โมเดลความมั่งคั่งของประชาชน'],
  [267, 'การสร้างความสามัคคีแห่งชาติ ผ่านการแก้ไขปัญหาหนี้สิน'],
  [268, 'ยุทธศาสตร์การเปลี่ยนผ่านประเทศไทยโดยสันติภายใต้รัฐธรรมนูญ'],
  [283, 'SISP Solution · ระบบข้อมูลความเสี่ยงของพื้นที่']
];
const root = document.querySelector('#knowledgeCarousel');
if (root) {
  const image = root.querySelector('#knowledgeImage');
  const title = root.querySelector('#knowledgeCaption');
  const count = root.querySelector('#knowledgeCount');
  const play = root.querySelector('#knowledgePlay');
  const dots = root.querySelector('#knowledgeDots');
  const dialog = document.querySelector('#knowledgeDialog');
  const frame = root.querySelector('.knowledge-frame');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let index = 0, timer, paused = false, focused = false;
  let transition = null, requestId = 0;
  function finishTransition() {
    if (!transition) return;
    const current = transition;
    transition = null;
    image.src = current.src;
    image.alt = current.alt;
    current.animation.cancel();
    current.overlay.remove();
  }
  const buttons = slides.map((slide, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', `ดูสไลด์ ${i + 1}: ${slide[1]}`);
    button.addEventListener('click', () => show(i));
    dots.append(button);
    return button;
  });
  function schedule() {
    clearInterval(timer);
    if (!paused && !focused && !document.hidden && !dialog.open) {
      timer = setInterval(() => show(index + 1), 6000);
    }
    play.textContent = paused ? 'เล่นอัตโนมัติ' : 'หยุดสไลด์';
    play.setAttribute('aria-label', paused ? 'เล่นสไลด์อัตโนมัติ' : 'หยุดสไลด์อัตโนมัติ');
    play.setAttribute('aria-pressed', String(!paused));
  }
  async function show(next) {
    const request = ++requestId;
    const target = (next + slides.length) % slides.length;
    const direction = next < index ? -1 : 1;
    const [id, label] = slides[target];
    const src = `./assets/knowledge/${id}.webp`;
    const alt = `อินโฟกราฟิก SISP: ${label}`;
    const incoming = new Image();
    incoming.src = src;
    try { await incoming.decode(); } catch { return; }
    if (request !== requestId) return;
    finishTransition();
    const shouldAnimate = target !== index && !reducedMotion.matches;
    index = target;
    if (shouldAnimate) {
      // PowerPoint reference: slow Cover. The outgoing slide stays still.
      incoming.className = 'knowledge-incoming';
      incoming.alt = '';
      incoming.setAttribute('aria-hidden', 'true');
      frame.append(incoming);
      const animation = incoming.animate([
        {transform: `translateX(${direction * 100}%)`},
        {transform: 'translateX(0)'}
      ], {duration: 1200, easing: 'cubic-bezier(.22,.61,.36,1)', fill: 'forwards'});
      const current = {animation, overlay: incoming, src, alt};
      transition = current;
      animation.onfinish = () => { if (transition === current) finishTransition(); };
    } else {
      image.src = src;
      image.alt = alt;
    }
    title.textContent = label;
    count.textContent = `${index + 1} / ${slides.length}`;
    buttons.forEach((button, i) => button.setAttribute('aria-current', String(i === index)));
    const preload = new Image();
    preload.src = `./assets/knowledge/${slides[(index + 1) % slides.length][0]}.webp`;
    schedule();
  }
  root.querySelector('#knowledgePrev').addEventListener('click', () => show(index - 1));
  root.querySelector('#knowledgeNext').addEventListener('click', () => show(index + 1));
  play.addEventListener('click', () => { paused = !paused; focused = false; schedule(); });
  root.addEventListener('focusin', event => { focused = event.target.matches(':focus-visible'); schedule(); });
  root.addEventListener('focusout', event => { if (!root.contains(event.relatedTarget)) { focused = false; schedule(); } });
  root.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      show(index + (event.key === 'ArrowRight' ? 1 : -1));
    }
  });
  let touchX, touchY;
  image.addEventListener('pointerdown', event => { if (event.pointerType === 'touch') { touchX = event.clientX; touchY = event.clientY; } });
  image.addEventListener('pointerup', event => {
    if (event.pointerType !== 'touch' || touchX == null) return;
    const dx = event.clientX - touchX, dy = event.clientY - touchY;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) show(index + (dx < 0 ? 1 : -1));
    touchX = null;
  });
  root.querySelector('#knowledgeExpand').addEventListener('click', () => {
    finishTransition();
    dialog.querySelector('img').src = image.src;
    dialog.querySelector('img').alt = image.alt;
    dialog.querySelector('h2').textContent = slides[index][1];
    dialog.showModal();
    schedule();
  });
  dialog.querySelector('button').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', schedule);
  document.addEventListener('visibilitychange', () => { if (document.hidden) finishTransition(); schedule(); });
  reducedMotion.addEventListener('change', () => { if (reducedMotion.matches) finishTransition(); });
  show(0);
}
