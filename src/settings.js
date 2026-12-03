import Constants from './constants.js';

export default class Settings {
	// KEYS FOR WORLD CONFIG SETTINGS
	static TOKEN_ANIMATION_SWITCH = 'defaultTokenAnimationSwitch';
	static EXCLUDED_SCENES = 'excludedScenes';
	static DEFAULT_TOKEN_ANIMATION_SPEED = 'defaultTokenAnimationSpeed';
	static DEFAULT_OUT_OF_BOUNDS_BEHAVIOUR = 'outOfBoundsCheck';
	static TELEPORT_KEYBIND = 'teleportKey';
	static BLINK_KEYBIND = 'blinkKey';
	static SUSPEND_SNAKE_KEYBIND = 'suspendSnakeFollow';
	static PLACE_TELEPORT_KEYBIND = 'placeAndTeleport';
	static DISABLE_ROTATION_KEYBIND = 'disableRotationKey';
	static CONTINUOUS_KEYBOARD_MOVEMENT_KEYBIND =
		'continuousKeyboardMovementKeybind';
	static CONTINUOUS_KEYBOARD_MOVEMENT = 'continuousKeyboardMovement';
	static CENTER_VIEWPORT_ON_MOVEMENT = 'centerViewportOnMovement';
	static CENTER_VIEWPORT_ON_MOVEMENT_KEYBIND = 'centerViewportOnMovementKeybind';
	static DEBUG = 'debug';

	registerSettings(placeAndTeleport) {
		this._registerWorldSettings();
		this._registerKeybindings(placeAndTeleport);
	}

	_registerWorldSettings() {
		game.settings.register(Constants.MODULE_ID, Settings.EXCLUDED_SCENES, {
			name: 'TOKENWARP.ExcludedScenesName',
			hint: 'TOKENWARP.ExcludedScenesHint',
			scope: 'world',
			config: true,
			type: String,
		});

		game.settings.register(
			Constants.MODULE_ID,
			Settings.TOKEN_ANIMATION_SWITCH,
			{
				name: 'TOKENWARP.TokenAnimationSwitchName',
				hint: 'TOKENWARP.TokenAnimationSwitchHint',
				scope: 'world',
				config: true,
				default: 'default',
				type: String,
				choices: {
					default: 'TOKENWARP.defaultTA',
					noanimations: 'TOKENWARP.noTA',
					wallsblock: 'TOKENWARP.wallsBlockTA',
				},
			},
		);

		game.settings.register(
			Constants.MODULE_ID,
			Settings.DEFAULT_TOKEN_ANIMATION_SPEED,
			{
				name: 'TOKENWARP.DefaultTokenAnimationSpeedName',
				hint: 'TOKENWARP.DefaultTokenAnimationSpeedHint',
				scope: 'world',
				config: true,
				default: 6,
				type: Number,
				range: {
					max: 30,
					min: 1,
					step: 1,
				},
			},
		);

		game.settings.register(
			Constants.MODULE_ID,
			Settings.DEFAULT_OUT_OF_BOUNDS_BEHAVIOUR,
			{
				name: 'TOKENWARP.DefaultOutOfBoundsBehaviourName',
				hint: 'TOKENWARP.DefaultOutOfBoundsBehaviourHint',
				scope: 'world',
				config: true,
				default: false,
				type: Boolean,
			},
		);

		game.settings.register(Constants.MODULE_ID, Settings.DEBUG, {
			name: 'TOKENWARP.Debug',
			scope: 'world',
			config: false,
			type: Boolean,
		});

		game.settings.register(
			Constants.MODULE_ID,
			Settings.CONTINUOUS_KEYBOARD_MOVEMENT,
			{
				name: 'TOKENWARP.ContinuousKeyboardMovementName',
				hint: 'TOKENWARP.ContinuousKeyboardMovementHint',
				scope: 'client',
				config: true,
				default: false,
				type: Boolean,
				onChange: (enabled) =>
					ui.notifications.info(
						game.i18n.localize(
							enabled
								? 'TOKENWARP.ContinuousKeyboardMovementEnabled'
								: 'TOKENWARP.ContinuousKeyboardMovementDisabled',
						),
					),
			},
		);
		game.settings.register(
			Constants.MODULE_ID,
			Settings.CENTER_VIEWPORT_ON_MOVEMENT,
			{
				name: 'TOKENWARP.CenterViewportOnMovementName',
				hint: 'TOKENWARP.CenterViewportOnMovementHint',
				scope: 'client',
				config: true,
				default: false,
				type: Boolean,
				onChange: (enabled) =>
					ui.notifications.info(
						game.i18n.localize(
							enabled
								? 'TOKENWARP.CenterViewportOnMovementEnabled'
								: 'TOKENWARP.CenterViewportOnMovementDisabled',
						),
					),
			},
		);

	}

	_registerKeybindings(placeAndTeleport) {
		game.keybindings.register(Constants.MODULE_ID, Settings.TELEPORT_KEYBIND, {
			name: 'TOKENWARP.TeleportKeybindName',
			editable: [{ key: 'KeyJ' }],
			restricted: true,
		});
		game.keybindings.register(Constants.MODULE_ID, Settings.SUSPEND_SNAKE_KEYBIND, {
			name: 'TOKENWARP.SuspendSnakeKeybindName',
			editable: [{ key: 'KeyG' }],
		});
		game.keybindings.register(Constants.MODULE_ID, Settings.PLACE_TELEPORT_KEYBIND, {
			name: 'TOKENWARP.PlaceTeleportKeybindName',
			editable: [{ key: 'KeyJ', modifiers: ['Shift'] }],
			restricted: true,
			onDown: ({ repeat }) => {
				if (!canvas.ready || canvas.activeLayer !== canvas.tokens
					|| !canvas.tokens.controlled.length) return false;
				if (!repeat) void placeAndTeleport();
				return true;
			},
		});
		game.keybindings.register(Constants.MODULE_ID, Settings.BLINK_KEYBIND, {
			name: 'TOKENWARP.BlinkKeybindName',
			editable: [{ key: 'KeyB' }],
			restricted: true,
		});
		game.keybindings.register(
			Constants.MODULE_ID,
			Settings.DISABLE_ROTATION_KEYBIND,
			{
				name: 'TOKENWARP.DisableRotationKeybindName',
				editable: [{ key: 'KeyN' }],
				restricted: false,
			},
		);
		game.keybindings.register(
			Constants.MODULE_ID,
			Settings.CONTINUOUS_KEYBOARD_MOVEMENT_KEYBIND,
			{
				name: 'TOKENWARP.ContinuousKeyboardMovementKeybindName',
				editable: [{ key: 'KeyM', modifiers: ['Shift'] }],
				onDown: () =>
					game.settings.set(
						Constants.MODULE_ID,
						Settings.CONTINUOUS_KEYBOARD_MOVEMENT,
						!this.continuousKeyboardMovement,
					),
			},
		);
		game.keybindings.register(
			Constants.MODULE_ID,
			Settings.CENTER_VIEWPORT_ON_MOVEMENT_KEYBIND,
			{
				name: 'TOKENWARP.CenterViewportOnMovementKeybindName',
				editable: [{ key: 'KeyP', modifiers: ['Shift'] }],
				onDown: () =>
					game.settings.set(
						Constants.MODULE_ID,
						Settings.CENTER_VIEWPORT_ON_MOVEMENT,
						!this.centerViewportOnMovement,
					),
			},
		);
	}

	get teleportKey() {
		return game.keybindings.get(
			Constants.MODULE_ID,
			Settings.TELEPORT_KEYBIND,
		)[0]?.key;
	}

	get blinkKey() {
		return game.keybindings.get(Constants.MODULE_ID, Settings.BLINK_KEYBIND)[0]
			?.key;
	}

	get disableRotationKey() {
		return game.keybindings.get(
			Constants.MODULE_ID,
			Settings.DISABLE_ROTATION_KEYBIND,
		)[0]?.key;
	}


	get continuousKeyboardMovement() {
		return game.settings.get(
			Constants.MODULE_ID,
			Settings.CONTINUOUS_KEYBOARD_MOVEMENT,
		);
	}

	get centerViewportOnMovement() {
		return game.settings.get(
			Constants.MODULE_ID,
			Settings.CENTER_VIEWPORT_ON_MOVEMENT,
		);
	}

	get movementSwitch() {
		return game.settings.get(
			Constants.MODULE_ID,
			Settings.TOKEN_ANIMATION_SWITCH,
		);
	}

	get excludedScene() {
		const sceneString = game.settings.get(
			Constants.MODULE_ID,
			Settings.EXCLUDED_SCENES,
		);
		if (!sceneString?.trim().length) return false;
		const sceneArray = sceneString
			.trim()
			.split(';')
			.filter((s) => !!s.trim())
			.map((s) => s.trim());
		for (const scene of sceneArray) {
			if (scene.startsWith('Scene.')) continue;
			else
				sceneArray[sceneArray.indexOf(scene)] = scene.replace(
					scene,
					`Scene.${scene}`,
				);
		}
		if (game.canvas?.scene && sceneArray.includes(game.canvas.scene.uuid))
			return true;
		else return false;
	}

	get movementSpeed() {
		return game.settings.get(
			Constants.MODULE_ID,
			Settings.DEFAULT_TOKEN_ANIMATION_SPEED,
		);
	}

	get outOfBounds() {
		return game.settings.get(
			Constants.MODULE_ID,
			Settings.DEFAULT_OUT_OF_BOUNDS_BEHAVIOUR,
		);
	}

	get debug() {
		return game.settings.get(Constants.MODULE_ID, Settings.DEBUG);
	}
}
