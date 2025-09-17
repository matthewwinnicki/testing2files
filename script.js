'use strict';

(function () {
	const starsRoot = document.getElementById('stars');
	const cursorEl = document.getElementById('cursor');
	const taglineEl = document.getElementById('tagline');
	const counterEl = document.getElementById('counter');

	function randomBetween(min, max) {
		return Math.random() * (max - min) + min;
	}

	// Persistent visitor counter (retro style)
	(function initCounter() {
		try {
			const key = 'animagent_visits_v1';
			const baseKey = 'animagent_base_v1';
			let base = parseInt(localStorage.getItem(baseKey) || '', 10);
			if (!Number.isFinite(base)) {
				base = Math.floor(1000 + Math.random() * 9000); // 4-digit retro seed
				localStorage.setItem(baseKey, String(base));
			}
			let visits = parseInt(localStorage.getItem(key) || '0', 10);
			visits += 1;
			localStorage.setItem(key, String(visits));
			const total = base * 3 + visits; // arbitrary retro math ;)
			if (counterEl) counterEl.textContent = 'Visitor #' + String(total).padStart(7, '0');
		} catch (e) {
			if (counterEl) counterEl.textContent = 'Visitor #0001337';
		}
	})();

	// Typewriter tagline
	(function typewriter() {
		const phrases = [
			"Animation is the interface.",
			"From pixels to power chords.",
			"Flash spirit. Future engine.",
			"Click. Woosh. Wow."
		];
		let index = 0;
		let char = 0;
		let direction = 1; // 1 typing, -1 deleting
		let pause = 0;

		function tick() {
			if (!taglineEl) return;
			if (pause > 0) { pause--; return; }
			const current = phrases[index];
			char += direction;
			if (char <= 0) {
				char = 0;
				direction = 1;
				index = (index + 1) % phrases.length;
			}
			if (char >= current.length) {
				direction = -1;
				pause = 20; // brief hold when full
			}
			taglineEl.textContent = current.slice(0, Math.max(0, char)) + (char % 2 === 0 ? '_' : '');
		}
		setInterval(tick, 60);
	})();

	// Starfield generator + gentle drift
	(function starfield() {
		if (!starsRoot) return;
		const starCount = Math.round(window.innerWidth * window.innerHeight / 18000); // density-based
		const stars = [];
		for (let i = 0; i < starCount; i++) {
			const s = document.createElement('div');
			s.className = 'star';
			const x = Math.random() * 100;
			const y = Math.random() * 100;
			const z = Math.random(); // parallax factor
			s.style.left = x + 'vw';
			s.style.top = y + 'vh';
			s.style.opacity = String(0.4 + z * 0.6);
			s.style.transform = 'scale(' + (0.6 + z * 1.2) + ')';
			starsRoot.appendChild(s);
			stars.push({ el: s, x, y, z });
		}

		let t = 0;
		function animate() {
			t += 0.0015;
			for (let i = 0; i < stars.length; i++) {
				const star = stars[i];
				star.x -= 0.01 * (0.4 + star.z);
				if (star.x < -2) star.x = 102;
				const twinkle = 0.5 + 0.5 * Math.sin(t * (2 + star.z * 4) + i);
				star.el.style.left = star.x + 'vw';
				star.el.style.opacity = String(0.3 + twinkle * 0.7);
			}
			requestAnimationFrame(animate);
		}
		animate();
	})();

	// Neon cursor + sparkles
	(function cursor() {
		if (!cursorEl) return;
		let x = window.innerWidth / 2;
		let y = window.innerHeight / 2;
		let vx = 0, vy = 0;
		let tx = x, ty = y;
		let lastSpark = 0;

		function spawnSpark(px, py) {
			const s = document.createElement('div');
			s.style.position = 'fixed';
			s.style.left = px + 'px';
			s.style.top = py + 'px';
			s.style.width = '6px';
			s.style.height = '6px';
			s.style.borderRadius = '50%';
			s.style.pointerEvents = 'none';
			s.style.background = 'radial-gradient(circle, #fff, #f0f, #00ffff)';
			s.style.boxShadow = '0 0 10px #0ff, 0 0 18px #f0f';
			s.style.opacity = '0.9';
			document.body.appendChild(s);
			const dx = randomBetween(-1, 1);
			const dy = randomBetween(-1, 1);
			let life = 24 + Math.random() * 12;
			function tick() {
				life--;
				px += dx * 2;
				py += dy * 2;
				s.style.left = px + 'px';
				s.style.top = py + 'px';
				s.style.opacity = String(Math.max(0, life / 36));
				if (life > 0) requestAnimationFrame(tick); else s.remove();
			}
			requestAnimationFrame(tick);
		}

		document.addEventListener('mousemove', (e) => {
			tx = e.clientX;
			ty = e.clientY;
			const now = performance.now();
			if (now - lastSpark > 35) {
				spawnSpark(tx, ty);
				lastSpark = now;
			}
		});

		document.addEventListener('click', (e) => {
			for (let i = 0; i < 16; i++) spawnSpark(e.clientX, e.clientY);
		});

		function animate() {
			vx += (tx - x) * 0.2;
			vy += (ty - y) * 0.2;
			vx *= 0.6; vy *= 0.6;
			x += vx; y += vy;
			cursorEl.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%, -50%)';
			requestAnimationFrame(animate);
		}
		animate();
	})();
})();
