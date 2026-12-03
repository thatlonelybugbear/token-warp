# Token Warp

![Latest Version](https://img.shields.io/badge/dynamic/json.svg?url=https://raw.githubusercontent.com/thatlonelybugbear/token-warp/main/module.json&label=Token%20Warp%20Version&query=$.version&colorB=yellow&style=for-the-badge)
![Foundry Core Compatible Version](https://img.shields.io/badge/dynamic/json.svg?url=https://raw.githubusercontent.com/thatlonelybugbear/token-warp/v13/module.json&label=Foundry%20Version&query=$.compatibility.minimum&colorB=ff6400&style=for-the-badge)
![Foundry Core Compatible Version](https://img.shields.io/badge/dynamic/json.svg?url=https://raw.githubusercontent.com/thatlonelybugbear/token-warp/main/module.json&label=Foundry%20Version&query=$.compatibility.verified&colorB=ff6400&style=for-the-badge)

![Total Download Count](https://img.shields.io/endpoint?url=https://raw.githubusercontent.com/thatlonelybugbear/token-warp/badge-data/badge/total-downloads.json&style=for-the-badge)
![Latest Release Download Count](https://img.shields.io/badge/dynamic/json?url=https://api.github.com/repos/thatlonelybugbear/token-warp/releases/latest&query=$.assets[1].download_count&label=LATEST%20DOWNLOADS&color=2b82fc&style=for-the-badge)
[![Forge Installs](https://img.shields.io/badge/dynamic/json?label=Forge%20Installs&query=package.installs&suffix=%25&url=https://forge-vtt.com/api/bazaar/package/tokenwarp&colorB=68a74f&style=for-the-badge)](https://forge-vtt.com/bazaar#package=tokenwarp)

Token Warp is a system-agnostic Foundry VTT module for controlling token movement and animation. It adds Snake Follow formations, GM teleport shortcuts, viewport follow, and actor-configurable macro triggers.

Open **Token Warp Menu** from the actor sheet’s header controls to configure **Triggers**, **Movement animation speed**, or **Snake Follow Routing**. World defaults and scene exclusions are in Token Warp’s module settings.

## Snake Follow Routing

Open **Token Warp Menu → Snake Follow Routing** from a placed token. Set one token to **Leader** and assign other tokens to it using **Follower → Follow Token**.

- Select and move the leader alone to bring its assigned followers on the same scene level.
- Select the leader and specific followers to move a subset. Unassigned tokens can join this way, too.
- Use **Keep initial gaps** to maintain the group's spacing, or **Fall behind** to close up to one step for standard tokens, with extra clearance for larger tokens.
- Check **Match leader’s animation speed** to animate all followers at the leader’s pace. By default, the leader’s speed is a cap and slower followers keep their own pace.
- Hold **G** while moving to suspend Snake Follow for that move.
- During Snake Follow, the camera tracks the leader regardless of the general viewport follow setting.

Existing token flags still work. The leader uses `flags.tokenwarp.leader = true`, a follower uses `flags.tokenwarp.leader = { follow: "<leaderTokenId>" }`, and leader options use `flags.tokenwarp.snakeSpacing = "keep"` and `flags.tokenwarp.snakeMatchSpeed = true`.

## Teleport and Blink

These GM shortcuts bypass Snake Follow. You can rebind them and **Suspend Snake Follow** in Foundry’s **Configure Controls**.

| Default | Action |
| --- | --- |
| Hold **J** while moving | Teleport selected tokens while preserving their relative offsets. |
| Hold **B** while moving | Blink selected tokens to their destinations. |
| Press **Shift+J** | Place and Teleport. Click a destination for each selected token, then the tokens move together. Press **Escape** to cancel. |

## Trigger Presets

The scrollable **Triggers** tab has five presets.

- `Spawn`
- `Despawn`
- `Movement`
- `HP Zero`
- `All Events`

Pressing a preset filters the visible trigger fields to that preset scope.
When you set `All hooks`, that UUID is copied only to the currently active preset scope.
`Reset` in the `Triggers` tab clears only the active preset scope (`All hooks` + that preset's mapped fields).
`All Events` is a full-scope preset and applies to all trigger fields.

## Trigger hooks

Token Warp exposes explicit hooks that users/modules can call and that can be mapped in the **Triggers** tab.

- `tokenwarp.movementStart(token, move, options, userId, tag)`
- `tokenwarp.movementStop(token, move, options, userId, tag)`
- `tokenwarp.preActorHpZero(actor, data, options, userId, tag)`
- `tokenwarp.actorHpZero(actor, data, options, userId, tag)`

HP-zero hooks fire only when an actor update includes an identifiable *zero hp source*, like `changes.system.attributes.hp.value <= 0` for D&D5e system:

- `tokenwarp.preActorHpZero` during `preUpdateActor`
- `tokenwarp.actorHpZero` during `updateActor`

HP-zero support is enabled by default for:

- `dnd5e`
- systems where `actor.getRollData().attributes.hp.value` and `.max` are available

## HP-Zero Compatibility API

At `ready`, Token Warp exposes:

- `game.modules.get("tokenwarp").api`
- `Hooks.callAll("tokenwarp.ready", api)`

## API methods:

- `api.supportsHpRollData(actor)`
- `api.registerHpRollDataSupportCheck(check, { prepend })`

### Crucible test case example:

```js
Hooks.once('tokenwarp.ready', (api) => {
	api.registerHpRollDataSupportCheck((actor) => {
		const hp = actor?.getRollData?.()?.resources?.health;
		if (!hp || typeof hp !== 'object') return false;
		return 'value' in hp && 'max' in hp;
	});
});
```

## Actor Movement Animation Overrides

Open **Movement animation speed** in the actor sheet’s **Token Warp Menu**.

- `Override animation speeds` enables per-actor animation speed overrides.
- If override is enabled, the actor override takes precedence over the world `Token movement animation speed` setting when Token Warp applies `options.animation.movementSpeed`.
- On `dnd5e`, the tab auto-builds per-mode speed inputs from non-zero `actor.system.attributes.movement` values and pre-fills them from movement ratios (faster movement modes get faster initial animation speeds).
- Ordinary multi-token movement uses the global `Token movement animation speed`. Snake Follow also applies the leader’s animation speed cap or match setting.

## Movement Behavior Notes

- `Skip animation through walls` applies when the GM uses Foundry’s **Unconstrained movement**. Moves that cross a wall play without animation.
- `Disallow out of bounds movement` clamps movement to the nearest valid destination; it does not force no-animation by itself.
- Keybinding `Disable Token Rotation Key` is per-user. While held, it temporarily suppresses movement auto-rotation.
- Teleport-key movement ignores regions it passes over and lands in.
- Blink-key movement ignores regions it passes over, but triggers behavior in the destination region.

<hr>
If you like what I do, consider supporting this lonely bugbear.

Every shiny gold coin helps keep the ideas flowing and the goblins at bay.

<a href="https://www.patreon.com/thatlonelybugbear"><img src="https://img.shields.io/badge/-Patreon-%23f96854?style=for-the-badge&logo=patreon"/></a>
<a href="https://ko-fi.com/thatlonelybugbear"><img src="https://img.shields.io/badge/Ko-fi-00ADEF?style=for-the-badge&logo=kofi&logoColor=white"/></a>
<br/>
<br/>
You can also join the Bugbear's Den to hang out, get help, or check what I might be working on.

<a href="https://discord.gg/KYb74fcsBt"><img src="https://img.shields.io/discord/1226846921474310194?style=for-the-badge&logo=discord&label=Discord&labelColor=%231c1e1f&color=%235865f2&link=https%3A%2F%2Fdiscord.gg%KYb74fcsBt"/></a>

<hr>

![tokenwarpTriggers](https://github.com/user-attachments/assets/2a995825-c106-4b24-b05e-a90b2b222227)

![tokenwarp_functionality](https://github.com/thatlonelybugbear/token-warp/assets/7237090/4937e939-9964-44ff-9c66-bcc27066711e)
