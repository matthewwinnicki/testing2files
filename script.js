'use strict';

(function () {
	const canvas = document.getElementById('stage');
	const ctx = canvas.getContext('2d');
	const statsEl = document.getElementById('stats');

	const RECT_PADDING = 20; // padding to draw the inner rectangle border
	const RECT_LINE_WIDTH = 2;
	const BALL_RADIUS = 10;
	const COLORS = ['#ef4444', '#3b82f6', '#22c55e', '#fb923c', '#ffffff']; // red, blue, green, orange, white
	const GRAVITY = 0.12;
	const FRICTION = 0.999; // slight air drag
	const BOUNCE = 0.98; // restitution on wall/ground bounce
	const NUM_BALLS = 28;

	/** Returns a random number in [min, max) */
	function randomBetween(min, max) {
		return Math.random() * (max - min) + min;
	}

	/** Create an array of ball objects */
	function createBalls() {
		const balls = [];
		const innerLeft = RECT_PADDING + RECT_LINE_WIDTH + BALL_RADIUS;
		const innerTop = RECT_PADDING + RECT_LINE_WIDTH + BALL_RADIUS;
		const innerRight = canvas.width - RECT_PADDING - RECT_LINE_WIDTH - BALL_RADIUS;
		const innerBottom = canvas.height - RECT_PADDING - RECT_LINE_WIDTH - BALL_RADIUS;

		for (let i = 0; i < NUM_BALLS; i++) {
			const color = COLORS[i % COLORS.length];
			balls.push({
				x: randomBetween(innerLeft, innerRight),
				y: randomBetween(innerTop, innerBottom),
				vx: randomBetween(-3, 3),
				vy: randomBetween(-2, 2),
				r: BALL_RADIUS,
				color
			});
		}
		return balls;
	}

	let balls = createBalls();

	function drawBorder() {
		ctx.save();
		ctx.lineWidth = RECT_LINE_WIDTH;
		ctx.strokeStyle = 'rgba(148, 163, 184, 0.6)';
		ctx.strokeRect(RECT_PADDING, RECT_PADDING, canvas.width - RECT_PADDING * 2, canvas.height - RECT_PADDING * 2);
		ctx.restore();
	}

	function updateBall(ball) {
		ball.vx *= FRICTION;
		ball.vy = ball.vy * FRICTION + GRAVITY;

		ball.x += ball.vx;
		ball.y += ball.vy;

		const left = RECT_PADDING + RECT_LINE_WIDTH + ball.r;
		const right = canvas.width - RECT_PADDING - RECT_LINE_WIDTH - ball.r;
		const top = RECT_PADDING + RECT_LINE_WIDTH + ball.r;
		const bottom = canvas.height - RECT_PADDING - RECT_LINE_WIDTH - ball.r;

		if (ball.x < left) {
			ball.x = left;
			ball.vx = -ball.vx * BOUNCE;
		}
		if (ball.x > right) {
			ball.x = right;
			ball.vx = -ball.vx * BOUNCE;
		}
		if (ball.y < top) {
			ball.y = top;
			ball.vy = -ball.vy * BOUNCE;
		}
		if (ball.y > bottom) {
			ball.y = bottom;
			ball.vy = -Math.abs(ball.vy) * BOUNCE;
		}
	}

	function drawBall(ball) {
		ctx.beginPath();
		ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
		ctx.fillStyle = ball.color;
		ctx.shadowColor = ball.color;
		ctx.shadowBlur = 8;
		ctx.fill();
	}

	// Resolve pairwise elastic collisions between balls of equal mass
	function resolveCollisions() {
		for (let i = 0; i < balls.length - 1; i++) {
			for (let j = i + 1; j < balls.length; j++) {
				const a = balls[i];
				const b = balls[j];

				const dx = b.x - a.x;
				const dy = b.y - a.y;
				const dist = Math.hypot(dx, dy);
				const minDist = a.r + b.r;

				if (dist === 0) {
					// Prevent divide-by-zero by nudging slightly
					b.x += 0.01;
					continue;
				}

				if (dist < minDist) {
					// Positional correction (split the overlap)
					const nx = dx / dist;
					const ny = dy / dist;
					const overlap = (minDist - dist) * 0.5;
					a.x -= nx * overlap;
					a.y -= ny * overlap;
					b.x += nx * overlap;
					b.y += ny * overlap;

					// Decompose velocities along normal and tangent
					const tx = -ny;
					const ty = nx;

					const va_n = a.vx * nx + a.vy * ny;
					const vb_n = b.vx * nx + b.vy * ny;
					const va_t = a.vx * tx + a.vy * ty;
					const vb_t = b.vx * tx + b.vy * ty;

					// Elastic collision for equal masses: swap normal components
					const va_n_after = vb_n;
					const vb_n_after = va_n;

					// Recompose velocities
					a.vx = va_n_after * nx + va_t * tx;
					a.vy = va_n_after * ny + va_t * ty;
					b.vx = vb_n_after * nx + vb_t * tx;
					b.vy = vb_n_after * ny + vb_t * ty;
				}
			}
		}
	}

	function render() {
		ctx.clearRect(0, 0, canvas.width, canvas.height);
		drawBorder();
		// 1) Integrate motion and handle wall collisions
		for (let i = 0; i < balls.length; i++) {
			updateBall(balls[i]);
		}
		// 2) Resolve ball-ball collisions
		resolveCollisions();
		// 3) Draw
		for (let i = 0; i < balls.length; i++) {
			drawBall(balls[i]);
		}
		if (statsEl) statsEl.textContent = `balls: ${balls.length}`;
		requestAnimationFrame(render);
	}

	// Resize handler: maintain device pixel ratio for crispness
	function resizeCanvasToDisplaySize() {
		const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
		const displayWidth = canvas.clientWidth;
		const displayHeight = canvas.clientHeight;
		const needResize = canvas.width !== Math.round(displayWidth * dpr) || canvas.height !== Math.round(displayHeight * dpr);
		if (needResize) {
			canvas.width = Math.round(displayWidth * dpr);
			canvas.height = Math.round(displayHeight * dpr);
			// Reinitialize balls to stay within new bounds
			balls = createBalls();
		}
	}

	function onResize() {
		resizeCanvasToDisplaySize();
	}

	window.addEventListener('resize', onResize);
	resizeCanvasToDisplaySize();
	render();

	// Click to add a ball with a random color
	canvas.addEventListener('click', (e) => {
		const rect = canvas.getBoundingClientRect();
		const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
		const x = (e.clientX - rect.left) * dpr;
		const y = (e.clientY - rect.top) * dpr;
		balls.push({
			x,
			y,
			vx: randomBetween(-3, 3),
			vy: randomBetween(-2, 2),
			r: BALL_RADIUS,
			color: COLORS[Math.floor(Math.random() * COLORS.length)]
		});
		if (statsEl) statsEl.textContent = `balls: ${balls.length}`;
	});
})();
