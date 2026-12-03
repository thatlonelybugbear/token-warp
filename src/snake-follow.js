import Constants from './constants.js';

const plans = new WeakMap();
const formations = new WeakMap();
const queues = new WeakMap();
const generations = new WeakMap();
const leaderMoves = new WeakSet();
const followerMoves = new WeakMap();

export function isSnakeLeaderMove(move) {
	return leaderMoves.has(move);
}

export function isSnakeFollowerMove(document, move, options) {
	return options?.tokenwarpFollower || !!getSnakeFollowerMove(document, move);
}
const EPSILON = 1e-6;

export function getSnakeFollowerMove(document, move) {
	const followerMove = followerMoves.get(document);
	return followerMove?.id === (move?.chain?.[0] ?? move?.id) ? followerMove : undefined;
}

export function getLeaderFlagState(document) {
	const flag = document?.getFlag?.(Constants.MODULE_ID, 'leader');
	const follow = typeof flag === 'string'
		? flag.trim()
		: [flag?.follow, flag?.leaderId, flag?.tokenId]
			.find((value) => typeof value === 'string' && value.trim())?.trim();
	const enabled = (value) => typeof value === 'string'
		? !['false', '0', 'no', 'n', 'off', ''].includes(value.trim().toLowerCase())
		: !!value;
	return {
		isLeader: flag === true || enabled(flag?.isLeader) || (enabled(flag?.leader) && !follow),
		follows: follow || null,
		matchSpeed: document?.getFlag?.(Constants.MODULE_ID, 'snakeMatchSpeed') === true,
		spacing: document?.getFlag?.(Constants.MODULE_ID, 'snakeSpacing') === 'keep' ? 'keep' : 'close',
	};
}

function canFollow(document) {
	return document?.object && !document.locked && document.canUserModify(game.user, 'update');
}

function resetFormation(leader) {
	formations.delete(leader);
	plans.delete(leader);
	generations.set(leader, Symbol());
}

export function prepareSnakeMovement(result, selected, preferredLeader, bypass) {
	const [updates, options] = result ?? [];
	if (!options?.movement || !updates?.length) return result;
	const leaders = selected.filter((token) => getLeaderFlagState(token).isLeader);
	const leader = leaders.includes(preferredLeader) ? preferredLeader : leaders.length === 1 ? leaders[0] : null;
	if (!leader) return result;

	const movement = options.movement[leader.id];
	if (movement?.planned) return result;
	if (bypass || movement?.waypoints?.some(({ action }) => action === 'displace' || action === 'blink')) {
		resetFormation(leader);
		return result;
	}

	const single = selected.length === 1;
	const candidates = single ? leader.parent.tokens.contents : selected;
	const followers = candidates.filter((token) => {
		if (token === leader || token._source.level !== leader._source.level || !canFollow(token)) return false;
		const state = getLeaderFlagState(token);
		return !state.isLeader && (state.follows === leader.id || (!single && !state.follows));
	});
	if (!followers.length) {
		resetFormation(leader);
		return result;
	}

	const followerIds = new Set(followers.map(({ id }) => id));
	const instructions = { ...options.movement };
	const leaderUpdates = updates.filter(({ _id }) => !followerIds.has(_id));
	for (const followerId of followerIds) delete instructions[followerId];
	// Foundry may temporarily exclude the leader while its animation is in progress.
	// Keep its followers from moving independently during that keyboard step.
	if (!movement?.waypoints?.length) {
		return [leaderUpdates, { ...options, movement: instructions }];
	}

	const id = movement.id ?? foundry.utils.randomID();
	const activePlans = plans.get(leader) ?? new Map();
	// Limit entries for gestures that produce no committed movement.
	if (activePlans.size >= 64) activePlans.delete(activePlans.keys().next().value);
	const { spacing, matchSpeed } = getLeaderFlagState(leader);
	activePlans.set(id, {
		followers: new Map(followers.map((document) => [document, getLeaderFlagState(document).follows])),
		spacing,
		matchSpeed,
		generation: generations.get(leader),
	});
	plans.set(leader, activePlans);
	instructions[leader.id] = { ...movement, id };
	return [
		leaderUpdates,
		{ ...options, movement: instructions, pan: false },
	];
}

function position(document, waypoint = document._source) {
	const { x, y } = document.getCenterPoint(waypoint);
	return { x, y, elevation: waypoint.elevation, level: waypoint.level, action: waypoint.action, snapped: waypoint.snapped };
}

function distance(a, b) {
	const grid = canvas.grid;
	return grid.measurePath([a, b]).distance
		|| Math.hypot(a.x - b.x, a.y - b.y, (a.elevation - b.elevation) / grid.distance * grid.size)
			/ grid.size * grid.distance;
}

function samePosition(a, b) {
	return Math.abs(a.x - b.x) < EPSILON && Math.abs(a.y - b.y) < EPSILON
		&& a.elevation === b.elevation && a.level === b.level;
}

function appendPoint(trail, point) {
	const last = trail.at(-1);
	if (last && samePosition(last, point)) return;
	trail.push({ ...point, progress: last ? last.progress + distance(last, point) : 0 });
}

function appendFormationPoint(trail, point) {
	const previous = trail.at(-1);
	const grid = canvas.grid;
	if (previous && !grid.isGridless) {
		const offsets = grid.getDirectPath([previous, point]);
		for (const offset of offsets.slice(1, -1)) {
			appendPoint(trail, { ...grid.getCenterPoint(offset), level: point.level, snapped: true });
		}
	}
	appendPoint(trail, point);
}

function footprint(document) {
	return Math.max(document.width, document.height, 1);
}

function startFormation(leader, origin, followers, spacing) {
	const ordered = followers.map((document) => ({ document, current: position(document) }));
	ordered.sort((a, b) => distance(a.current, origin) - distance(b.current, origin)
		|| a.document.id.localeCompare(b.document.id));

	const trail = [];
	for (const follower of ordered.toReversed()) {
		appendFormationPoint(trail, follower.current);
		follower.progress = trail.at(-1).progress;
	}
	appendFormationPoint(trail, origin);

	let preceding = leader;
	let precedingProgress = trail.at(-1).progress;
	for (const follower of ordered) {
		const clearance = (footprint(preceding) + footprint(follower.document)) / 2 * canvas.grid.distance;
		follower.gap = spacing === 'keep' ? Math.max(clearance, precedingProgress - follower.progress) : clearance;
		preceding = follower.document;
		precedingProgress = follower.progress;
	}
	return { trail, ordered, spacing };
}

function followerAction(document) {
	// Foundry #15015: an Actor update can leave the inferred document action stale.
	return document._source.movementAction ?? document._inferMovementAction?.() ?? document.movementAction;
}

function waypointFor(document, point, action, current) {
	const pivot = document.getCenterPoint({ ...document._source, x: 0, y: 0 });
	const destination = {
		x: Math.round(point.x - pivot.x),
		y: Math.round(point.y - pivot.y),
		elevation: action === point.action && current.level === point.level ? point.elevation : current.elevation,
		action,
	};
	if (!canvas.grid.isGridless && point.snapped !== false) {
		const { x, y, elevation } = document.getSnappedPosition(destination);
		Object.assign(destination, { x: Math.round(x), y: Math.round(y), snapped: elevation === destination.elevation });
	}
	return destination;
}

function followerPath(follower, trail, target) {
	const action = followerAction(follower.document);
	const route = trail.filter(({ progress }) => progress > follower.progress + EPSILON && progress <= target + EPSILON);
	if (canvas.grid.isGridless && target > follower.progress + EPSILON) {
		const end = trail.findIndex(({ progress }) => progress > target + EPSILON);
		if (end > 0) {
			const a = trail[end - 1];
			const b = trail[end];
			const fraction = (target - a.progress) / (b.progress - a.progress);
			route.push({
				...b,
				x: a.x + fraction * (b.x - a.x),
				y: a.y + fraction * (b.y - a.y),
				elevation: a.elevation + fraction * (b.elevation - a.elevation),
				progress: target,
			});
		}
	}

	return route.map((point) => ({
		progress: point.progress,
		waypoint: waypointFor(follower.document, point, action, follower.current),
	}));
}

function progressReached(route, origin, current, progress) {
	const grid = canvas.grid;
	const elevationScale = grid.size / grid.distance;
	let previous = origin;
	for (const { waypoint, progress: end } of route) {
		const dx = waypoint.x - previous.x;
		const dy = waypoint.y - previous.y;
		const dz = (waypoint.elevation - previous.elevation) * elevationScale;
		const lengthSquared = dx * dx + dy * dy + dz * dz;
		const x = current.x - previous.x;
		const y = current.y - previous.y;
		const z = (current.elevation - previous.elevation) * elevationScale;
		const fraction = lengthSquared ? (x * dx + y * dy + z * dz) / lengthSquared : 1;
		if (fraction >= 0 && fraction <= 1
			&& Math.hypot(x - dx * fraction, y - dy * fraction, z - dz * fraction) <= 1) {
			return progress + (end - progress) * fraction;
		}
		previous = waypoint;
		progress = end;
	}
	return null;
}

async function advanceFollowers(leader, move, plan, speedLimit) {
	if (plan.generation !== generations.get(leader) || leader.parent !== canvas.scene
		|| (game.paused && !game.user.isGM)) return;
	if (leader._source.level !== move.origin.level || !getLeaderFlagState(leader).isLeader) return;
	const eligible = (document) => {
		if (leader.parent !== canvas.scene || document.parent !== leader.parent
			|| leader.parent.tokens.get(document.id) !== document
			|| document._source.level !== move.origin.level || !canFollow(document)) return false;
		const state = getLeaderFlagState(document);
		return !state.isLeader && state.follows === plan.followers.get(document);
	};
	const followers = [...plan.followers.keys()].filter(eligible);
	if (!followers.length) return;
	const origin = position(leader, move.origin);
	// Start a fresh trail on the next gesture after a level change or teleport.
	if (move.passed.waypoints.some(({ level, action }) => level !== origin.level
		|| CONFIG.Token.movement.actions[action]?.teleport)) {
		resetFormation(leader);
		return;
	}
	let formation = formations.get(leader);
	if (!formation || formation.spacing !== plan.spacing
		|| !samePosition(formation.trail.at(-1), origin)
		|| formation.ordered.length !== followers.length
		|| formation.ordered.some(({ document, current }) => !followers.includes(document)
			|| !samePosition(current, position(document)))) {
		formation = startFormation(leader, origin, followers, plan.spacing);
		formations.set(leader, formation);
	}

	const { ordered, trail } = formation;
	for (const waypoint of move.passed.waypoints) appendPoint(trail, position(leader, waypoint));
	// Once the leader has committed a segment, its source position is already
	// updated. Advance the chain in order so native constraints see the vacated spaces.
	let precedingProgress = trail.at(-1).progress;

	for (const follower of ordered) {
		const { document } = follower;
		if (plan.generation !== generations.get(leader) || leader._source.level !== move.origin.level
			|| (game.paused && !game.user.isGM) || !eligible(document)) break;
		const route = followerPath(follower, trail, precedingProgress - follower.gap);
		const { x, y, elevation } = document._source;
		const origin = { x, y, elevation };
		const waypoints = [];
		let previous = origin;
		for (const { waypoint } of route) {
			if (waypoint.x === previous.x && waypoint.y === previous.y
				&& waypoint.elevation === previous.elevation) continue;
			waypoints.push(waypoint);
			previous = waypoint;
		}
		if (waypoints.length) {
			const last = waypoints.at(-1);
			last.explicit = true;
			last.checkpoint = true;
			const id = foundry.utils.randomID();
			followerMoves.set(document, { id, speedLimit, matchSpeed: plan.matchSpeed });
			let completed;
			try {
				completed = await document.move(waypoints, {
					id,
					method: move.method,
					autoRotate: move.autoRotate,
					showRuler: false,
					pan: false,
					constrainOptions: move.method === 'dragging' ? document.object._getDragConstrainOptions?.() : undefined,
					tokenwarpFollower: true,
				});
			} finally {
				if (followerMoves.get(document)?.id === id) followerMoves.delete(document);
			}
			follower.current = position(document);
			if (!completed) {
				// Native constraints can stop a token anywhere along the requested path.
				follower.progress = progressReached(route, origin, document._source, follower.progress)
					?? follower.progress;
				break;
			}
		}
		if (route.length) follower.progress = route.at(-1).progress;
		precedingProgress = follower.progress;
	}

	const oldest = Math.min(...ordered.map(({ progress }) => progress));
	const firstNeeded = trail.findLastIndex(({ progress }) => progress <= oldest + EPSILON);
	if (firstNeeded > 0) trail.splice(0, firstNeeded);
}

export function followCommittedMovement(leader, move, options, user) {
	if ((typeof user === 'string' ? user : user?.id) !== game.user.id) return;
	const activePlans = plans.get(leader);
	const id = move.chain?.[0] ?? move.id;
	const plan = activePlans?.get(id);
	if (!plan) {
		if (getLeaderFlagState(leader).isLeader) resetFormation(leader);
		return;
	}
	leaderMoves.add(move);
	if (move.constrained || !move.pending.waypoints.length) activePlans.delete(id);
	const prior = queues.get(leader) ?? Promise.resolve();
	const speedLimit = options?.animation?.movementSpeed;
	const next = prior.then(() => advanceFollowers(leader, move, plan, speedLimit)).catch((error) => {
		formations.delete(leader);
		console.error('Token Warp | Snake Follow movement failed', error);
	}).finally(() => {
		if (queues.get(leader) === next) queues.delete(leader);
	});
	queues.set(leader, next);
	return next;
}
