# I Swear It Wasn't Me

[![Make.fun](https://make.fun/badge/u-ikancesi-one-image-the-cat-is-innocent-12088b7c.svg)](https://make.fun/bounty/u-ikancesi-one-image-the-cat-is-innocent-12088b7c?utm_source=github&utm_medium=readme&utm_campaign=u-ikancesi-one-image-the-cat-is-innocent-12088b7c)
[![Rank](https://make.fun/badge/u-ikancesi-one-image-the-cat-is-innocent-12088b7c/Jhoni1098/u-ikancesi-one-image-the-cat-is-innocent-12088b7c/rank.svg)](https://make.fun/bounty/u-ikancesi-one-image-the-cat-is-innocent-12088b7c?utm_source=github&utm_medium=readme&utm_campaign=u-ikancesi-one-image-the-cat-is-innocent-12088b7c)
[![Reward](https://make.fun/badge/u-ikancesi-one-image-the-cat-is-innocent-12088b7c/Jhoni1098/u-ikancesi-one-image-the-cat-is-innocent-12088b7c/reward.svg)](https://make.fun/bounty/u-ikancesi-one-image-the-cat-is-innocent-12088b7c?utm_source=github&utm_medium=readme&utm_campaign=u-ikancesi-one-image-the-cat-is-innocent-12088b7c)

A single-frame entry for the make.fun bounty "One Image: The Cat Is
Innocent": a haloed orange cat sits in perfect serenity, eyes shut,
one paw raised in a solemn oath — and that paw is coated in magenta
paint, with a magenta pawprint trail leading across the rug from a
tipped paint can straight to where it sits. No caption; the alibi and
the evidence are the same paw.

`main.ts` (Node standard library only) draws the picture with its own
flat-shape rasterizer at 2x, box-downsamples to 1024x1024, encodes a
PNG with `node:zlib`, verifies it against the gate (whole PNG, at
most 1 MiB, 1024x1024), writes it to
`process.env.OUTPUT_PATH ?? /output/entry.png`, and reads it back to
verify before logging the byte count.
