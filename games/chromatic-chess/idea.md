Chromatic Chess - Colorful Customizable Chess

Supports 2d and 3d mode - one is prettier, one is more usable.

Supports custom AI (Rust+WASM) that provides both a cli embedded ui for high-performance AI oppenent, and browser-based static-site PWA for easy online play.

The board should support custom size and layouts, typically defined by a symmetric layout of office pieces, with a standard king/queen/pawn layout. this allows for lager, smaller, and randomized variants

also support various exotic pieces:
* Amazon: queen + knight
* Archer: queen + bishop
* Chancellor: rook + knight
* Empress: rook + bishop
* Marshal: rook + knight + bishop
* Jester: any piece in empty space
these are brainstomed examples, not hard spec'd pieces. 

the AI is also important in native/cli mode because we want to experiment about the challenge/playability/balence metrics for various board sizs/layouts/piece sets. 

make the AI tunable so that your opponent can have a particular personality. this also allows genetic evolution of the personality genomes.

future revisions may include things like hexadecimal and federation chess, as well as multiplayer online support.

