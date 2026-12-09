const q = new URLSearchParams(location.search);
const mod = await import(q.get('test') ? './test.js' : './film.js');
const draw = await mod.setup(document.getElementById('c'), +(q.get('part') || 1));
window.render = t => draw(t);
render(+(q.get('t') || 0)); window.READY = true;
