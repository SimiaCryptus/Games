idea: a pentagonal-mesh inspired dungeoncrawler
must use tiles ID'd by the 2d xy Q(5.5) coordinate system (effectively 4d rational coordinates)

the hero has health and a melee weapon, ranged spells with regenerating mana
the map is pent-tiled, and within each pent, we have a mini-level. movement is smooth cartesian within a pent, and changing pents requires transitioning across an edge.

arch: html + three.js
    for now, we can go with simple avatars. character rigging and IK can be added later.
    keep mechanics fairly simple for now, so we can concentrating on leveling and the world feel
    no adaptive leveling!

major map locations:
    central tile: this is home, safe, the player is auto-healed here.
    if a pent intersects and occludes over 50% the home pent, it is an origin shrine, with a healing aura and a one-time treasure chest

map mechanics:
    based on the minimum walk to the origin, a pent is assigned a difficulty level; this creates a hard-to-define exploration frontier for the player's leveling
    all interactions and world state are recorded per-pent permanently; fallen enemies never respawn and drop their current gear
    inverted pents are "night" pents, which is mainly a visual effect but could have gameplay implications

