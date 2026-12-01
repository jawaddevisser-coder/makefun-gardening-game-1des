# Dewdrop Allotment

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/jawaddevisser-coder/makefun-gardening-game-1des/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/jawaddevisser-coder/makefun-gardening-game-1des/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

A 2D canvas gardening game for the [make.fun best-gardening-game bounty](https://make.fun/bounty/best-gardening-game-20261201-2200).

You inherit a community allotment with twelve beds. Over a year of four seasons
(28 days) you plant seeds, water the beds, harvest ripe crops, sell them at the
market stall and fill the daily order — before winter freezes the ground.

## How to play

- **1–5** pick a seed, then click an empty bed to plant it.
- **Q** watering can — click a bed to water it (6 pours; refill free at the water butt).
- **E** hand — click a ripe crop to harvest it.
- **Space** ends the day. Plants grow overnight only when their bed is damp.
- **P** pause, **M** mute, **H** help.

Five crops ripen on different schedules (radish 2 days up to pumpkin 8 days).
A crop in its favourite season grows a day faster and sells for +50%.
Soil moisture carries across days; a plant left dry two nights running wilts,
and dry longer than that kills it. Winter grows nothing — sell and plan.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No libraries, no network requests, no external assets: all art is drawn
procedurally on canvas and all sounds are synthesised with WebAudio.
`?seed=N` fixes the random pattern; `?shot=cover|spring|summer|autumn`
stages a screenshot scene.
