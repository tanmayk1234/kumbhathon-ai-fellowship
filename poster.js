// A 1080 x 1350 picture of the robot building the visitor's name, for WhatsApp and Instagram.
const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
export async function makePoster(name, S) {
  const mr = /[\u0900-\u097F]/.test(name), W = 1080, H = 1350, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = H;
  const font = (wt, px, wide) => { g.font = `${wt} ${px}px "Anek Latin","Anek Devanagari",sans-serif`; try { g.fontStretch = wide ? 'expanded' : 'normal'; g.letterSpacing = wide ? `${-px * .028}px` : '0px'; } catch { } };
  await Promise.all([document.fonts.load('800 90px "Anek Latin"'), document.fonts.load('700 90px "Anek Devanagari"', 'मराठी')]); g.fillStyle = '#9CCBEA'; g.fillRect(0, 0, W, H);
  if (S) g.drawImage(S.photo(W, 640, { rw: W, rh: 640, rx: W / 2, rb: 640 }, () => S.scenes.word.pose()), 0, 170); else { const r = await load('img/robot.webp'); g.drawImage(r, 330, 160, 560, 520); g.fillStyle = '#000'; g.textAlign = 'center'; font(800, 190, 1); g.fillText(name, W / 2, 800, W - 90); g.textAlign = 'left'; }
  g.fillStyle = '#000'; g.textBaseline = 'alphabetic'; try { g.drawImage(await load('img/logo.webp'), 60, 58, 342, 88); } catch { } g.fillRect(428, 70, 3, 60); font(700, 40); g.fillText('AI Fellowship', 454, 115);
  font(800, mr ? 118 : 106, 1); const L = mr ? ['AI एजंट', 'बनवणार!'] : ['wants to build', 'AI agents.']; L.forEach((t, i) => g.fillText(t, 58, 932 + i * (mr ? 124 : 106), W - 116));
  g.fillStyle = '#fff'; g.fillRect(0, 1100, W, 250); g.fillStyle = '#000'; font(800, 62, 1); g.fillText(mr ? 'आणि तुम्ही?' : 'Do you?', 60, 1186); font(600, 40); g.fillText(mr ? '१० जानेवारी २०२७ पर्यंत अर्ज करा' : 'Apply by 10 January 2027', 60, 1246); font(500, 35); g.fillText('kumbhathon-ai-fellowship.vercel.app', 60, 1299);
  return new Promise(ok => c.toBlob(ok, 'image/png'));
}
