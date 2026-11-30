export const systemId = 'dnd5e';

export const movementModePaths = {
	walk: {
		label: 'Walk',
		valuePath: 'system.attributes.movement.speeds.walk',
		fallbackValuePath: 'system.attributes.movement.walk',
	},
	burrow: {
		label: 'Burrow',
		valuePath: 'system.attributes.movement.speeds.burrow',
		fallbackValuePath: 'system.attributes.movement.burrow',
	},
	climb: {
		label: 'Climb',
		valuePath: 'system.attributes.movement.speeds.climb',
		fallbackValuePath: 'system.attributes.movement.climb',
	},
	fly: {
		label: 'Fly',
		valuePath: 'system.attributes.movement.speeds.fly',
		fallbackValuePath: 'system.attributes.movement.fly',
	},
	swim: {
		label: 'Swim',
		valuePath: 'system.attributes.movement.speeds.swim',
		fallbackValuePath: 'system.attributes.movement.swim',
	},
};
