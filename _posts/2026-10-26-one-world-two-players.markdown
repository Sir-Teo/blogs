---
layout: post
title: "One world, two players"
series: minecraft
summary: How Minecraft multiplayer keeps two players' worlds in agreement, rebuilt in the browser.
article_class: post-minecraft post-minecraft-multi
description: >-
  Trace multiplayer through the Minecraft 26.3 JAR, then build a real browser
  server: joining, shared edits, prediction, conflicts, movement, and saved worlds.
image: /assets/social/one-world-two-players.png
date: 2026-10-26 13:00:00 -0400
excerpt: >-
  Two players swing at the same block. Their screens need to agree about what
  happened. A look inside Minecraft multiplayer, rebuilt in the browser.
tags: [minecraft, networking, reverse-engineering, game-development]
styles:
  - /assets/css/minecraft-play.css
  - /assets/css/minecraft-polish.css
  - /assets/css/minecraft-build.css
  - /assets/css/minecraft-multiplayer.css
scripts:
  - /assets/js/minecraft-story.js
  - /assets/js/minecraft-play-core.js
  - /assets/js/minecraft-build-core.js
  - /assets/js/minecraft-play-render.js
  - /assets/js/minecraft-multiplayer-core.js
  - /assets/js/minecraft-multiplayer-server.js
  - /assets/js/minecraft-multiplayer.js
---

You and I swing our pickaxes at the same block, almost at the same time. We both see it break. Who gets the cobblestone?

Here is the trouble. These are two copies of one hillside, with nothing connecting them. <a class="act" href="#mn-copies" data-go="copies">Mine the amber block in the first</a>. The other copy has no way to know.

<figure class="fig wide" id="mn-copies" data-minecraft-build="true" data-multi-stage="0">
<div class="ms-figure-head"><span class="ms-figure-index">00 / 07</span><strong>The same hillside, twice</strong><span class="ms-figure-meta">Two copies, two answers</span></div>
<figcaption>Two separate arrays that start out the same. Mine the amber block in the first and only that one changes.</figcaption>
</figure>

The world we built in [Part 1]({{ site.baseurl }}{% post_url 2026-10-26-taking-minecraft-apart-one-block-at-a-time %}) remembers the holes we dig, lets us walk through them and carries torchlight into the next room. Now it has to give both of us the same answer.

I went back into the **Java Edition 26.3 JAR** to follow that answer through the connection listeners, block-action handlers, prediction records, remote-player updates, and save code. This time we’ll build a server as well as a client. The examples use an original JSON protocol and the same small landscape from Part 1. On this page the server runs inside your tab, and each client talks to it over a socket with the same messages a networked server would get. You can also point the figures at a running server. Where the reconstruction makes its own choices rather than copying the game, I’ll say so.

If you'd rather have the answer first, <a class="act" href="#mn-race" data-go="race">race for the block now</a>. The steps before it will set themselves up.

## 1. Get a browser into the world

Opening a connection only gives us a way to exchange bytes. The client still needs to know who it is, which world it joined, and when that world is ready to play.

In the JAR, the handshake chooses an intention such as login or status. `ServerLoginPacketListenerImpl` handles identity and login policy, including authentication when the server requires it. Configuration follows: feature flags, registry synchronization, and spawn preparation. The connection enters PLAY after those steps finish.

Our browser build has a smaller setup. A socket opens (a WebSocket to a cave server, or a loopback to the same server code running in this page), the browser asks to join a room, and the server replies with a player ID, the current block array, inventory, and player records. We validate that snapshot before enabling play. Each room begins with the same hillside; it then keeps its own edits. <a class="act" href="#mn-connect" data-go="connect">Connect</a>, and the world arrives in one message.

<figure class="fig wide" id="mn-connect" data-multi-stage="1">
<div class="ms-figure-head"><span class="ms-figure-index">01 / 07</span><strong>Join before you play</strong><span class="ms-figure-meta">Connection → snapshot → ready</span></div>
<figcaption>Connect to the cave server. Unless you choose another under Server connection, it runs inside this tab. The browser receives all 8,192 cells and its own player record. The room code identifies this shared world.</figcaption>
</figure>

Minecraft sends much more than this. `PlayerList.placeNewPlayer` initializes the player and world parameters, while `PlayerChunkSender` streams ready chunks in batches. A login packet is not the whole landscape. Our tiny world fits in one snapshot, so we can keep the state transition visible without implementing the full registry and chunk codecs.

## 2. Give the second client the current world

A joining player needs the world as it is now. Replaying an old list of edits would leave us deciding where that history begins and which changes still matter. A snapshot gives the newcomer a starting point; later updates carry it forward.

<a class="act" href="#mn-second" data-go="second">Connect the second client</a>. It opens a second connection to the same server, with its own identity and inventory. These two clients live on this page so we can inspect them together. At the end, the invitation opens the same world in another tab, or, with a running cave server, in another browser for another person.

<figure class="fig wide" id="mn-second" data-multi-stage="2">
<div class="ms-figure-head"><span class="ms-figure-index">02 / 07</span><strong>Two clients, one room</strong><span class="ms-figure-meta">Current state, then live updates</span></div>
<figcaption>The second connection receives the server’s current snapshot. Both clients now follow the same room revision, including edits made before the second client arrived.</figcaption>
</figure>

Our protocol assigns a revision number to each committed block change. The server sends the changed coordinate and its new state to everyone in the room. The revision number is my addition; it makes the ordering easy to inspect.

## 3. Ask the server to change a block

The server owns the block array. A client can ask to mine a coordinate, but it cannot award itself cobblestone or replace the server’s blocks with its own copy.

That boundary is visible in `ServerGamePacketListenerImpl.handlePlayerAction` and `ServerPlayerGameMode.handleBlockBreakAction`. The game checks the player’s reach, world limits, protection, game mode, and mining progress. Placement goes through its own checks of the held item, hit location, and interaction rules.

Here, a break has a start and a finish. The server records the start tick and measures progress on its own **20 Hz clock**. It raycasts from the server’s player position, checks the target again, and only then changes the cell and inventory. Our small ruleset requires completed mining; the actual game also has delayed-destruction handling and finish tolerances. The next few diagrams zoom in on the same doorway. <a class="act" href="#mn-authority" data-go="mine">Mine through the server</a> and both sides open.

<figure class="fig wide" id="mn-authority" data-multi-stage="3">
<div class="ms-figure-head"><span class="ms-figure-index">03 / 07</span><strong>An action becomes a shared edit</strong><span class="ms-figure-meta">Request → validate → commit</span></div>
<figcaption>This experiment restores the reference block and returns both demo clients to the wall. The first client then mines through the server. A committed edit reaches both connections.</figcaption>
</figure>

The server processes each request against the state left by the previous one. Each committed block change gets a revision, and the server applies each action’s inventory effects once. That gives us a definite order when the players start interfering with each other.

## 4. Let the client predict, then reconcile

Waiting for a network round trip before every visible change would make a pickaxe feel distant from your hand. The client can show a likely result immediately, while keeping enough information to correct it.

Minecraft’s `BlockStatePredictionHandler` remembers the last block state the server confirmed. After a prediction, the client listens for two messages that arrive by separate paths. An acknowledgment carries a sequence number and tells you the server handled your request. Even a refusal gets one. The block update tells you what’s in the wall.

Our client keeps **confirmed blocks + pending predictions**. A reply updates confirmed state and retires the processed prediction. We rebuild the visible array from that confirmed state plus any predictions still waiting. Our readable acknowledgment includes an explicit result as well as the sequence, instead of copying the game’s packet layout.

<a class="act" href="#mn-prediction" data-go="prediction">Mine the block</a> and your side opens at once, with one prediction pending until the reply comes in. Then <a class="act" href="#mn-prediction" data-go="reject">say you’re done the instant you start</a>. The hole appears, the server refuses, and the wall comes back.

<figure class="fig wide" id="mn-prediction" data-multi-stage="4">
<div class="ms-figure-head"><span class="ms-figure-index">04 / 07</span><strong>Show the hole before the reply</strong><span class="ms-figure-meta">Predict → confirm or correct</span></div>
<figcaption>The slider delays the server’s replies to you. Each experiment resets only the reference doorway and the demo viewpoints.</figcaption>
</figure>

The pending counter should return to zero after either outcome. Clearing a prediction means we received an answer; it doesn’t mean the answer was yes. The displayed delay is an experiment setting, not a measurement of Minecraft’s networking.

## 5. Make the players disagree

Now both clients start mining the same stone. Each request is plausible when it starts. Only one can remove the block that is actually there.

The first valid finish changes the server’s cell to air and awards cobblestone. The later finish finds that its mining target has changed. The server refuses that edit and returns the current state. Both clients settle on the same opening, and the room has awarded **one** piece of cobblestone.

<a class="act" href="#mn-race" data-go="race" data-head="100">Swing a tenth of a second before the second client</a> and it’s yours. <a class="act" href="#mn-race" data-go="race" data-head="-100">Swing a tenth of a second after</a> and it isn’t, though you were already mining when the block broke.

<figure class="fig wide" id="mn-race" data-multi-stage="5">
<div class="ms-figure-head"><span class="ms-figure-index">05 / 07</span><strong>One block cannot break twice</strong><span class="ms-figure-meta">Conflicting requests, one commit</span></div>
<figcaption>Choose who swings first, then send two real mining attempts. The server takes the requests one at a time, and that decides the winner. This reconstruction grants the winning player an inventory item directly; Minecraft’s full drop and pickup simulation is a larger system.</figcaption>
</figure>

This is why validation happens at the moment of the edit. A target that was valid when the player pressed the button may already be gone when the finish arrives.

## 6. Send movement, draw another player

Blocks can wait for an edit message. Another player’s body keeps moving between updates. Drawing only the newest received position would make that motion jump from snapshot to snapshot.

The JAR has separate paths for your own movement and remote entities. `LocalPlayer.sendPosition` chooses which pose information to send; the server checks movement and can correct the position. `ServerEntity` handles another entity’s initial pairing data and later updates. In 26.3, position paths and `moveOrInterpolateTo` participate in those updates; this is more involved than sending an XYZ delta on every frame.

I chose to send **movement inputs**. The server runs the same collision checks as the browser at 20 Hz. Your client predicts each step. If the server corrects your position, the client starts there and replays any inputs the server hasn’t acknowledged yet.

For the other player we keep a short history of poses. We draw them **100 ms behind** the incoming updates. That usually gives us a position and rotation on either side of the moment we want to draw, so we can fill in the gap.

<figure class="fig wide" id="mn-movement" data-multi-stage="6" data-multi-game="true">
<div class="ms-figure-head"><span class="ms-figure-index">06 / 07</span><strong>The other player gets a body</strong><span class="ms-figure-meta">Inputs + snapshots + interpolation</span></div>
<figcaption>Walk in the shared world. “Move the second client” brings both demo clients onto the hillside and sends real movement input from the second connection. The avatar you see is rendered from its received server poses.</figcaption>
</figure>

Interpolation trades a little display delay for smoother remote motion. The 100 ms buffer is this example’s choice, not a value taken from the game. Large position changes snap rather than drawing an avatar traveling through the whole distance.

## 7. Leave, return, and invite someone

Disconnecting removes a player from the live session. It shouldn’t erase their inventory or the world they helped build.

In the JAR, `PlayerList.remove` saves the player before removing it. `PlayerDataStorage` writes player data through a temporary file and safe replacement, retaining an older file for recovery. World and chunk saves have their own path through `MinecraftServer.saveEverything`; they are separate from that player cleanup.

Our server keeps a versioned room record containing blocks and player records. The Node server writes it with atomic file replacement; the in-page server keeps the same record in this browser’s storage. Reconnecting with a per-player token restores the identity, pose, and inventory, then sends a fresh snapshot. That token is for this anonymous demo, separate from Minecraft account authentication. The invitation contains the room code and gives the guest a new identity.

<figure class="fig wide" id="mn-play" data-multi-stage="7" data-multi-game="true">
<div class="ms-figure-head"><span class="ms-figure-index">07 / 07</span><strong>A world you can share</strong><span class="ms-figure-meta">Two players, one server</span></div>
<figcaption>Create a world or enter a room code, then open or copy the invitation. The on-page second demo client leaves when you enter this final scene. Another tab joins as a real player, with its own body and inventory (another device needs a running cave server).</figcaption>
</figure>

On this page the room lives in your browser: open the invitation in another tab or window and it joins through this one. Save to keep a version of the room, disconnect, and reconnect in the same tab to resume your player.

Another device needs a cave server both can reach. From a clone of this blog, run:

```sh
bundle exec jekyll build
npm --prefix _tools/minecraft-multiplayer ci
npm --prefix _tools/minecraft-multiplayer start -- --host 0.0.0.0
```

Then open the article from that server, at the computer’s address on your network, such as `http://192.168.1.20:4174/blogs/2026/10/26/one-world-two-players.html`. A page opened there uses that server, and its invitations carry the same address. Server connection in step 1 can’t reach another computer on your network from here, because browsers block `ws://` connections to other machines from an `https://` page. It does accept a public `wss://` address.

Try opening the doorway together. Watch the other player walk through, put a torch in the next room and leave something on the hillside for them to find. The blocks, collision, light, inventory and saved world all have to agree across the connection. The little test I like best is still that first swing. Two players can see a block break. Only one gets the cobblestone.
